const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { formatUserName } = require('../utils/name');
const notificationService = require('./notification.service');

const getUserConversations = async (userId) => {
  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ hostId: userId }, { participantId: userId }],
    },
    include: {
      game: {
        select: {
          id: true,
          courseName: true,
          date: true,
          time: true,
        },
      },
      host: {
        select: { id: true, firstName: true, lastName: true },
      },
      participant: {
        select: { id: true, firstName: true, lastName: true },
      },
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: {
          id: true,
          content: true,
          isDeleted: true,
          createdAt: true,
          senderId: true,
        },
      },
    },
    orderBy: { updatedAt: 'desc' },
  });

  return conversations.map((conv) => {
    const otherUser =
      conv.hostId === userId
        ? { id: conv.participant.id, name: formatUserName(conv.participant) }
        : { id: conv.host.id, name: formatUserName(conv.host) };

    const lastMessage = conv.messages[0];

    return {
      id: conv.id,
      game: conv.game,
      otherUser,
      viewerTab: conv.hostId === userId ? 'hosting' : 'joined',
      lastMessage: lastMessage
        ? {
            content: lastMessage.isDeleted ? null : lastMessage.content,
            createdAt: lastMessage.createdAt,
            isDeleted: lastMessage.isDeleted,
            isMine: lastMessage.senderId === userId,
          }
        : null,
    };
  });
};

const formatConversation = (conv, userId) => {
  const otherUser =
    conv.hostId === userId
      ? { id: conv.participant.id, name: formatUserName(conv.participant) }
      : { id: conv.host.id, name: formatUserName(conv.host) };

  const lastMessage = conv.messages?.[0];

  return {
    id: conv.id,
    game: conv.game,
    otherUser,
    viewerTab: conv.hostId === userId ? 'hosting' : 'joined',
    lastMessage: lastMessage
      ? {
          content: lastMessage.isDeleted ? null : lastMessage.content,
          createdAt: lastMessage.createdAt,
          isDeleted: lastMessage.isDeleted,
          isMine: lastMessage.senderId === userId,
        }
      : null,
  };
};

const conversationInclude = {
  game: {
    select: {
      id: true,
      courseName: true,
      date: true,
      time: true,
    },
  },
  host: {
    select: { id: true, firstName: true, lastName: true },
  },
  participant: {
    select: { id: true, firstName: true, lastName: true },
  },
  messages: {
    orderBy: { createdAt: 'desc' },
    take: 1,
    select: {
      id: true,
      content: true,
      isDeleted: true,
      createdAt: true,
      senderId: true,
    },
  },
};

const findOrEnsureConversation = async (userId, gameId, otherUserId) => {
  const asParticipant = await prisma.conversation.findUnique({
    where: {
      gameId_participantId: {
        gameId,
        participantId: userId,
      },
    },
    include: conversationInclude,
  });

  if (asParticipant) {
    return formatConversation(asParticipant, userId);
  }

  if (otherUserId) {
    const asHost = await prisma.conversation.findFirst({
      where: {
        gameId,
        hostId: userId,
        participantId: otherUserId,
      },
      include: conversationInclude,
    });

    if (asHost) {
      return formatConversation(asHost, userId);
    }
  }

  let acceptedRequest = await prisma.joinRequest.findFirst({
    where: {
      gameId,
      userId,
      status: 'ACCEPTED',
    },
    include: { game: { select: { hostId: true } } },
  });

  if (!acceptedRequest && otherUserId) {
    acceptedRequest = await prisma.joinRequest.findFirst({
      where: {
        gameId,
        userId: otherUserId,
        status: 'ACCEPTED',
        game: { hostId: userId },
      },
      include: { game: { select: { hostId: true } } },
    });
  }

  if (!acceptedRequest) {
    throw new AppError(
      'Chat is available after the host accepts the join request.',
      404,
    );
  }

  const conversation = await prisma.conversation.upsert({
    where: {
      gameId_participantId: {
        gameId,
        participantId: acceptedRequest.userId,
      },
    },
    create: {
      gameId,
      hostId: acceptedRequest.game.hostId,
      participantId: acceptedRequest.userId,
    },
    update: {},
    include: conversationInclude,
  });

  return formatConversation(conversation, userId);
};

const verifyConversationAccess = async (conversationId, userId) => {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });

  if (!conversation) {
    throw new AppError('Conversation not found', 404);
  }

  if (conversation.hostId !== userId && conversation.participantId !== userId) {
    throw new AppError('You do not have access to this conversation', 403);
  }

  return conversation;
};

const getMessages = async (conversationId, userId) => {
  await verifyConversationAccess(conversationId, userId);

  const messages = await prisma.message.findMany({
    where: { conversationId },
    include: {
      sender: {
        select: { id: true, firstName: true, lastName: true },
      },
      readReceipts: {
        select: { userId: true, seenAt: true },
      },
    },
    orderBy: { createdAt: 'asc' },
  });

  return messages.map((msg) => formatMessage(msg, userId));
};

const sendMessage = async (conversationId, senderId, content, io = null) => {
  const conversation = await verifyConversationAccess(conversationId, senderId);

  const priorMessagesFromSender = await prisma.message.count({
    where: {
      conversationId,
      senderId,
    },
  });

  const message = await prisma.message.create({
    data: {
      conversationId,
      senderId,
      content,
    },
    include: {
      sender: {
        select: { id: true, firstName: true, lastName: true },
      },
      readReceipts: true,
    },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  if (priorMessagesFromSender === 0) {
    const recipientId =
      conversation.hostId === senderId
        ? conversation.participantId
        : conversation.hostId;

    try {
      await notificationService.notifyFirstMessageReceived(io, {
        recipientId,
        message,
        conversation,
        sender: message.sender,
      });
    } catch (error) {
      console.error('Failed to create message notification:', error);
    }
  }

  return formatMessage(message, senderId);
};

const editMessage = async (messageId, userId, content) => {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: { conversation: true },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  if (message.senderId !== userId) {
    throw new AppError('You can only edit your own messages', 403);
  }

  if (message.isDeleted) {
    throw new AppError('Cannot edit a deleted message', 400);
  }

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: { content, isEdited: true },
    include: {
      sender: {
        select: { id: true, firstName: true, lastName: true },
      },
      readReceipts: true,
    },
  });

  return formatMessage(updated, userId);
};

const deleteMessage = async (messageId, userId) => {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  if (message.senderId !== userId) {
    throw new AppError('You can only delete your own messages', 403);
  }

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: { isDeleted: true, content: '' },
    include: {
      sender: {
        select: { id: true, firstName: true, lastName: true },
      },
      readReceipts: true,
    },
  });

  return formatMessage(updated, userId);
};

const markMessagesAsSeen = async (conversationId, userId, messageIds) => {
  await verifyConversationAccess(conversationId, userId);

  const messages = await prisma.message.findMany({
    where: {
      id: { in: messageIds },
      conversationId,
      senderId: { not: userId },
    },
  });

  const receipts = [];
  for (const msg of messages) {
    const receipt = await prisma.messageReadReceipt.upsert({
      where: {
        messageId_userId: { messageId: msg.id, userId },
      },
      create: { messageId: msg.id, userId },
      update: { seenAt: new Date() },
    });
    receipts.push(receipt);
  }

  return receipts;
};

const formatMessage = (message, currentUserId) => {
  const seenBy = message.readReceipts
    ?.filter((r) => r.userId !== message.senderId)
    .map((r) => ({ userId: r.userId, seenAt: r.seenAt }));

  return {
    id: message.id,
    conversationId: message.conversationId,
    content: message.isDeleted ? null : message.content,
    isEdited: message.isEdited,
    isDeleted: message.isDeleted,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
    sender: message.sender
      ? {
          id: message.sender.id,
          name: formatUserName(message.sender),
        }
      : undefined,
    isMine: message.senderId === currentUserId,
    seenBy,
    isSeen: seenBy && seenBy.length > 0,
  };
};

module.exports = {
  getUserConversations,
  findOrEnsureConversation,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  markMessagesAsSeen,
  verifyConversationAccess,
};
