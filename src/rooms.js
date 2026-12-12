'use strict';

/**
 * In-memory room state: who is in which room, and recent message history.
 * Kept separate from the Socket.IO wiring so it can be unit-tested.
 * History lives in memory only and resets when the server restarts.
 */

const MAX_HISTORY = 50;
const MAX_USERNAME = 24;
const MAX_ROOM = 32;
const MAX_MESSAGE = 500;

function clean(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

class RoomStore {
  constructor() {
    this.users = new Map(); // socketId -> { username, room }
    this.history = new Map(); // room -> [message, ...]
  }

  join(socketId, username, room) {
    const cleanUsername = clean(username, MAX_USERNAME);
    const cleanRoom = clean(room, MAX_ROOM).toLowerCase();
    if (!cleanUsername) return { error: 'Username is required.' };
    if (!cleanRoom) return { error: 'Room name is required.' };
    const user = { username: cleanUsername, room: cleanRoom };
    this.users.set(socketId, user);
    return { user };
  }

  leave(socketId) {
    const user = this.users.get(socketId) || null;
    this.users.delete(socketId);
    return user;
  }

  getUser(socketId) {
    return this.users.get(socketId) || null;
  }

  usersInRoom(room) {
    return [...this.users.values()]
      .filter((u) => u.room === room)
      .map((u) => u.username);
  }

  addMessage(room, message) {
    const text = clean(message && message.text, MAX_MESSAGE);
    if (!text) return null;
    const stored = {
      username: message.username,
      text,
      time: new Date().toISOString(),
    };
    const list = this.history.get(room) || [];
    list.push(stored);
    while (list.length > MAX_HISTORY) list.shift();
    this.history.set(room, list);
    return stored;
  }

  historyFor(room) {
    return [...(this.history.get(room) || [])];
  }
}

module.exports = { RoomStore, MAX_HISTORY, MAX_MESSAGE };
