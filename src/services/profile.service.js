const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { summarizeReviews, REVIEW_SELECT } = require('../utils/reviewStats');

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
    select: REVIEW_SELECT,
  });

  const summary = summarizeReviews(reviews);

  return {
    id: user.id,
    currentHandicap: user.handicap,
    roundsPlayed,
    roundsHosted,
    memberSince: user.createdAt,
    averageRating: summary.averageRating,
    totalReviews: summary.reviewCount,
    categoryAverages: summary.categoryAverages,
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
  const allowedFields = [
    'firstName',
    'lastName',
    'phone',
    'location',
    'homeCourse',
    'about',
    'handicap',
  ];
  const updateData = {};

  for (const field of allowedFields) {
    if (data[field] !== undefined) {
      updateData[field] =
        field === 'handicap' ? parseFloat(data[field]) : data[field];
    }
  }

  if (Object.keys(updateData).length === 0) {
    throw new AppError('No valid fields to update', 400);
  }

  await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
    },
  });

  return getProfile(userId);
};

module.exports = {
  getProfile,
  updateProfile,
};
