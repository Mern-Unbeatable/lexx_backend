const { z } = require('zod');
const { uuidSchema } = require('./common.validation');

const submitReviewSchema = z.object({
  params: z.object({
    gameId: uuidSchema,
  }),
  body: z.object({
    revieweeId: uuidSchema,
    rating: z.coerce.number().int().min(1).max(5),
  }),
});

module.exports = {
  submitReviewSchema,
};
