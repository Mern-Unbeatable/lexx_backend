const { z } = require('zod');

const uuidSchema = z.string().uuid('Invalid ID format');

const genderSchema = z
  .string()
  .transform((value) => value.trim().toUpperCase().replace(/[\s-]+/g, '_'))
  .pipe(
    z.enum(['MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY'], {
      message: 'Gender must be MALE, FEMALE, OTHER, or PREFER_NOT_TO_SAY',
    })
  );

const otpTypeSchema = z
  .string()
  .transform((value) => value.toUpperCase())
  .pipe(z.enum(['REGISTRATION', 'PASSWORD_RESET']));

const timeSchema = z
  .string()
  .trim()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be in HH:MM format');

const dateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

const sortSchema = z.enum(['all', 'latest_first', 'lowest_cost', 'highest_cost']).optional();

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
});

module.exports = {
  uuidSchema,
  genderSchema,
  otpTypeSchema,
  timeSchema,
  dateSchema,
  sortSchema,
  paginationQuerySchema,
};
