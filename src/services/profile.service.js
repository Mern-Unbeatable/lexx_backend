const prisma = require('../config/database');
const AppError = require('../utils/appError');

const getProfile = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      location: true,
      homeCourse: true,
      about: true,
      handicap: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const roundsHosted = await prisma.game.count({
    where: { hostId: userId },
  });

  const roundsPlayed = await prisma.joinRequest.count({
    where: { userId, status: 'ACCEPTED' },
  });

  const reviews = await prisma.review.findMany({
    where: { revieweeId: userId },
    select: { rating: true },
  });

  const avgRating =
    reviews.length > 0
      ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length) * 10) / 10
      : null;

  return {
    id: user.id,
    currentHandicap: user.handicap,
    roundsPlayed,
    roundsHosted,
    memberSince: user.createdAt,
    averageRating: avgRating,
    totalReviews: reviews.length,
    personalInfo: {
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      location: user.location,
      homeCourse: user.homeCourse,
      about: user.about,
    },
  };
};

const updateProfile = async (userId, data) => {
  const allowedFields = ['firstName', 'lastName', 'phone', 'location', 'homeCourse', 'about'];
  const updateData = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      updateData[field] = data[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new AppError('No valid fields to update', 400);
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      phone: true,
      location: true,
      homeCourse: true,
      about: true,
      handicap: true,
      createdAt: true,
    },
  });

  return getProfile(userId);
};

module.exports = {
  getProfile,
  updateProfile,
};
