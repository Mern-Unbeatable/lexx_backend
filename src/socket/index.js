const { Server } = require('socket.io');
const { verifyToken } = require('../utils/jwt');
const prisma = require('../config/database');
const chatService = require('../services/chat.service');
const { getAllowedOrigins } = require('../config/cors');

const setupSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: getAllowedOrigins(),
      methods: ['GET', 'POST'],
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, firstName: true, lastName: true, isEmailVerified: true },
      });

      if (!user || !user.isEmailVerified) {
        return next(new Error('Unauthorized'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.user.id}`);
    socket.join(`user:${socket.user.id}`);

    socket.on('join_conversation', async ({ conversationId }) => {
      try {
        await chatService.verifyConversationAccess(conversationId, socket.user.id);
        socket.join(`conversation:${conversationId}`);
        socket.emit('joined_conversation', { conversationId });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('leave_conversation', ({ conversationId }) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on('send_message', async ({ conversationId, content }) => {
      try {
        const message = await chatService.sendMessage(
          conversationId,
          socket.user.id,
          content,
          io,
        );
        io.to(`conversation:${conversationId}`).emit('new_message', message);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('typing_start', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('user_typing', {
        conversationId,
        userId: socket.user.id,
        isTyping: true,
      });
    });

    socket.on('typing_stop', ({ conversationId }) => {
      socket.to(`conversation:${conversationId}`).emit('user_typing', {
        conversationId,
        userId: socket.user.id,
        isTyping: false,
      });
    });

    socket.on('edit_message', async ({ messageId, content }) => {
      try {
        const message = await chatService.editMessage(messageId, socket.user.id, content);
        io.to(`conversation:${message.conversationId}`).emit('message_edited', message);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('delete_message', async ({ messageId }) => {
      try {
        const message = await chatService.deleteMessage(messageId, socket.user.id);
        io.to(`conversation:${message.conversationId}`).emit('message_deleted', message);
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('mark_seen', async ({ conversationId, messageIds }) => {
      try {
        const receipts = await chatService.markMessagesAsSeen(
          conversationId,
          socket.user.id,
          messageIds
        );
        io.to(`conversation:${conversationId}`).emit('messages_seen', {
          conversationId,
          userId: socket.user.id,
          messageIds,
          receipts,
        });
      } catch (error) {
        socket.emit('error', { message: error.message });
      }
    });

    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.user.id}`);
    });
  });

  return io;
};

module.exports = { setupSocket };
