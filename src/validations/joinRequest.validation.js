const { z } = require('zod');
const { uuidSchema } = require('./common.validation');

const joinRequestSchema = z.object({
  params: z.object({
    gameId: uuidSchema,
  }),
  body: z.object({
    message: z.string().trim().min(1, 'Message is required when requesting to join'),
    spotsRequested: z.coerce.number().int().min(1).max(20).optional().default(1),
  }),
});

const joinRequestIdParamSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

module.exports = {
  joinRequestSchema,
  joinRequestIdParamSchema,
};
