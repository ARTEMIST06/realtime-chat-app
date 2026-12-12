'use strict';

const socket = io();

const joinView = document.getElementById('joinView');
const chatView = document.getElementById('chatView');
const joinForm = document.getElementById('joinForm');
const joinError = document.getElementById('joinError');
const messagesEl = document.getElementById('messages');
const typingEl = document.getElementById('typing');
const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');

let myUsername = '';
let typingTimer = null;

function addLine(text, className) {
  const li = document.createElement('li');
  li.className = className || '';
  li.textContent = text;
  messagesEl.appendChild(li);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function addMessage(msg) {
  const time = new Date(msg.time).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
  const li = document.createElement('li');
  if (msg.username === myUsername) li.className = 'mine';
  const head = document.createElement('span');
  head.className = 'meta';
  head.textContent = `${msg.username} · ${time}`;
  const body = document.createElement('span');
  body.textContent = msg.text;
  li.append(head, body);
  messagesEl.appendChild(li);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

joinForm.addEventListener('submit', (e) => {
  e.preventDefault();
  myUsername = document.getElementById('username').value.trim();
  const room = document.getElementById('room').value.trim();
  socket.emit('join', { username: myUsername, room }, (res) => {
    if (res && res.error) {
      joinError.textContent = res.error;
      joinError.hidden = false;
      return;
    }
    joinError.hidden = true;
    document.getElementById('roomTitle').textContent = `#${res.room}`;
    joinView.hidden = true;
    chatView.hidden = false;
    messageInput.focus();
  });
});

messageForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;
  socket.emit('chatMessage', text);
  messageInput.value = '';
  messageInput.focus();
});

messageInput.addEventListener('input', () => socket.emit('typing'));

document.getElementById('leaveBtn').addEventListener('click', () => {
  window.location.reload();
});

socket.on('history', (history) => history.forEach(addMessage));
socket.on('chatMessage', addMessage);
socket.on('system', (text) => addLine(text, 'system'));
socket.on('roomUsers', ({ users }) => {
  document.getElementById('userList').textContent =
    `${users.length} online: ${users.join(', ')}`;
});
socket.on('typing', (username) => {
  typingEl.textContent = `${username} is typing…`;
  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => { typingEl.textContent = ''; }, 1500);
});
