const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const chatController = require('../controllers/chat.controller');
const {
  getConversationsSchema,
  lookupConversationSchema,
  getMessagesSchema,
  messageIdParamSchema,
  sendMessageSchema,
  editMessageSchema,
  markAsSeenSchema,
} = require('../validations/chat.validation');

const router = express.Router();

router.use(authenticate);

router.get(
  '/conversations',
  validate(getConversationsSchema),
  asyncHandler(chatController.getConversations)
);
router.get(
  '/conversations/lookup',
  validate(lookupConversationSchema),
  asyncHandler(chatController.lookupConversation)
);
router.get(
  '/conversations/:conversationId/messages',
  validate(getMessagesSchema),
  asyncHandler(chatController.getMessages)
);
router.post(
  '/conversations/:conversationId/messages',
  validate(sendMessageSchema),
  asyncHandler(chatController.sendMessage)
);
router.patch(
  '/conversations/:conversationId/seen',
  validate(markAsSeenSchema),
  asyncHandler(chatController.markAsSeen)
);
router.patch(
  '/messages/:messageId',
  validate(editMessageSchema),
  asyncHandler(chatController.editMessage)
);
router.delete(
  '/messages/:messageId',
  validate(messageIdParamSchema),
  asyncHandler(chatController.deleteMessage)
);

module.exports = router;
