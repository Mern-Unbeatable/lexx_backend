const { z } = require('zod');
const {
  uuidSchema,
  dateSchema,
  timeSchema,
  sortSchema,
  paginationQuerySchema,
} = require('./common.validation');

const createGameSchema = z.object({
  body: z
    .object({
      courseName: z.string().trim().min(1, 'Course name is required'),
      locationName: z.string().trim().min(1, 'Location is required'),
      latitude: z.coerce.number().min(-90).max(90),
      longitude: z.coerce.number().min(-180).max(180),
      date: dateSchema,
      time: timeSchema,
      spotsAvailable: z.coerce.number().int().min(1, 'Spots available must be at least 1').max(3),
      ageMin: z.coerce.number().int().min(18, 'Minimum age must be at least 18'),
      ageMax: z.coerce.number().int().max(120, 'Maximum age must be at most 120'),
      handicapMin: z.coerce.number().min(0).max(54),
      handicapMax: z.coerce.number().min(0).max(54),
      costPerRound: z.coerce.number().positive('Cost per round must be greater than 0'),
      notes: z.string().trim().optional(),
    })
    .superRefine((data, ctx) => {
      if (data.ageMin > data.ageMax) {
        ctx.addIssue({
          code: 'custom',
          message: 'ageMin cannot be greater than ageMax',
          path: ['ageMin'],
        });
      }

      if (data.handicapMin > data.handicapMax) {
        ctx.addIssue({
          code: 'custom',
          message: 'handicapMin cannot be greater than handicapMax',
          path: ['handicapMin'],
        });
      }
    }),
});

const findGamesSchema = z.object({
  query: paginationQuerySchema.extend({
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().positive().optional(),
    date: dateSchema.optional(),
    sort: sortSchema,
  }),
});

const gameIdParamSchema = z.object({
  params: z.object({
    id: uuidSchema,
  }),
});

module.exports = {
  createGameSchema,
  findGamesSchema,
  gameIdParamSchema,
};
