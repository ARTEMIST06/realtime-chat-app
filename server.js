'use strict';

/**
 * Realtime Chat App — Express + Socket.IO.
 * Run: npm install && npm start   (then open http://localhost:3000)
 */

const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');
const { RoomStore } = require('./src/rooms');

function createServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);
  const store = new RoomStore();

  app.use(express.static(path.join(__dirname, 'public')));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  io.on('connection', (socket) => {
    socket.on('join', ({ username, room } = {}, ack) => {
      const { user, error } = store.join(socket.id, username, room);
      if (error) {
        if (typeof ack === 'function') ack({ error });
        return;
      }
      socket.join(user.room);
      socket.emit('history', store.historyFor(user.room));
      io.to(user.room).emit('roomUsers', {
        room: user.room,
        users: store.usersInRoom(user.room),
      });
      socket.to(user.room).emit('system', `${user.username} joined the room`);
      socket.emit('system', `Welcome to #${user.room}, ${user.username}`);
      if (typeof ack === 'function') ack({ ok: true, room: user.room });
    });

    socket.on('chatMessage', (text) => {
      const user = store.getUser(socket.id);
      if (!user) return; // must join a room first
      const message = store.addMessage(user.room, {
        username: user.username,
        text,
      });
      if (message) io.to(user.room).emit('chatMessage', message);
    });

    socket.on('typing', () => {
      const user = store.getUser(socket.id);
      if (user) socket.to(user.room).emit('typing', user.username);
    });

    socket.on('disconnect', () => {
      const user = store.leave(socket.id);
      if (!user) return;
      io.to(user.room).emit('roomUsers', {
        room: user.room,
        users: store.usersInRoom(user.room),
      });
      io.to(user.room).emit('system', `${user.username} left the room`);
    });
  });

  return { app, server, io, store };
}

if (require.main === module) {
  const port = process.env.PORT || 3000;
  const { server } = createServer();
  server.listen(port, () => {
    console.log(`Chat server running at http://localhost:${port}`);
  });
}

module.exports = { createServer };
