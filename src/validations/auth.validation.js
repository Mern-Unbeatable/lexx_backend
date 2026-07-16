const { z } = require('zod');
const { genderSchema, otpTypeSchema } = require('./common.validation');

const registerSchema = z
  .object({
    body: z
      .object({
        fullName: z.string().trim().min(1, 'Full name is required').optional(),
        firstName: z.string().trim().min(1, 'First name is required').optional(),
        lastName: z.string().trim().min(1, 'Last name is required').optional(),
        email: z.string().trim().email('A valid email is required'),
        password: z.string().min(6, 'Password must be at least 6 characters'),
        gender: genderSchema,
        age: z.coerce.number().int().min(1, 'Age is required').max(120, 'Age must be at most 120'),
        handicap: z.coerce
          .number()
          .min(0, 'Handicap is required')
          .max(54, 'Handicap must be at most 54'),
      })
      .superRefine((data, ctx) => {
        const hasFullName = Boolean(data.fullName);
        const hasFirstAndLastName = Boolean(data.firstName && data.lastName);

        if (!hasFullName && !hasFirstAndLastName) {
          ctx.addIssue({
            code: 'custom',
            message: 'fullName or both firstName and lastName are required',
            path: ['fullName'],
          });
        }
      })
      .transform((data) => ({
        ...data,
        fullName:
          data.fullName ||
          [data.firstName, data.lastName].filter(Boolean).join(' ').trim(),
      })),
  });

const verifyEmailSchema = z.object({
  body: z.object({
    email: z.string().trim().email('A valid email is required'),
    code: z.string().trim().min(6, 'OTP code is required').max(6, 'OTP code must be 6 digits'),
  }),
});

const resendOtpSchema = z.object({
  body: z.object({
    email: z.string().trim().email('A valid email is required'),
    type: otpTypeSchema.optional().default('REGISTRATION'),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email('A valid email is required'),
    password: z.string().min(1, 'Password is required'),
  }),
});

const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().trim().email('A valid email is required'),
  }),
});

const verifyResetOtpSchema = z.object({
  body: z.object({
    email: z.string().trim().email('A valid email is required'),
    code: z.string().trim().min(6, 'OTP code is required').max(6, 'OTP code must be 6 digits'),
  }),
});

const setNewPasswordSchema = z.object({
  body: z.object({
    resetToken: z.string().trim().min(1, 'Reset token is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  }),
});

module.exports = {
  registerSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  setNewPasswordSchema,
};
