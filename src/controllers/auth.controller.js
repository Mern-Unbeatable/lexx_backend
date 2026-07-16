const authService = require('../services/auth.service');

const register = async (req, res) => {
  const { fullName, email, password, gender, age, handicap } = req.body;

  const user = await authService.register({
    fullName,
    email,
    password,
    gender,
    age,
    handicap,
  });

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please check your email for OTP verification.',
    data: user,
  });
};

const verifyEmail = async (req, res) => {
  const { email, code } = req.body;
  const result = await authService.verifyEmail(email, code);

  res.status(200).json({
    success: true,
    message: 'Email verified successfully',
    data: result,
  });
};

const resendOtp = async (req, res) => {
  const { email, type } = req.body;
  const result = await authService.resendOtp(email, type);

  res.status(200).json({
    success: true,
    message: result.message,
  });
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login(email, password);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: result,
  });
};

const forgotPassword = async (req, res) => {
  const { email } = req.body;
  const result = await authService.forgotPassword(email);

  res.status(200).json({
    success: true,
    message: result.message,
  });
};

const verifyResetOtp = async (req, res) => {
  const { email, code } = req.body;
  const result = await authService.verifyResetOtp(email, code);

  res.status(200).json({
    success: true,
    message: result.message,
    data: {
      resetToken: result.resetToken,
    },
  });
};

const setNewPassword = async (req, res) => {
  const { resetToken, newPassword } = req.body;
  const result = await authService.setNewPassword(resetToken, newPassword);

  res.status(200).json({
    success: true,
    message: result.message,
  });
};

module.exports = {
  register,
  verifyEmail,
  resendOtp,
  login,
  forgotPassword,
  verifyResetOtp,
  setNewPassword,
};
