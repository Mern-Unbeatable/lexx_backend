const bcrypt = require('bcryptjs');
const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { generateOtp, getOtpExpiry } = require('../utils/otp');
const { queueOtpEmail } = require('../utils/email');
const { signPasswordResetToken, signToken, verifyPasswordResetToken } = require('../utils/jwt');
const { splitFullName } = require('../utils/name');

const SALT_ROUNDS = 12;

const register = async (data) => {
  const { fullName, email, password, gender, age, handicap } = data;

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    throw new AppError('Email already registered', 409);
  }

  const { firstName, lastName } = splitFullName(fullName);
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      firstName,
      lastName,
      email,
      password: hashedPassword,
      gender,
      age: parseInt(age, 10),
      handicap: parseFloat(handicap),
    },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      gender: true,
      age: true,
      handicap: true,
      createdAt: true,
    },
  });

  await createAndQueueOtp(email, 'REGISTRATION');

  return user;
};

const createAndQueueOtp = async (email, type) => {
  await prisma.otp.deleteMany({ where: { email, type } });

  const code = generateOtp();
  const expiresAt = getOtpExpiry();

  await prisma.otp.create({
    data: { email, code, type, expiresAt },
  });

  queueOtpEmail(email, code, type);
};

const verifyEmail = async (email, code) => {
  const otp = await prisma.otp.findFirst({
    where: { email, code, type: 'REGISTRATION' },
    orderBy: { createdAt: 'desc' },
  });

  if (!otp) {
    throw new AppError('Invalid OTP', 400);
  }

  if (otp.expiresAt < new Date()) {
    throw new AppError('OTP has expired', 400);
  }

  const user = await prisma.user.update({
    where: { email },
    data: { isEmailVerified: true },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      gender: true,
      age: true,
      handicap: true,
      isEmailVerified: true,
    },
  });

  await prisma.otp.deleteMany({ where: { email, type: 'REGISTRATION' } });

  const token = signToken(user.id);

  return { user, token };
};

const resendOtp = async (email, type = 'REGISTRATION') => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (type === 'REGISTRATION' && user.isEmailVerified) {
    throw new AppError('Email is already verified', 400);
  }

  await createAndQueueOtp(email, type);

  return { message: 'OTP sent successfully' };
};

const login = async (email, password) => {
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isEmailVerified) {
    throw new AppError('Please verify your email before logging in', 403);
  }

  const token = signToken(user.id);

  return {
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      gender: user.gender,
      age: user.age,
      handicap: user.handicap,
    },
    token,
  };
};

const forgotPassword = async (email) => {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  await createAndQueueOtp(email, 'PASSWORD_RESET');

  return { message: 'OTP sent to your email' };
};

const verifyResetOtp = async (email, code) => {
  const otp = await prisma.otp.findFirst({
    where: { email, code, type: 'PASSWORD_RESET' },
    orderBy: { createdAt: 'desc' },
  });

  if (!otp) {
    throw new AppError('Invalid OTP', 400);
  }

  if (otp.expiresAt < new Date()) {
    throw new AppError('OTP has expired', 400);
  }

  await prisma.otp.deleteMany({ where: { email, type: 'PASSWORD_RESET' } });

  const resetToken = signPasswordResetToken(email);

  return {
    message: 'OTP verified successfully',
    resetToken,
  };
};

const setNewPassword = async (resetToken, newPassword) => {
  let payload;
  try {
    payload = verifyPasswordResetToken(resetToken);
  } catch (error) {
    throw new AppError('Invalid or expired reset token', 401);
  }

  const hashedPassword = await bcrypt.hash(newPassword, SALT_ROUNDS);

  await prisma.user.update({
    where: { email: payload.email },
    data: { password: hashedPassword },
  });

  return { message: 'Password reset successfully' };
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
