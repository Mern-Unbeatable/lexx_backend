const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { isGamePast } = require('../utils/gameDate');
const { formatUserName } = require('../utils/name');

const submitReview = async (reviewerId, gameId, revieweeId, rating) => {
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

  if (rating < 1 || rating > 5) {
    throw new AppError('Rating must be between 1 and 5', 400);
  }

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
      rating: parseInt(rating, 10),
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
    createdAt: created.createdAt,
  };
};

module.exports = {
  submitReview,
};
