# Frontend Agent Prompt: Integrate the Complete Golf Links Live Chat Flow

Copy this document into the frontend agent. The implementation must follow the API and Socket.IO contracts exactly.

---

## Goal

Implement the complete user journey:

1. A player logs in and loads games listed by other users.
2. The player requests to join a game.
3. The game owner loads their hosted games and pending join requests.
4. The owner accepts the request.
5. The backend creates a one-to-one conversation between the owner and that accepted player.
6. Both users load their conversations, open the new conversation, and join its Socket.IO room.
7. They can send live messages, see when the other person is typing, edit their own messages, delete their own messages, and see read status.

The tested reference implementation is `public/index.html`. Match its behavior, but adapt the UI and state management to the frontend project.

---

## 1. Install Socket.IO Client

Use the package manager already used by the frontend:

```bash
npm install socket.io-client
```

or:

```bash
yarn add socket.io-client
```

or:

```bash
pnpm add socket.io-client
```

Import it:

```ts
import { io, Socket } from "socket.io-client";
```

Do not install the server-side `socket.io` package in the frontend. The frontend needs only `socket.io-client`.

---

## 2. Environment and Authentication

REST and Socket.IO use the same backend origin:

```env
VITE_API_URL=http://localhost:3000
```

Use the equivalent public environment variable for Next.js, CRA, or the frontend framework in use.

Every protected REST request requires:

```http
Authorization: Bearer <JWT>
```

The JWT is returned by:

```http
POST /api/auth/login
```

Login body:

```json
{
  "email": "player@example.com",
  "password": "password123"
}
```

Important login response fields:

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "logged-in-user-uuid",
      "firstName": "James",
      "lastName": "Whitfield",
      "email": "player@example.com"
    },
    "token": "jwt-token"
  }
}
```

Keep both `data.token` and `data.user.id`. The current user ID is required to determine which live messages belong to the logged-in user.

Example REST helper:

```ts
const API_URL = import.meta.env.VITE_API_URL;

async function apiRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(body.message || `Request failed (${response.status})`);
  }

  return body;
}
```

---

## 3. Required Business Flow Before Chat

A conversation does not exist merely because a player can see a listed game. It is created only when the host accepts that player's join request.

### Step A — Player loads listed games

```http
GET /api/games?page=1&limit=10
```

This excludes games hosted by the logged-in player.

Useful fields on each game:

```json
{
  "id": "game-uuid",
  "courseName": "Sunningdale Golf Club",
  "locationName": "Sunningdale, UK",
  "date": "2026-07-20T00:00:00.000Z",
  "time": "09:30",
  "spotsLeft": 2,
  "status": "OPEN",
  "host": {
    "id": "host-user-uuid",
    "name": "James W."
  }
}
```

Show “Request to Join” only when the game can be joined, normally when `status === "OPEN"` and `spotsLeft > 0`.

### Step B — Player requests to join

```http
POST /api/games/:gameId/join
Content-Type: application/json
```

Body:

```json
{
  "message": "Hi, I would like to join this round."
}
```

The server creates the request with status `PENDING`. Do not send a status field.

The player must satisfy the game's age and handicap requirements. Display the backend error message when the request is rejected.

### Step C — Host loads their games and requests

```http
GET /api/my-games/hosting?page=1&limit=10
```

Relevant shape:

```json
{
  "success": true,
  "data": [
    {
      "id": "game-uuid",
      "courseName": "Sunningdale Golf Club",
      "pendingCount": 1,
      "joinRequests": [
        {
          "id": "join-request-uuid",
          "status": "PENDING",
          "message": "Hi, I would like to join this round.",
          "user": {
            "id": "player-user-uuid",
            "name": "Alex P.",
            "age": 35,
            "handicap": 12
          }
        }
      ]
    }
  ],
  "pagination": {}
}
```

### Step D — Host accepts or declines

Accept:

```http
PATCH /api/join-requests/:joinRequestId/accept
```

Decline:

```http
PATCH /api/join-requests/:joinRequestId/decline
```

Neither endpoint needs a request body.

Acceptance:

- Changes the request to `ACCEPTED`
- May change the game to `FULL` when all spots are filled
- Creates the conversation for this game and player

After acceptance, both users should refresh/load their conversation list.

---

## 4. Load Conversations and Message History with REST

### Conversation list

```http
GET /api/chat/conversations?page=1&limit=10
```

Response item:

```json
{
  "id": "conversation-uuid",
  "game": {
    "id": "game-uuid",
    "courseName": "Sunningdale Golf Club",
    "date": "2026-07-20T00:00:00.000Z",
    "time": "09:30"
  },
  "otherUser": {
    "id": "other-user-uuid",
    "name": "James W."
  },
  "lastMessage": {
    "content": "See you there!",
    "createdAt": "2026-07-18T08:00:00.000Z",
    "isDeleted": false,
    "isMine": true
  }
}
```

`lastMessage` can be `null`.

### Message history

```http
GET /api/chat/conversations/:conversationId/messages?page=1&limit=100
```

Messages are returned oldest to newest within the requested page:

```json
{
  "id": "message-uuid",
  "conversationId": "conversation-uuid",
  "content": "Hello",
  "isEdited": false,
  "isDeleted": false,
  "createdAt": "2026-07-18T08:00:00.000Z",
  "updatedAt": "2026-07-18T08:00:00.000Z",
  "sender": {
    "id": "sender-user-uuid",
    "name": "James W."
  },
  "isMine": false,
  "seenBy": [
    {
      "userId": "reader-user-uuid",
      "seenAt": "2026-07-18T08:01:00.000Z"
    }
  ],
  "isSeen": true
}
```

Use REST to hydrate history when a conversation opens. Use Socket.IO for all live mutations.

---

## 5. Connect Socket.IO

Create one app-level socket after login:

```ts
const socket: Socket = io(API_URL, {
  auth: {
    token: accessToken,
  },
  transports: ["websocket", "polling"],
});
```

The backend also accepts `query.token`, but `auth.token` is preferred.

Connection requirements:

- Valid JWT
- Email-verified user
- The token should be replaced/reconnected after a new login or token refresh

Connection listeners:

```ts
socket.on("connect", () => {
  console.log("Socket connected", socket.id);
});

socket.on("connect_error", (error) => {
  // Examples: Authentication required, Unauthorized, Invalid token
  showError(error.message);
});

socket.on("disconnect", (reason) => {
  showConnectionStatus(`Disconnected: ${reason}`);
});

socket.on("error", (payload: { message: string }) => {
  showError(payload.message);
});
```

The custom backend operation errors are emitted as the `error` event. Send/edit/delete events do not currently use acknowledgement callbacks, so update confirmed state when the corresponding broadcast event arrives.

---

## 6. Join and Leave a Conversation Room

The user must join the room before receiving live events for that conversation.

When opening a conversation:

```ts
socket.emit("join_conversation", { conversationId });
```

Wait for:

```ts
socket.on("joined_conversation", ({ conversationId }) => {
  // Enable message input for this conversation.
});
```

The server verifies that the logged-in user is either the host or accepted participant.

When navigating away or switching conversations:

```ts
socket.emit("leave_conversation", { conversationId });
```

On reconnect, emit `join_conversation` again for the currently open conversation.

---

## 7. Message Type and Local Ownership

Recommended type:

```ts
type ChatMessage = {
  id: string;
  conversationId: string;
  content: string | null;
  isEdited: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  sender?: {
    id: string;
    name: string;
  };
  isMine?: boolean;
  seenBy?: Array<{
    userId: string;
    seenAt: string;
  }>;
  isSeen?: boolean;
};
```

Important: for Socket.IO broadcasts, calculate ownership locally:

```ts
const isMine = message.sender?.id === currentUser.id;
```

Do not rely exclusively on `message.isMine` from a socket broadcast. One broadcast payload is sent to every room member, so ownership is specific to each receiving client. The tested `index.html` uses `sender.id === currentUser.id`.

For REST message history, `isMine` is already calculated for the requesting user, but using the same local calculation everywhere is safer and consistent.

---

## 8. Send and Receive Live Messages

Send:

```ts
socket.emit("send_message", {
  conversationId,
  content: messageInput.trim(),
});
```

Do not send empty content.

Both sender and receiver listen for:

```ts
socket.on("new_message", (message: ChatMessage) => {
  if (message.conversationId !== activeConversationId) return;

  upsertMessage(message);

  if (message.sender?.id !== currentUser.id) {
    socket.emit("mark_seen", {
      conversationId: message.conversationId,
      messageIds: [message.id],
    });
  }
});
```

Use an upsert instead of blindly appending to prevent duplicates:

```ts
function upsertMessage(messages: ChatMessage[], incoming: ChatMessage) {
  const exists = messages.some((message) => message.id === incoming.id);

  const next = exists
    ? messages.map((message) =>
        message.id === incoming.id ? { ...message, ...incoming } : message
      )
    : [...messages, incoming];

  return next.sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
}
```

Clear the input after emitting, and emit `typing_stop`.

---

## 9. “Other Person Is Typing”

When the current user starts typing:

```ts
socket.emit("typing_start", { conversationId });
```

After approximately 1–2 seconds of inactivity, on blur, on send, or when leaving:

```ts
socket.emit("typing_stop", { conversationId });
```

Example debounce:

```ts
let typingTimer: ReturnType<typeof setTimeout> | undefined;

function handleInput(value: string) {
  setMessageInput(value);
  socket.emit("typing_start", { conversationId });

  clearTimeout(typingTimer);
  typingTimer = setTimeout(() => {
    socket.emit("typing_stop", { conversationId });
  }, 1200);
}
```

Listen:

```ts
socket.on(
  "user_typing",
  (payload: {
    conversationId: string;
    userId: string;
    isTyping: boolean;
  }) => {
    if (
      payload.conversationId === activeConversationId &&
      payload.userId !== currentUser.id
    ) {
      setOtherUserTyping(payload.isTyping);
    }
  }
);
```

Render:

```tsx
{otherUserTyping && <div>The other person is typing…</div>}
```

Typing state is temporary and is not stored in the database.

---

## 10. Edit a Message and Show “edited”

Only the sender may edit their own non-deleted message.

Show the Edit action only when:

```ts
message.sender?.id === currentUser.id && !message.isDeleted
```

Emit:

```ts
socket.emit("edit_message", {
  messageId: message.id,
  content: editedContent.trim(),
});
```

Listen on both clients:

```ts
socket.on("message_edited", (updatedMessage: ChatMessage) => {
  upsertMessageInState(updatedMessage);
});
```

The updated message has:

```json
{
  "content": "Updated message text",
  "isEdited": true,
  "isDeleted": false
}
```

Render the label:

```tsx
<span>{message.content}</span>
{message.isEdited && !message.isDeleted && <small>edited</small>}
```

Do not allow editing a deleted message. The backend rejects it.

---

## 11. Delete a Message and Show “This message was deleted”

Only the sender may delete their own message.

Emit:

```ts
socket.emit("delete_message", {
  messageId: message.id,
});
```

Listen on both clients:

```ts
socket.on("message_deleted", (deletedMessage: ChatMessage) => {
  upsertMessageInState(deletedMessage);
});
```

Deletion is soft deletion. The returned/broadcast message has:

```json
{
  "content": null,
  "isDeleted": true
}
```

Do not remove the bubble from the message list. Replace its content:

```tsx
<div className={message.isDeleted ? "deleted-message" : ""}>
  {message.isDeleted ? "This message was deleted" : message.content}
</div>
```

When `isDeleted === true`:

- Hide Edit and Delete actions
- Do not show the original content
- Prefer not to show the “edited” label
- Keep sender/time metadata if required by the design

---

## 12. Seen / Read Receipts

Mark only incoming messages as seen. Do not mark the current user's own messages.

Emit when incoming messages become visible in the open conversation:

```ts
const unseenIncomingIds = messages
  .filter(
    (message) =>
      message.sender?.id !== currentUser.id &&
      !message.isSeen &&
      !message.isDeleted
  )
  .map((message) => message.id);

if (unseenIncomingIds.length > 0) {
  socket.emit("mark_seen", {
    conversationId,
    messageIds: unseenIncomingIds,
  });
}
```

Listen:

```ts
socket.on(
  "messages_seen",
  (payload: {
    conversationId: string;
    userId: string;
    messageIds: string[];
    receipts: Array<{
      id: string;
      messageId: string;
      userId: string;
      seenAt: string;
    }>;
  }) => {
    if (
      payload.conversationId !== activeConversationId ||
      payload.userId === currentUser.id
    ) {
      return;
    }

    setMessages((current) =>
      current.map((message) =>
        payload.messageIds.includes(message.id)
          ? { ...message, isSeen: true }
          : message
      )
    );
  }
);
```

For the sender's own messages, render “seen” when `isSeen === true`.

---

## 13. Optional REST Mutation Endpoints

These endpoints exist:

```http
POST   /api/chat/conversations/:conversationId/messages
PATCH  /api/chat/messages/:messageId
DELETE /api/chat/messages/:messageId
PATCH  /api/chat/conversations/:conversationId/seen
```

Bodies:

```json
{ "content": "Message text" }
```

```json
{ "messageIds": ["message-uuid-1", "message-uuid-2"] }
```

Important: the REST controllers save the changes but do not broadcast Socket.IO events to the other client. For live chat UI, use Socket.IO for send, edit, delete, and seen. Use REST primarily for conversation lists and history.

---

## 14. Register Listeners Once and Clean Up

Avoid registering duplicate listeners on every render.

React-style pattern:

```ts
useEffect(() => {
  if (!socket) return;

  const onNewMessage = (message: ChatMessage) => {
    // Update active conversation state.
  };

  const onEdited = (message: ChatMessage) => {
    // Replace by ID.
  };

  const onDeleted = (message: ChatMessage) => {
    // Replace by ID and render deleted placeholder.
  };

  const onTyping = (payload: TypingPayload) => {
    // Update other-user typing state.
  };

  const onSeen = (payload: SeenPayload) => {
    // Update read state.
  };

  socket.on("new_message", onNewMessage);
  socket.on("message_edited", onEdited);
  socket.on("message_deleted", onDeleted);
  socket.on("user_typing", onTyping);
  socket.on("messages_seen", onSeen);

  return () => {
    socket.off("new_message", onNewMessage);
    socket.off("message_edited", onEdited);
    socket.off("message_deleted", onDeleted);
    socket.off("user_typing", onTyping);
    socket.off("messages_seen", onSeen);
  };
}, [socket, activeConversationId, currentUser.id]);
```

When closing the active chat:

1. Emit `typing_stop`
2. Emit `leave_conversation`
3. Clear typing UI
4. Clean up listeners if they are scoped to that screen

On logout, disconnect the socket:

```ts
socket.disconnect();
```

---

## 15. Error and Reconnect Behavior

- Show backend `payload.message` from the socket `error` event.
- Disable Send until `joined_conversation` is received.
- On reconnect, join the active conversation again.
- Optionally reload message history after reconnect to recover events missed while offline.
- If REST returns `401`, clear auth and redirect to login.
- If joining emits `Conversation not found` or access denied, close the chat and refresh conversations.

Example reconnect:

```ts
socket.on("connect", () => {
  if (activeConversationId) {
    socket.emit("join_conversation", {
      conversationId: activeConversationId,
    });
  }
});
```

---

## 16. Required UI Behavior

- Current user's messages: align right.
- Other user's messages: align left.
- Determine ownership using `message.sender.id === currentUser.id`.
- Show “The other person is typing…” from `user_typing`.
- Show `edited` when `isEdited === true` and message is not deleted.
- Show `This message was deleted` when `isDeleted === true`.
- Hide message actions on deleted messages.
- Show Edit/Delete only for the current user's messages.
- Show `seen` only on current user's messages after the other user reads them.
- Keep messages ordered by `createdAt`.
- Scroll to the newest message after a new live message when appropriate.
- Do not render message content with unsafe HTML.

---

## 17. Exact Event Reference

Client emits:

| Event | Payload |
|---|---|
| `join_conversation` | `{ conversationId }` |
| `leave_conversation` | `{ conversationId }` |
| `send_message` | `{ conversationId, content }` |
| `typing_start` | `{ conversationId }` |
| `typing_stop` | `{ conversationId }` |
| `edit_message` | `{ messageId, content }` |
| `delete_message` | `{ messageId }` |
| `mark_seen` | `{ conversationId, messageIds }` |

Client listens:

| Event | Payload / purpose |
|---|---|
| `connect` | Socket connected |
| `connect_error` | Authentication/transport failure |
| `disconnect` | Socket disconnected |
| `error` | `{ message }` operation error |
| `joined_conversation` | `{ conversationId }` |
| `new_message` | Full message object |
| `user_typing` | `{ conversationId, userId, isTyping }` |
| `message_edited` | Updated full message object |
| `message_deleted` | Soft-deleted full message object |
| `messages_seen` | `{ conversationId, userId, messageIds, receipts }` |

Do not rename these events or payload keys.

---

## 18. Acceptance Checklist

- [ ] Install and import `socket.io-client`
- [ ] Login stores JWT and current user ID
- [ ] Player can load games and submit a join request
- [ ] Host can load pending requests and accept one
- [ ] Conversation appears only after acceptance
- [ ] Both users can load conversations and REST message history
- [ ] Opening chat emits `join_conversation`
- [ ] Send remains disabled until room join succeeds
- [ ] A message sent by one browser appears in the other without refresh
- [ ] Other-user typing indicator starts and stops correctly
- [ ] Editing updates both clients and shows `edited`
- [ ] Deleting updates both clients and shows `This message was deleted`
- [ ] Deleted message actions are hidden
- [ ] Read receipt updates the sender's message to `seen`
- [ ] Switching/closing chat emits `leave_conversation`
- [ ] Reconnect rejoins the active room
- [ ] Logout disconnects Socket.IO
- [ ] Socket listeners are cleaned up and are not duplicated
- [ ] Unauthorized users cannot access another conversation

---

## Do Not

- Do not create a conversation on the frontend.
- Do not allow chat before the host accepts the request.
- Do not send a join-request status in the request body.
- Do not invent event names.
- Do not use REST mutations when the other user must receive an immediate live update.
- Do not trust socket `isMine` for every receiver; compare `sender.id` with the logged-in user ID.
- Do not hard-delete a message bubble from UI; render the deleted placeholder.
- Do not use Socket.IO for game lists or historical message hydration.
- Do not assume group chat, attachments, images, audio, or video; current chat is one-to-one text messaging.
