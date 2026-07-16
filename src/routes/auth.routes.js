const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const authController = require('../controllers/auth.controller');
const {
  registerSchema,
  verifyEmailSchema,
  resendOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  verifyResetOtpSchema,
  setNewPasswordSchema,
} = require('../validations/auth.validation');

const router = express.Router();

router.post('/register', validate(registerSchema), asyncHandler(authController.register));
router.post('/verify-email', validate(verifyEmailSchema), asyncHandler(authController.verifyEmail));
router.post('/resend-otp', validate(resendOtpSchema), asyncHandler(authController.resendOtp));
router.post('/login', validate(loginSchema), asyncHandler(authController.login));
router.post('/forgot-password', validate(forgotPasswordSchema), asyncHandler(authController.forgotPassword));
router.post('/verify-reset-otp', validate(verifyResetOtpSchema), asyncHandler(authController.verifyResetOtp));
router.post('/set-new-password', validate(setNewPasswordSchema), asyncHandler(authController.setNewPassword));

module.exports = router;
