'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { io: ioClient } = require('socket.io-client');
const { RoomStore } = require('../src/rooms');
const { createServer } = require('../server');

test('RoomStore validates join input and tracks users per room', () => {
  const store = new RoomStore();
  assert.ok(store.join('1', '', 'general').error);
  assert.ok(store.join('1', 'arya', '').error);
  assert.equal(store.join('1', 'arya', 'General').user.room, 'general');
  store.join('2', 'sam', 'general');
  store.join('3', 'kim', 'random');
  assert.deepEqual(store.usersInRoom('general').sort(), ['arya', 'sam']);
  store.leave('1');
  assert.deepEqual(store.usersInRoom('general'), ['sam']);
});

test('RoomStore caps history and rejects empty messages', () => {
  const store = new RoomStore();
  assert.equal(store.addMessage('general', { username: 'a', text: '   ' }), null);
  for (let i = 0; i < 60; i += 1) {
    store.addMessage('general', { username: 'a', text: `msg ${i}` });
  }
  const history = store.historyFor('general');
  assert.equal(history.length, 50);
  assert.equal(history[0].text, 'msg 10');
});

function connectClient(port) {
  return ioClient(`http://127.0.0.1:${port}`, {
    transports: ['websocket'],
    forceNew: true,
  });
}

function once(socket, event) {
  return new Promise((resolve) => socket.once(event, resolve));
}

test('two clients in the same room exchange messages; other rooms do not', async (t) => {
  const { server, io } = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const alice = connectClient(port);
  const bob = connectClient(port);
  const outsider = connectClient(port);
  t.after(() => {
    alice.close();
    bob.close();
    outsider.close();
    io.close();
    server.close();
  });

  await Promise.all([once(alice, 'connect'), once(bob, 'connect'), once(outsider, 'connect')]);

  const join = (socket, username, room) =>
    new Promise((resolve) => socket.emit('join', { username, room }, resolve));
  assert.equal((await join(alice, 'alice', 'general')).ok, true);
  assert.equal((await join(bob, 'bob', 'general')).ok, true);
  assert.equal((await join(outsider, 'eve', 'elsewhere')).ok, true);

  let outsiderGot = false;
  outsider.on('chatMessage', () => { outsiderGot = true; });

  const received = once(bob, 'chatMessage');
  alice.emit('chatMessage', 'hello bob');
  const msg = await received;
  assert.equal(msg.username, 'alice');
  assert.equal(msg.text, 'hello bob');

  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(outsiderGot, false);
});
