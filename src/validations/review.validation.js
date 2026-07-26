const { z } = require('zod');
const { uuidSchema } = require('./common.validation');

const ratingScore = z.coerce.number().int().min(1).max(5);

const submitReviewSchema = z.object({
  params: z.object({
    gameId: uuidSchema,
  }),
  body: z.object({
    revieweeId: uuidSchema,
    punctuality: ratingScore,
    friendliness: ratingScore,
    handicapAccuracy: ratingScore,
    notes: z.string().trim().max(2000).optional().nullable(),
    comment: z.string().trim().max(2000).optional().nullable(),
  }),
});

const getUserReviewsSchema = z.object({
  params: z.object({
    userId: uuidSchema,
  }),
});

module.exports = {
  submitReviewSchema,
  getUserReviewsSchema,
};
