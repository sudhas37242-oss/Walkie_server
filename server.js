const WebSocket = require('ws');
const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT, maxPayload: 10 * 1024 * 1024 });

const rooms = {};

function sendUsers(room) {
  const users = (rooms[room] || []).map(c => ({ name: c.userName, avatar: c.userAvatar }));
  const text = JSON.stringify({ type: 'users', users });
  (rooms[room] || []).forEach(c => {
    if (c.readyState === WebSocket.OPEN) c.send(text);
  });
}

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }

    if (msg.type === 'join') {
      ws.room = msg.room;
      ws.userName = msg.name;
      ws.userAvatar = msg.avatar;
      rooms[msg.room] = rooms[msg.room] || [];
      rooms[msg.room].push(ws);
      sendUsers(msg.room);
    }

    if (msg.type === 'voice' && ws.room) {
      const text = JSON.stringify({ type: 'voice', name: msg.name, avatar: msg.avatar, audio: msg.audio });
      rooms[ws.room].forEach(c => {
        if (c !== ws && c.readyState === WebSocket.OPEN) c.send(text);
      });
    }
  });

  ws.on('close', () => {
    if (ws.room && rooms[ws.room]) {
      rooms[ws.room] = rooms[ws.room].filter(c => c !== ws);
      sendUsers(ws.room);
    }
  });
});

console.log('Server running on port ' + PORT);
