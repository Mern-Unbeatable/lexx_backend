const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { isGamePast } = require('../utils/gameDate');
const { formatUserName } = require('../utils/name');

const submitReview = async (hostId, gameId, revieweeId, rating) => {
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

  if (game.hostId !== hostId) {
    throw new AppError('Only the host can submit reviews for this game', 403);
  }

  if (!isGamePast(game.date, game.time)) {
    throw new AppError('You can only review players after the game has passed', 400);
  }

  const acceptedUserIds = game.joinRequests.map((request) => request.userId);
  if (!acceptedUserIds.includes(revieweeId)) {
    throw new AppError('This user was not a participant in this game', 400);
  }

  if (rating < 1 || rating > 5) {
    throw new AppError('Rating must be between 1 and 5', 400);
  }

  const existing = await prisma.review.findUnique({
    where: {
      gameId_reviewerId_revieweeId: {
        gameId,
        reviewerId: hostId,
        revieweeId,
      },
    },
  });

  if (existing) {
    throw new AppError('You have already reviewed this player for this game', 409);
  }

  const created = await prisma.review.create({
    data: {
      gameId,
      reviewerId: hostId,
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
