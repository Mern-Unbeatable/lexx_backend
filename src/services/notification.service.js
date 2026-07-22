const prisma = require('../config/database');
const { formatUserName } = require('../utils/name');

const formatNotification = (notification) => ({
  id: notification.id,
  type: notification.type,
  title: notification.title,
  body: notification.body,
  joinRequestId: notification.joinRequestId,
  gameId: notification.gameId,
  conversationId: notification.conversationId,
  messageId: notification.messageId,
  targetTab: notification.targetTab,
  readAt: notification.readAt,
  createdAt: notification.createdAt,
  isRead: Boolean(notification.readAt),
});

const dispatchNotification = (io, userId, notification) => {
  if (!io) return;

  io.to(`user:${userId}`).emit('new_notification', formatNotification(notification));
};

const createNotification = async (io, data) => {
  const notification = await prisma.notification.create({ data });
  dispatchNotification(io, notification.userId, notification);
  return notification;
};

const formatGameDate = (date) =>
  new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(date));

const notifyJoinRequestReceived = async (io, { hostId, joinRequest, game, requester }) => {
  const requesterName = requester.name || 'A golfer';

  return createNotification(io, {
    userId: hostId,
    type: 'JOIN_REQUEST_RECEIVED',
    title: 'New join request',
    body: `${requesterName} requested to join your game at ${game.courseName} on ${formatGameDate(game.date)}.`,
    joinRequestId: joinRequest.id,
    gameId: game.id,
  });
};

const notifyJoinRequestAccepted = async (io, { userId, joinRequest, game, hostName }) => {
  return createNotification(io, {
    userId,
    type: 'JOIN_REQUEST_ACCEPTED',
    title: 'Join request accepted',
    body: `${hostName} accepted your request to join ${game.courseName} on ${formatGameDate(game.date)}.`,
    joinRequestId: joinRequest.id,
    gameId: game.id,
  });
};

const notifyJoinRequestDeclined = async (io, { userId, joinRequest, game, hostName }) => {
  return createNotification(io, {
    userId,
    type: 'JOIN_REQUEST_DECLINED',
    title: 'Join request declined',
    body: `${hostName} declined your request to join ${game.courseName} on ${formatGameDate(game.date)}.`,
    joinRequestId: joinRequest.id,
    gameId: game.id,
  });
};

const truncateMessage = (content, maxLength = 100) => {
  const trimmed = content.trim();
  if (trimmed.length <= maxLength) return trimmed;
  return `${trimmed.slice(0, maxLength).trimEnd()}...`;
};

const notifyFirstMessageReceived = async (
  io,
  { recipientId, message, conversation, sender },
) => {
  const senderName = sender?.name || formatUserName(sender);

  return createNotification(io, {
    userId: recipientId,
    type: 'NEW_MESSAGE',
    title: `New message from ${senderName}`,
    body: truncateMessage(message.content),
    gameId: conversation.gameId,
    conversationId: conversation.id,
    messageId: message.id,
    targetTab: conversation.hostId === recipientId ? 'hosting' : 'joined',
  });
};

const getNotifications = async (userId, { page = 1, limit = 20 } = {}) => {
  const safePage = Math.max(1, Number(page) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (safePage - 1) * safeLimit;

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: safeLimit,
    }),
    prisma.notification.count({ where: { userId } }),
  ]);

  return {
    notifications: notifications.map(formatNotification),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

const getUnreadCount = async (userId) =>
  prisma.notification.count({
    where: {
      userId,
      readAt: null,
    },
  });

const markAsRead = async (userId, notificationId) => {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });

  if (!notification) {
    return null;
  }

  if (notification.readAt) {
    return formatNotification(notification);
  }

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: new Date() },
  });

  return formatNotification(updated);
};

const markAllAsRead = async (userId) => {
  const result = await prisma.notification.updateMany({
    where: {
      userId,
      readAt: null,
    },
    data: { readAt: new Date() },
  });

  return { updatedCount: result.count };
};

module.exports = {
  formatNotification,
  notifyJoinRequestReceived,
  notifyJoinRequestAccepted,
  notifyJoinRequestDeclined,
  notifyFirstMessageReceived,
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
