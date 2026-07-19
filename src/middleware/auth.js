const { verifyToken } = require('../utils/jwt');
const prisma = require('../config/database');
const AppError = require('../utils/appError');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        gender: true,
        age: true,
        handicap: true,
        phone: true,
        location: true,
        homeCourse: true,
        about: true,
        isEmailVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 401);
    }

    if (!user.isEmailVerified) {
      throw new AppError('Please verify your email before accessing this resource', 403);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired token', 401));
    }
    next(error);
  }
};

const optionalAuthenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  return authenticate(req, res, next);
};

module.exports = { authenticate, optionalAuthenticate };
