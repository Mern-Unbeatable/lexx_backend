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
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field is required to update profile',
    }),
});

module.exports = {
  updateProfileSchema,
};
