const chatService = require('../services/chat.service');
const { paginateItems } = require('../utils/pagination');

const getConversations = async (req, res) => {
  const { page, limit } = req.query;
  const conversations = await chatService.getUserConversations(req.user.id);
  const { data, pagination } = paginateItems(conversations, page, limit);

  res.status(200).json({
    success: true,
    data,
    pagination,
  });
};

const lookupConversation = async (req, res) => {
  const { gameId, otherUserId } = req.query;
  const conversation = await chatService.findOrEnsureConversation(
    req.user.id,
    gameId,
    otherUserId,
  );

  res.status(200).json({
    success: true,
    data: conversation,
  });
};

const getMessages = async (req, res) => {
  const { page, limit } = req.query;
  const messages = await chatService.getMessages(req.params.conversationId, req.user.id);
  const { data, pagination } = paginateItems(messages, page, limit);

  res.status(200).json({
    success: true,
    data,
    pagination,
  });
};

const sendMessage = async (req, res) => {
  const io = req.app.get('io');
  const message = await chatService.sendMessage(
    req.params.conversationId,
    req.user.id,
    req.body.content,
    io,
  );

  if (io) {
    io.to(`conversation:${req.params.conversationId}`).emit('new_message', message);
  }

  res.status(201).json({
    success: true,
    data: message,
  });
};

const editMessage = async (req, res) => {
  const message = await chatService.editMessage(
    req.params.messageId,
    req.user.id,
    req.body.content
  );

  res.status(200).json({
    success: true,
    data: message,
  });
};

const deleteMessage = async (req, res) => {
  const message = await chatService.deleteMessage(req.params.messageId, req.user.id);

  res.status(200).json({
    success: true,
    data: message,
  });
};

const markAsSeen = async (req, res) => {
  const receipts = await chatService.markMessagesAsSeen(
    req.params.conversationId,
    req.user.id,
    req.body.messageIds
  );

  res.status(200).json({
    success: true,
    data: receipts,
  });
};

module.exports = {
  getConversations,
  lookupConversation,
  getMessages,
  sendMessage,
  editMessage,
  deleteMessage,
  markAsSeen,
};
