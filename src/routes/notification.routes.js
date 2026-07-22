const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const notificationController = require('../controllers/notification.controller');
const {
  notificationIdParamSchema,
  notificationsQuerySchema,
} = require('../validations/notification.validation');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  validate(notificationsQuerySchema),
  asyncHandler(notificationController.getNotifications)
);
router.get('/unread-count', asyncHandler(notificationController.getUnreadCount));
router.patch(
  '/read-all',
  asyncHandler(notificationController.markAllAsRead)
);
router.patch(
  '/:id/read',
  validate(notificationIdParamSchema),
  asyncHandler(notificationController.markAsRead)
);

module.exports = router;
