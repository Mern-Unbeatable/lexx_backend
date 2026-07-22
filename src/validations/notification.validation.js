const { z } = require('zod');

const notificationIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid notification id'),
  }),
});

const notificationsQuerySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(50).optional(),
  }),
});

module.exports = {
  notificationIdParamSchema,
  notificationsQuerySchema,
};
