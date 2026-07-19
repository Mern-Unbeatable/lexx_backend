const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { calculateDistanceKm } = require('../utils/distance');
const { isGamePast } = require('../utils/gameDate');
const { formatUserName } = require('../utils/name');

const createGame = async (hostId, data) => {
  const {
    courseName,
    locationName,
    latitude,
    longitude,
    date,
    time,
    spotsAvailable,
    ageMin,
    ageMax,
    handicapMin,
    handicapMax,
    costPerRound,
    notes,
  } = data;

  const game = await prisma.game.create({
    data: {
      hostId,
      courseName,
      locationName,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      date: new Date(date),
      time,
      spotsAvailable: parseInt(spotsAvailable, 10),
      ageMin: parseInt(ageMin, 10),
      ageMax: parseInt(ageMax, 10),
      handicapMin: parseFloat(handicapMin),
      handicapMax: parseFloat(handicapMax),
      costPerRound: parseFloat(costPerRound),
      notes: notes || null,
    },
    include: {
      host: {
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

  return formatGame(game);
};

const findGames = async (userId, filters) => {
  const {
    latitude,
    longitude,
    radiusKm,
    sort = 'latest_first',
  } = filters;

  const games = await prisma.game.findMany({
    where: {
      ...(userId ? { hostId: { not: userId } } : {}),
      status: { in: ['OPEN', 'FULL'] },
    },
    include: {
      host: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          age: true,
          handicap: true,
          reviewsReceived: { select: { rating: true } },
        },
      },
      joinRequests: {
        where: { status: 'ACCEPTED' },
        select: { id: true },
      },
    },
    orderBy: getSortOrder(sort),
  });

  const upcomingGames = games.filter((game) => !isGamePast(game.date, game.time));

  let results = upcomingGames.map((game) => {
    const distance =
      latitude && longitude
        ? calculateDistanceKm(
            parseFloat(latitude),
            parseFloat(longitude),
            game.latitude,
            game.longitude
          )
        : null;

    return {
      ...formatGame(game),
      distanceKm: distance !== null ? Math.round(distance * 10) / 10 : null,
    };
  });

  if (latitude && longitude) {
    const radius = parseFloat(radiusKm) || parseFloat(process.env.DEFAULT_SEARCH_RADIUS_KM) || 50;
    results = results.filter((g) => g.distanceKm !== null && g.distanceKm <= radius);
    results.sort((a, b) => a.distanceKm - b.distanceKm);
  }

  if (sort === 'lowest_cost') {
    results.sort((a, b) => parseFloat(a.costPerRound) - parseFloat(b.costPerRound));
  } else if (sort === 'highest_cost') {
    results.sort((a, b) => parseFloat(b.costPerRound) - parseFloat(a.costPerRound));
  } else if (sort === 'latest_first') {
    results.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  return results;
};

const getGameById = async (gameId, userId) => {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      host: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          age: true,
          handicap: true,
          reviewsReceived: { select: { rating: true } },
        },
      },
      joinRequests: {
        where: { status: 'ACCEPTED' },
        select: { id: true },
      },
    },
  });

  if (!game) {
    throw new AppError('Game not found', 404);
  }

  return formatGame(game);
};

const getSortOrder = (sort) => {
  switch (sort) {
    case 'lowest_cost':
      return { costPerRound: 'asc' };
    case 'highest_cost':
      return { costPerRound: 'desc' };
    default:
      return { createdAt: 'desc' };
  }
};

const formatGame = (game) => {
  const acceptedCount = game.joinRequests?.length || 0;
  const spotsLeft = game.spotsAvailable - acceptedCount;
  const ratings = game.host?.reviewsReceived || [];
  const avgRating =
    ratings.length > 0
      ? Math.round((ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length) * 10) / 10
      : null;

  return {
    id: game.id,
    courseName: game.courseName,
    locationName: game.locationName,
    latitude: game.latitude,
    longitude: game.longitude,
    date: game.date,
    time: game.time,
    spotsAvailable: game.spotsAvailable,
    spotsLeft: Math.max(0, spotsLeft),
    ageMin: game.ageMin,
    ageMax: game.ageMax,
    handicapMin: game.handicapMin,
    handicapMax: game.handicapMax,
    costPerRound: parseFloat(game.costPerRound),
    notes: game.notes,
    status: game.status,
    createdAt: game.createdAt,
    host: game.host
      ? {
          id: game.host.id,
          name: formatUserName(game.host),
          age: game.host.age,
          handicap: game.host.handicap,
          rating: avgRating,
          reviewCount: ratings.length,
        }
      : undefined,
  };
};

module.exports = {
  createGame,
  findGames,
  getGameById,
};
