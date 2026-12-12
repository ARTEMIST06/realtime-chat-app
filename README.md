# Realtime Chat App

A realtime chat app with **rooms**, built with **Node.js, Express and
Socket.IO**. Pick a username, join a room, and chat live with everyone
else in that room — with typing indicators, an online-user list, and
recent-message history for late joiners.

## Features

- Join any room by name (created on the fly); messages only go to that room
- Live messaging over WebSockets (Socket.IO, with its built-in fallbacks)
- "X is typing…" indicator
- Online user list per room, updated on join/leave
- Join/leave system messages
- Last 50 messages per room replayed to new joiners
- Input limits enforced server-side (username, room, message length)
- `GET /health` endpoint

## Tech stack

- Node.js 18+
- Express 4 (static hosting + health endpoint)
- Socket.IO 4 (realtime events and rooms)
- Vanilla HTML/CSS/JS frontend (no build step)
- Node's built-in test runner (`node --test`) + `socket.io-client` for tests

## Setup and run

```bash
git clone https://github.com/ARTEMIST06/realtime-chat-app.git
cd realtime-chat-app
npm install
npm start
```

Then open <http://localhost:3000> in two browser windows (or share the
URL on your network), join the same room with different usernames, and chat.
Set `PORT` to use a different port.

## How it works

| Socket.IO event | Direction        | Payload / purpose                              |
| --------------- | ---------------- | ---------------------------------------------- |
| `join`          | client → server  | `{username, room}`, ack returns `{ok}` or `{error}` |
| `history`       | server → client  | Recent messages for the room                   |
| `chatMessage`   | both             | Client sends text; server broadcasts `{username, text, time}` to the room |
| `typing`        | both             | Client signals typing; server relays the username to the room |
| `roomUsers`     | server → room    | `{room, users}` online list                    |
| `system`        | server → room    | Join/leave/welcome notices                     |

Room membership and history live in `src/rooms.js` (a small testable
`RoomStore` class); `server.js` only wires Socket.IO events to it.

## Tests

```bash
npm test
```

The suite unit-tests the room store (validation, per-room user lists,
history cap) and runs a live integration test: two Socket.IO clients in
one room exchange a message while a client in a different room does not
receive it.

## Project structure

```
realtime-chat-app/
├── server.js          # Express + Socket.IO wiring
├── src/
│   └── rooms.js       # RoomStore: membership + message history
├── public/
│   ├── index.html     # Join screen + chat screen
│   ├── client.js      # Browser Socket.IO client
│   └── style.css
├── test/
│   └── chat.test.js   # Unit + live socket integration tests
├── package.json
└── README.md
```

## Scope / honest limitations

This is a portfolio-scale project: there are no accounts or passwords
(anyone can use any username), messages and rooms are stored **in
memory only** and are lost when the server restarts, and there is no
rate limiting or moderation. A production version would add
authentication, a database for history, and abuse controls.
