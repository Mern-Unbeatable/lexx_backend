const { z } = require('zod');

const updateProfileSchema = z.object({
  body: z
    .object({
      firstName: z.string().trim().min(1, 'First name cannot be empty').optional(),
      lastName: z.string().trim().min(1, 'Last name cannot be empty').optional(),
      phone: z.string().trim().optional(),
      location: z.string().trim().optional(),
      homeCourse: z.string().trim().optional(),
      about: z.string().trim().optional(),
      handicap: z.coerce
        .number()
        .min(0, 'Handicap must be 0 or higher')
        .max(54, 'Handicap must be at most 54')
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field is required to update profile',
    }),
});

module.exports = {
  updateProfileSchema,
};
