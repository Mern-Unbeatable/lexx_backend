# Frontend Agent Prompt: Integrate Golf Links Live Chat (Socket.IO)

Copy everything below the line into your frontend agent.

---

## Task

Integrate **live messaging** for the Golf Links app using the existing backend.

Use **Socket.IO** for realtime events (send, receive, typing, edit, delete, seen).  
Use **REST** for loading conversation lists and message history (and as a fallback for mutations if needed).

Do **not** invent new event names or payload shapes. Match this API exactly.

---

## Backend base

- REST base URL: `http://localhost:3000` (or your env `API_URL`)
- Socket.IO connects to the **same host/port** as the API (HTTP server + Socket.IO share one server)
- Auth: JWT Bearer token from login / email verify
- All chat REST routes require: `Authorization: Bearer <token>`
- Socket auth: pass the **same JWT** on connect

---

## Important domain rules

1. A conversation is created when a host **accepts** a join request (host ↔ accepted player).
2. Only conversation members can join the room / read / send.
3. Users can **edit/delete only their own** messages.
4. Delete is **soft delete**: `isDeleted: true`, `content: null` in responses.
5. Typing indicators are **realtime only** (not stored in DB).
6. Prefer Socket.IO for live UX; use REST to hydrate lists/history on screen open.

---

## 1) REST APIs (hydrate UI)

### List conversations

`GET /api/chat/conversations?page=1&limit=10`

Response:

```json
{
  "success": true,
  "data": [
    {
      "id": "conversation-uuid",
      "game": {
        "id": "game-uuid",
        "courseName": "Sunningdale",
        "date": "2026-07-20T00:00:00.000Z",
        "time": "09:30"
      },
      "otherUser": { "id": "user-uuid", "name": "James W." },
      "lastMessage": {
        "content": "See you there!",
        "createdAt": "2026-07-16T10:00:00.000Z",
        "isDeleted": false,
        "isMine": true
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 1,
    "limit": 10,
    "totalItems": 1,
    "hasPrevious": false,
    "hasNext": false
  }
}
```

### Get messages (history)

`GET /api/chat/conversations/:conversationId/messages?page=1&limit=20`

- Messages are ordered oldest → newest before pagination is applied in memory.
- For chat UI, typically load a large enough `limit` or handle pages carefully (newest page behavior depends on client slicing needs).

Each message object:

```json
{
  "id": "message-uuid",
  "conversationId": "conversation-uuid",
  "content": "Hello",
  "isEdited": false,
  "isDeleted": false,
  "createdAt": "...",
  "updatedAt": "...",
  "sender": { "id": "user-uuid", "name": "James W." },
  "isMine": true,
  "seenBy": [{ "userId": "other-user-uuid", "seenAt": "..." }],
  "isSeen": true
}
```

### Optional REST mutations (same behavior as socket)

- Send: `POST /api/chat/conversations/:conversationId/messages`  
  Body: `{ "content": "Hello" }` → `201`
- Edit: `PATCH /api/chat/messages/:messageId`  
  Body: `{ "content": "Updated text" }`
- Delete: `DELETE /api/chat/messages/:messageId`
- Mark seen: `PATCH /api/chat/conversations/:conversationId/seen`  
  Body: `{ "messageIds": ["uuid1", "uuid2"] }`

> Note: REST send/edit/delete/seen does **not** automatically broadcast over Socket.IO from the HTTP controllers. For live updates to the other user, use **Socket.IO events** for those actions (recommended).

---

## 2) Socket.IO connection

Install client: `socket.io-client`

```ts
import { io } from "socket.io-client";

const socket = io(API_URL, {
  auth: { token: accessToken },
  // fallback also supported by backend:
  // query: { token: accessToken },
  transports: ["websocket", "polling"],
});
```

Connection requirements:

- Token must be valid JWT
- User must be email-verified
- On auth failure, connection is rejected (`Authentication required` / `Unauthorized` / `Invalid token`)

Listen for:

```ts
socket.on("connect", () => { /* connected */ });
socket.on("disconnect", () => { /* reconnect UI */ });
socket.on("error", (payload) => {
  // payload: { message: string }
});
```

---

## 3) Socket events (exact names)

### Join / leave room (required before live chat)

**Emit**

```ts
socket.emit("join_conversation", { conversationId });
socket.emit("leave_conversation", { conversationId });
```

**Listen**

```ts
socket.on("joined_conversation", ({ conversationId }) => {});
```

Always `join_conversation` when opening a chat thread.  
Always `leave_conversation` when leaving that screen.

---

### Send message

**Emit**

```ts
socket.emit("send_message", {
  conversationId,
  content: "Hello!",
});
```

**Listen (all members in the room, including sender)**

```ts
socket.on("new_message", (message) => {
  // same message shape as REST message object
  // IMPORTANT: for the receiving user, isMine will be false
});
```

UI rule: append `new_message` to the active thread if `message.conversationId` matches.

---

### Typing indicator

**Emit**

```ts
socket.emit("typing_start", { conversationId });
socket.emit("typing_stop", { conversationId });
```

Recommended: debounce — start on first keypress, stop after ~1–2s idle / on send / on blur.

**Listen**

```ts
socket.on("user_typing", ({ conversationId, userId, isTyping }) => {
  // show/hide "typing..." for other user only (ignore own userId)
});
```

---

### Edit message

**Emit**

```ts
socket.emit("edit_message", {
  messageId,
  content: "Updated text",
});
```

**Listen**

```ts
socket.on("message_edited", (message) => {
  // replace message by message.id in local state
});
```

Only own messages can be edited.

---

### Delete message

**Emit**

```ts
socket.emit("delete_message", { messageId });
```

**Listen**

```ts
socket.on("message_deleted", (message) => {
  // message.isDeleted === true, message.content === null
  // update bubble to "This message was deleted" (or equivalent)
});
```

Only own messages can be deleted.

---

### Mark as seen

**Emit**

```ts
socket.emit("mark_seen", {
  conversationId,
  messageIds: ["msg-uuid-1", "msg-uuid-2"],
});
```

Call this when the chat is open and incoming messages become visible.

**Listen**

```ts
socket.on("messages_seen", ({ conversationId, userId, messageIds, receipts }) => {
  // update ticks / seen state for those messageIds
});
```

---

## 4) Recommended frontend flow

1. After login, create **one** Socket.IO connection (app-level), reconnect on token refresh/login.
2. Conversations screen:
   - `GET /api/chat/conversations`
   - Optionally keep socket connected to receive future enhancements; for now list is REST-based.
3. Open a conversation:
   - `GET /api/chat/conversations/:id/messages`
   - `emit join_conversation`
   - subscribe to `new_message`, `user_typing`, `message_edited`, `message_deleted`, `messages_seen`
4. While chatting:
   - send via `send_message`
   - typing via `typing_start` / `typing_stop`
   - on viewport/read: `mark_seen` with unseen incoming message IDs
5. On leave conversation screen:
   - `emit leave_conversation`
   - unsubscribe/cleanup listeners for that thread (or filter by `conversationId`)

---

## 5) UI expectations

- Show `isMine` bubbles on the right / other on the left.
- Show edited indicator when `isEdited === true`.
- Soft-deleted messages: show placeholder, hide original text.
- Show seen state using `isSeen` / `seenBy` when useful.
- Handle socket `error` with toast/snackbar using `payload.message`.
- Handle disconnect/reconnect gracefully; after reconnect, re-`join_conversation` for the active thread and optionally refresh messages via REST.

---

## 6) Acceptance checklist

- [ ] Socket connects with JWT (`auth.token`)
- [ ] Opening a chat joins the conversation room
- [ ] Message sent by A appears live for B without refresh
- [ ] Typing indicator works both ways
- [ ] Edit updates both clients live
- [ ] Delete soft-hides message on both clients live
- [ ] Seen receipts update for the sender when the other user reads
- [ ] Leaving chat leaves the room
- [ ] Unauthorized users cannot join other conversations
- [ ] History loads from REST on open

---

## Do not

- Do not rename socket events.
- Do not require REST after every socket send for the other user’s live update.
- Do not assume media/file messages exist (text only).
- Do not assume group chat (1 host + 1 participant per conversation).
