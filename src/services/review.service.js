const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { isGamePast } = require('../utils/gameDate');
const { formatUserName } = require('../utils/name');
const {
  reviewOverallScore,
  summarizeReviews,
  round1,
} = require('../utils/reviewStats');

const clampRating = (value) => {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed < 1 || parsed > 5) {
    throw new AppError('Each rating must be between 1 and 5', 400);
  }
  return parsed;
};

const submitReview = async (
  reviewerId,
  gameId,
  {
    revieweeId,
    punctuality,
    friendliness,
    handicapAccuracy,
    notes,
    comment,
  },
) => {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      joinRequests: {
        where: { status: 'ACCEPTED' },
        select: { userId: true },
      },
    },
  });

  if (!game) {
    throw new AppError('Game not found', 404);
  }

  if (!isGamePast(game.date, game.time)) {
    throw new AppError('You can only leave reviews after the game has passed', 400);
  }

  const acceptedUserIds = game.joinRequests.map((request) => request.userId);
  const isHost = game.hostId === reviewerId;
  const isAcceptedParticipant = acceptedUserIds.includes(reviewerId);

  if (isHost) {
    if (!acceptedUserIds.includes(revieweeId)) {
      throw new AppError('You can only review players who joined this game', 400);
    }
  } else if (isAcceptedParticipant) {
    if (revieweeId !== game.hostId) {
      throw new AppError('You can only review the host of this game', 400);
    }
  } else {
    throw new AppError('You are not allowed to review for this game', 403);
  }

  if (reviewerId === revieweeId) {
    throw new AppError('You cannot review yourself', 400);
  }

  const punctualityScore = clampRating(punctuality);
  const friendlinessScore = clampRating(friendliness);
  const handicapAccuracyScore = clampRating(handicapAccuracy);

  // Overall = average of the 3 category scores (e.g. 4 + 5 + 3 = 4)
  const overallRating = Math.round(
    (punctualityScore + friendlinessScore + handicapAccuracyScore) / 3,
  );

  const noteText = (notes ?? comment ?? '').trim() || null;

  const existing = await prisma.review.findUnique({
    where: {
      gameId_reviewerId_revieweeId: {
        gameId,
        reviewerId,
        revieweeId,
      },
    },
  });

  if (existing) {
    throw new AppError('You have already submitted this review', 409);
  }

  const created = await prisma.review.create({
    data: {
      gameId,
      reviewerId,
      revieweeId,
      rating: overallRating,
      punctuality: punctualityScore,
      friendliness: friendlinessScore,
      handicapAccuracy: handicapAccuracyScore,
      comment: noteText,
    },
    include: {
      reviewee: {
        select: { id: true, firstName: true, lastName: true },
      },
    },
  });

  return {
    id: created.id,
    reviewee: {
      id: created.reviewee.id,
      name: formatUserName(created.reviewee),
    },
    rating: created.rating,
    punctuality: created.punctuality,
    friendliness: created.friendliness,
    handicapAccuracy: created.handicapAccuracy,
    notes: created.comment,
    createdAt: created.createdAt,
  };
};

const getUserReviews = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, firstName: true, lastName: true },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const reviews = await prisma.review.findMany({
    where: { revieweeId: userId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      rating: true,
      punctuality: true,
      friendliness: true,
      handicapAccuracy: true,
      comment: true,
      createdAt: true,
      reviewer: {
        select: { id: true, firstName: true, lastName: true },
      },
      game: {
        select: {
          id: true,
          courseName: true,
          date: true,
          time: true,
        },
      },
    },
  });

  const summary = summarizeReviews(reviews);

  return {
    user: {
      id: user.id,
      name: formatUserName(user),
    },
    averageRating: summary.averageRating,
    totalReviews: summary.reviewCount,
    categoryAverages: summary.categoryAverages,
    reviews: reviews.map((review) => ({
      id: review.id,
      rating: round1(reviewOverallScore(review)),
      punctuality: review.punctuality,
      friendliness: review.friendliness,
      handicapAccuracy: review.handicapAccuracy,
      notes: review.comment,
      createdAt: review.createdAt,
      reviewer: {
        id: review.reviewer.id,
        name: formatUserName(review.reviewer),
      },
      game: review.game
        ? {
            id: review.game.id,
            courseName: review.game.courseName,
            date: review.game.date,
            time: review.game.time,
          }
        : null,
    })),
  };
};

module.exports = {
  submitReview,
  getUserReviews,
};
