const { z } = require('zod');
const { uuidSchema, paginationQuerySchema } = require('./common.validation');

const conversationIdParamSchema = z.object({
  params: z.object({
    conversationId: uuidSchema,
  }),
});

const getConversationsSchema = z.object({
  query: paginationQuerySchema,
});

const lookupConversationSchema = z.object({
  query: z.object({
    gameId: uuidSchema,
    otherUserId: uuidSchema,
  }),
});

const getMessagesSchema = z.object({
  params: z.object({
    conversationId: uuidSchema,
  }),
  query: paginationQuerySchema,
});

const messageIdParamSchema = z.object({
  params: z.object({
    messageId: uuidSchema,
  }),
});

const sendMessageSchema = z.object({
  params: z.object({
    conversationId: uuidSchema,
  }),
  body: z.object({
    content: z.string().trim().min(1, 'Message content is required'),
  }),
});

const editMessageSchema = z.object({
  params: z.object({
    messageId: uuidSchema,
  }),
  body: z.object({
    content: z.string().trim().min(1, 'Message content is required'),
  }),
});

const markAsSeenSchema = z.object({
  params: z.object({
    conversationId: uuidSchema,
  }),
  body: z.object({
    messageIds: z.array(uuidSchema).min(1, 'At least one message ID is required'),
  }),
});

module.exports = {
  conversationIdParamSchema,
  getConversationsSchema,
  lookupConversationSchema,
  getMessagesSchema,
  messageIdParamSchema,
  sendMessageSchema,
  editMessageSchema,
  markAsSeenSchema,
};
