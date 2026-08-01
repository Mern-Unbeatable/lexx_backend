const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { isGamePast } = require('../utils/gameDate');
const { formatUserName } = require('../utils/name');
const notificationService = require('./notification.service');
const { summarizeReviews, REVIEW_SELECT } = require('../utils/reviewStats');
const { sumSpotsRequested } = require('../utils/spots');

const createJoinRequest = async (
  userId,
  gameId,
  { message, spotsRequested = 1 } = {},
  io = null,
) => {
  const requestedSpots = parseInt(spotsRequested, 10) || 1;

  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      joinRequests: {
        where: { status: 'ACCEPTED' },
        select: { id: true, spotsRequested: true },
      },
    },
  });

  if (!game) {
    throw new AppError('Game not found', 404);
  }

  if (game.hostId === userId) {
    throw new AppError('You cannot join your own game', 400);
  }

  if (isGamePast(game.date, game.time)) {
    throw new AppError('This game has already passed', 400);
  }

  if (game.status !== 'OPEN') {
    throw new AppError('This game is not accepting join requests', 400);
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (user.age < game.ageMin || user.age > game.ageMax) {
    throw new AppError(
      `Your age (${user.age}) does not meet the game requirement (${game.ageMin}-${game.ageMax})`,
      400
    );
  }

  if (user.handicap < game.handicapMin || user.handicap > game.handicapMax) {
    throw new AppError(
      `Your handicap (${user.handicap}) does not meet the game requirement (${game.handicapMin}-${game.handicapMax})`,
      400
    );
  }

  const existingRequest = await prisma.joinRequest.findUnique({
    where: { gameId_userId: { gameId, userId } },
  });

  if (existingRequest) {
    throw new AppError('You have already requested to join this game', 409);
  }

  const filledSpots = sumSpotsRequested(game.joinRequests);
  const spotsLeft = game.spotsAvailable - filledSpots;

  if (spotsLeft <= 0) {
    throw new AppError('No spots available for this game', 400);
  }

  if (requestedSpots < 1 || requestedSpots > spotsLeft) {
    throw new AppError(
      `You can request between 1 and ${spotsLeft} spot${spotsLeft === 1 ? '' : 's'}`,
      400,
    );
  }

  const joinRequest = await prisma.joinRequest.create({
    data: {
      gameId,
      userId,
      message,
      spotsRequested: requestedSpots,
    },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          age: true,
          handicap: true,
        },
      },
    },
  });

  const formatted = formatJoinRequest(joinRequest);

  try {
    await notificationService.notifyJoinRequestReceived(io, {
      hostId: game.hostId,
      joinRequest: formatted,
      game,
      requester: formatted.user,
    });
  } catch (error) {
    console.error('Failed to create join request notification:', error);
  }

  return formatted;
};

const acceptJoinRequest = async (hostId, requestId, io = null) => {
  const joinRequest = await prisma.joinRequest.findUnique({
    where: { id: requestId },
    include: {
      game: {
        include: {
          host: {
            select: { id: true, firstName: true, lastName: true },
          },
          joinRequests: {
            where: { status: 'ACCEPTED' },
            select: { id: true, spotsRequested: true },
          },
        },
      },
      user: true,
    },
  });

  if (!joinRequest) {
    throw new AppError('Join request not found', 404);
  }

  if (joinRequest.game.hostId !== hostId) {
    throw new AppError('You are not authorized to manage this request', 403);
  }

  if (joinRequest.status !== 'PENDING') {
    throw new AppError('This request has already been processed', 400);
  }

  const filledSpots = sumSpotsRequested(joinRequest.game.joinRequests);
  const spotsNeeded = Number(joinRequest.spotsRequested) || 1;
  const spotsLeft = joinRequest.game.spotsAvailable - filledSpots;

  if (spotsNeeded > spotsLeft) {
    throw new AppError(
      `Not enough spots left. This request needs ${spotsNeeded}, but only ${spotsLeft} remain`,
      400,
    );
  }

  const updated = await prisma.$transaction(async (tx) => {
    const request = await tx.joinRequest.update({
      where: { id: requestId },
      data: { status: 'ACCEPTED' },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            age: true,
            handicap: true,
            reviewsReceived: { select: REVIEW_SELECT },
          },
        },
      },
    });

    const newFilledSpots = filledSpots + spotsNeeded;
    if (newFilledSpots >= joinRequest.game.spotsAvailable) {
      await tx.game.update({
        where: { id: joinRequest.gameId },
        data: { status: 'FULL' },
      });
    }

    await tx.conversation.upsert({
      where: {
        gameId_participantId: {
          gameId: joinRequest.gameId,
          participantId: joinRequest.userId,
        },
      },
      create: {
        gameId: joinRequest.gameId,
        hostId,
        participantId: joinRequest.userId,
      },
      update: {},
    });

    return request;
  });

  const formatted = formatJoinRequest(updated);

  try {
    await notificationService.notifyJoinRequestAccepted(io, {
      userId: joinRequest.userId,
      joinRequest: formatted,
      game: joinRequest.game,
      hostName: formatUserName(joinRequest.game.host),
    });
  } catch (error) {
    console.error('Failed to create acceptance notification:', error);
  }

  return formatted;
};

const declineJoinRequest = async (hostId, requestId, io = null) => {
  const joinRequest = await prisma.joinRequest.findUnique({
    where: { id: requestId },
    include: {
      game: {
        include: {
          host: {
            select: { id: true, firstName: true, lastName: true },
          },
        },
      },
    },
  });

  if (!joinRequest) {
    throw new AppError('Join request not found', 404);
  }

  if (joinRequest.game.hostId !== hostId) {
    throw new AppError('You are not authorized to manage this request', 403);
  }

  if (joinRequest.status !== 'PENDING') {
    throw new AppError('This request has already been processed', 400);
  }

  const updated = await prisma.joinRequest.update({
    where: { id: requestId },
    data: { status: 'DECLINED' },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          age: true,
          handicap: true,
        },
      },
    },
  });

  const formatted = formatJoinRequest(updated);

  try {
    await notificationService.notifyJoinRequestDeclined(io, {
      userId: joinRequest.userId,
      joinRequest: formatted,
      game: joinRequest.game,
      hostName: formatUserName(joinRequest.game.host),
    });
  } catch (error) {
    console.error('Failed to create decline notification:', error);
  }

  return formatted;
};

const markGamesCompleted = async (gameIds) => {
  const uniqueIds = [...new Set(gameIds.filter(Boolean))];
  if (uniqueIds.length === 0) return;

  await prisma.game.updateMany({
    where: {
      id: { in: uniqueIds },
      status: { in: ['OPEN', 'FULL'] },
    },
    data: { status: 'COMPLETED' },
  });
};

const getHostingGames = async (hostId) => {
  const games = await prisma.game.findMany({
    where: { hostId },
    include: {
      joinRequests: {
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              age: true,
              handicap: true,
              reviewsReceived: { select: REVIEW_SELECT },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      },
      conversations: {
        select: { id: true, participantId: true },
      },
    },
    orderBy: [{ date: 'asc' }, { time: 'asc' }],
  });

  const upcoming = [];
  const past = [];

  for (const game of games) {
    const conversationByParticipant = new Map(
      game.conversations.map((conversation) => [
        conversation.participantId,
        conversation.id,
      ]),
    );

    const acceptedCount = game.joinRequests.filter(
      (r) => r.status === 'ACCEPTED',
    ).length;

    const formatted = {
      id: game.id,
      courseName: game.courseName,
      locationName: game.locationName,
      date: game.date,
      time: game.time,
      spotsAvailable: game.spotsAvailable,
      costPerRound: parseFloat(game.costPerRound),
      status: game.status,
      joinRequests: game.joinRequests.map((request) =>
        formatJoinRequest(request, conversationByParticipant),
      ),
      pendingCount: game.joinRequests.filter((r) => r.status === 'PENDING').length,
      acceptedCount,
      canDelete: acceptedCount === 0,
    };

    if (isGamePast(game.date, game.time)) {
      past.push({ ...formatted, status: 'COMPLETED' });
    } else {
      upcoming.push(formatted);
    }
  }

  await markGamesCompleted(past.map((game) => game.id));

  return { upcoming, past };
};

const formatPastHostedGame = (game) => {
  const acceptedRequests = game.joinRequests.filter((r) => r.status === 'ACCEPTED');
  const hostReviews = game.reviews.filter((review) => review.reviewerId === game.hostId);
  const reviewedParticipantIds = new Set(hostReviews.map((review) => review.revieweeId));
  const needsReview = acceptedRequests.some(
    (request) => !reviewedParticipantIds.has(request.userId),
  );

  return {
    id: game.id,
    courseName: game.courseName,
    locationName: game.locationName,
    date: game.date,
    time: game.time,
    spotsAvailable: game.spotsAvailable,
    costPerRound: parseFloat(game.costPerRound),
    status: 'COMPLETED',
    needsReview,
    participants: acceptedRequests.map((request) => {
      const existingReview = hostReviews.find(
        (review) => review.revieweeId === request.userId,
      );

      return {
        id: request.user.id,
        name: formatUserName(request.user),
        age: request.user.age,
        handicap: request.user.handicap,
        reviewed: !!existingReview,
        rating: existingReview ? existingReview.rating : null,
      };
    }),
  };
};

const getPastHostedGames = async (userId) => {
  const hostedGames = await prisma.game.findMany({
    where: { hostId: userId },
    include: {
      joinRequests: {
        where: { status: 'ACCEPTED' },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              age: true,
              handicap: true,
            },
          },
        },
      },
      reviews: {
        select: { reviewerId: true, revieweeId: true, rating: true },
      },
    },
    orderBy: [{ date: 'desc' }, { time: 'desc' }],
  });

  const pastGames = hostedGames.filter((game) => isGamePast(game.date, game.time));
  await markGamesCompleted(pastGames.map((game) => game.id));

  return pastGames.map(formatPastHostedGame);
};

const getPastJoinedGames = async (userId) => {
  const joinedRequests = await prisma.joinRequest.findMany({
    where: { userId, status: 'ACCEPTED' },
    include: {
      game: {
        include: {
          host: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              age: true,
              handicap: true,
              reviewsReceived: { select: REVIEW_SELECT },
            },
          },
          reviews: {
            select: { reviewerId: true, revieweeId: true, rating: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const pastRequests = joinedRequests.filter((request) =>
    isGamePast(request.game.date, request.game.time)
  );
  await markGamesCompleted(pastRequests.map((request) => request.game.id));

  return pastRequests.map((request) => {
    const ratings = request.game.host.reviewsReceived || [];
    const summary = summarizeReviews(ratings);
    const existingReview = request.game.reviews.find(
      (review) =>
        review.reviewerId === userId && review.revieweeId === request.game.host.id,
    );

    return {
      id: request.id,
      status: request.status,
      message: request.message,
      needsReview: !existingReview,
      hostReviewed: !!existingReview,
      givenRating: existingReview ? existingReview.rating : null,
      game: {
        id: request.game.id,
        courseName: request.game.courseName,
        locationName: request.game.locationName,
        date: request.game.date,
        time: request.game.time,
        costPerRound: parseFloat(request.game.costPerRound),
        status: 'COMPLETED',
      },
      host: {
        id: request.game.host.id,
        name: formatUserName(request.game.host),
        age: request.game.host.age,
        handicap: request.game.host.handicap,
        rating: summary.averageRating,
        reviewCount: summary.reviewCount,
      },
    };
  });
};

const getJoinedGames = async (userId) => {
  const requests = await prisma.joinRequest.findMany({
    where: { userId },
    include: {
      game: {
        include: {
          host: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              age: true,
              handicap: true,
              reviewsReceived: { select: REVIEW_SELECT },
            },
          },
          conversations: {
            where: { participantId: userId },
            select: { id: true },
            take: 1,
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const upcoming = [];
  const past = [];

  for (const request of requests) {
    const ratings = request.game.host.reviewsReceived || [];
    const summary = summarizeReviews(ratings);

    const formatted = {
      id: request.id,
      status: request.status,
      message: request.message,
      game: {
        id: request.game.id,
        courseName: request.game.courseName,
        locationName: request.game.locationName,
        date: request.game.date,
        time: request.game.time,
        costPerRound: parseFloat(request.game.costPerRound),
      },
      host: {
        id: request.game.host.id,
        name: formatUserName(request.game.host),
        age: request.game.host.age,
        handicap: request.game.host.handicap,
        rating: summary.averageRating,
        reviewCount: summary.reviewCount,
      },
      canChat: request.status === 'ACCEPTED',
      conversationId:
        request.status === 'ACCEPTED'
          ? request.game.conversations?.[0]?.id ?? null
          : null,
    };

    if (isGamePast(request.game.date, request.game.time)) {
      if (request.status === 'ACCEPTED') {
        past.push({
          ...formatted,
          game: { ...formatted.game, status: 'COMPLETED' },
        });
      }
    } else {
      upcoming.push(formatted);
    }
  }

  await markGamesCompleted(past.map((item) => item.game.id));

  return { upcoming, past };
};

const getMyGamesCounts = async (userId) => {
  const [hostingGames, joinedRequests] = await Promise.all([
    prisma.game.findMany({
      where: { hostId: userId },
      include: {
        joinRequests: { where: { status: 'ACCEPTED' }, select: { userId: true } },
        reviews: { select: { reviewerId: true, revieweeId: true } },
      },
    }),
    prisma.joinRequest.findMany({
      where: { userId, status: 'ACCEPTED' },
      include: {
        game: {
          select: {
            hostId: true,
            date: true,
            time: true,
            reviews: { select: { reviewerId: true, revieweeId: true } },
          },
        },
      },
    }),
  ]);

  const hostingUpcoming = hostingGames.filter((g) => !isGamePast(g.date, g.time)).length;
  const joinedUpcoming = joinedRequests.filter(
    (r) => !isGamePast(r.game.date, r.game.time)
  ).length;

  const pastHostedGames = hostingGames.filter((g) => isGamePast(g.date, g.time));
  const pastJoinedRequests = joinedRequests.filter(
    (r) => isGamePast(r.game.date, r.game.time)
  );

  let pastHostedToReview = 0;
  for (const game of pastHostedGames) {
    const acceptedCount = game.joinRequests.length;
    if (acceptedCount === 0) continue;

    const reviewedParticipantIds = new Set(
      game.reviews
        .filter((review) => review.reviewerId === game.hostId)
        .map((review) => review.revieweeId),
    );
    const hasPendingReview = game.joinRequests.some(
      (request) => !reviewedParticipantIds.has(request.userId),
    );

    if (hasPendingReview) {
      pastHostedToReview++;
    }
  }

  let pastJoinedToReview = 0;
  for (const request of pastJoinedRequests) {
    const hasReviewedHost = request.game.reviews.some(
      (review) =>
        review.reviewerId === userId && review.revieweeId === request.game.hostId,
    );

    if (!hasReviewedHost) {
      pastJoinedToReview++;
    }
  }

  return {
    hosting: hostingUpcoming,
    joined: joinedUpcoming,
    past: {
      hosted: pastHostedGames.length,
      joined: pastJoinedRequests.length,
      hostedToReview: pastHostedToReview,
      joinedToReview: pastJoinedToReview,
      total: pastHostedGames.length + pastJoinedRequests.length,
    },
  };
};

const formatJoinRequest = (request, conversationByParticipant = new Map()) => {
  const ratings = request.user?.reviewsReceived || [];
  const summary = summarizeReviews(ratings);

  return {
    id: request.id,
    status: request.status,
    message: request.message,
    spotsRequested: Number(request.spotsRequested) || 1,
    createdAt: request.createdAt,
    conversationId:
      request.status === 'ACCEPTED'
        ? conversationByParticipant.get(request.userId) ?? null
        : null,
    user: request.user
      ? {
          id: request.user.id,
          name: formatUserName(request.user),
          age: request.user.age,
          handicap: request.user.handicap,
          rating: summary.averageRating,
          reviewCount: summary.reviewCount,
        }
      : undefined,
  };
};

module.exports = {
  createJoinRequest,
  acceptJoinRequest,
  declineJoinRequest,
  getHostingGames,
  getJoinedGames,
  getPastHostedGames,
  getPastJoinedGames,
  getMyGamesCounts,
};
