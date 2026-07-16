const jwt = require('jsonwebtoken');

const signToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const signPasswordResetToken = (email) => {
  return jwt.sign({ email, purpose: 'password_reset' }, process.env.JWT_SECRET, {
    expiresIn: '15m',
  });
};

const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

const verifyPasswordResetToken = (token) => {
  const payload = jwt.verify(token, process.env.JWT_SECRET);
  if (payload.purpose !== 'password_reset' || !payload.email) {
    throw new Error('Invalid reset token');
  }
  return payload;
};

module.exports = {
  signToken,
  signPasswordResetToken,
  verifyToken,
  verifyPasswordResetToken,
};
