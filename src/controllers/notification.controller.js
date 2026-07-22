const notificationService = require('../services/notification.service');

const getNotifications = async (req, res) => {
  const { page, limit } = req.query;
  const result = await notificationService.getNotifications(req.user.id, { page, limit });

  res.status(200).json({
    success: true,
    data: result.notifications,
    pagination: result.pagination,
  });
};

const getUnreadCount = async (req, res) => {
  const unreadCount = await notificationService.getUnreadCount(req.user.id);

  res.status(200).json({
    success: true,
    data: { unreadCount },
  });
};

const markAsRead = async (req, res) => {
  const notification = await notificationService.markAsRead(req.user.id, req.params.id);

  if (!notification) {
    return res.status(404).json({
      success: false,
      message: 'Notification not found',
    });
  }

  return res.status(200).json({
    success: true,
    data: notification,
  });
};

const markAllAsRead = async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user.id);

  res.status(200).json({
    success: true,
    data: result,
  });
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
