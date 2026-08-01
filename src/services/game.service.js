const prisma = require('../config/database');
const AppError = require('../utils/appError');
const { calculateDistanceKm, getBoundingBox } = require('../utils/distance');
const { getCalendarDateRange, parseCalendarDate } = require('../utils/calendarDate');
const { getPaginationParams, buildPagination } = require('../utils/pagination');
const { formatUserName } = require('../utils/name');
const { summarizeReviews, REVIEW_SELECT } = require('../utils/reviewStats');
const { sumSpotsRequested } = require('../utils/spots');

const GAME_INCLUDE = {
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
  joinRequests: {
    where: { status: 'ACCEPTED' },
    select: { id: true, spotsRequested: true },
  },
};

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
      date: parseCalendarDate(date),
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

const buildUpcomingWhere = () => {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  return {
    OR: [
      { date: { gt: startOfToday } },
      {
        date: startOfToday,
        time: { gte: currentTime },
      },
    ],
  };
};

const buildFindGamesWhere = (userId, { latitude, longitude, radiusKm, date } = {}) => {
  const conditions = [
    { status: { in: ['OPEN', 'FULL'] } },
    buildUpcomingWhere(),
  ];

  if (userId) {
    conditions.push({ hostId: { not: userId } });
  }

  const dateRange = getCalendarDateRange(date);
  if (dateRange) {
    conditions.push({ date: dateRange });
  }

  const lat = parseFloat(latitude);
  const lon = parseFloat(longitude);

  if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
    const radius =
      parseFloat(radiusKm) ||
      parseFloat(process.env.DEFAULT_SEARCH_RADIUS_KM) ||
      50;
    const box = getBoundingBox(lat, lon, radius);

    conditions.push({
      latitude: { gte: box.minLat, lte: box.maxLat },
      longitude: { gte: box.minLon, lte: box.maxLon },
    });
  }

  return { AND: conditions };
};

const sortGameResults = (results, sort, hasLocation) => {
  const sorted = [...results];

  if (sort === 'lowest_cost') {
    sorted.sort((a, b) => a.costPerRound - b.costPerRound);
    return sorted;
  }

  if (sort === 'highest_cost') {
    sorted.sort((a, b) => b.costPerRound - a.costPerRound);
    return sorted;
  }

  if (sort === 'latest_first') {
    sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return sorted;
  }

  if (hasLocation) {
    sorted.sort((a, b) => a.distanceKm - b.distanceKm);
  }

  return sorted;
};

const findGames = async (userId, filters = {}) => {
  const {
    page,
    limit,
    latitude,
    longitude,
    radiusKm,
    date,
    sort = 'latest_first',
  } = filters;

  const { page: safePage, limit: safeLimit, skip } = getPaginationParams({
    page,
    limit,
  });

  const lat = parseFloat(latitude);
  const lon = parseFloat(longitude);
  const hasLocation = !Number.isNaN(lat) && !Number.isNaN(lon);
  const where = buildFindGamesWhere(userId, {
    latitude,
    longitude,
    radiusKm,
    date,
  });
  const orderBy = date
    ? [{ date: 'asc' }, { time: 'asc' }]
    : getSortOrder(sort);

  if (hasLocation) {
    const radius =
      parseFloat(radiusKm) ||
      parseFloat(process.env.DEFAULT_SEARCH_RADIUS_KM) ||
      50;

    const games = await prisma.game.findMany({
      where,
      include: GAME_INCLUDE,
    });

    const results = games
      .map((game) => {
        const distanceKm = calculateDistanceKm(
          lat,
          lon,
          game.latitude,
          game.longitude,
        );

        return {
          ...formatGame(game),
          distanceKm: Math.round(distanceKm * 10) / 10,
        };
      })
      .filter((game) => game.distanceKm <= radius);

    const sortedResults = sortGameResults(results, sort, true);
    if (date) {
      sortedResults.sort((a, b) => a.time.localeCompare(b.time));
    }
    const data = sortedResults.slice(skip, skip + safeLimit);

    return {
      data: await attachViewerContext(data, userId),
      pagination: buildPagination(sortedResults.length, safePage, safeLimit),
    };
  }

  const [games, totalItems] = await Promise.all([
    prisma.game.findMany({
      where,
      include: GAME_INCLUDE,
      orderBy,
      skip,
      take: safeLimit,
    }),
    prisma.game.count({ where }),
  ]);

  const formattedGames = games.map((game) => ({
    ...formatGame(game),
    distanceKm: null,
  }));

  return {
    data: await attachViewerContext(formattedGames, userId),
    pagination: buildPagination(totalItems, safePage, safeLimit),
  };
};

const getGameById = async (gameId, userId) => {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: GAME_INCLUDE,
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

const formatGame = (game, { viewerJoinStatus = null } = {}) => {
  const filledSpots = sumSpotsRequested(game.joinRequests || []);
  const spotsLeft = game.spotsAvailable - filledSpots;
  const ratings = game.host?.reviewsReceived || [];
  const summary = summarizeReviews(ratings);

  return {
    id: game.id,
    courseName: game.courseName,
    locationName: game.locationName,
    latitude: game.latitude,
    longitude: game.longitude,
    date: game.date instanceof Date ? game.date.toISOString().slice(0, 10) : game.date,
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
    viewerJoinStatus,
    host: game.host
      ? {
          id: game.host.id,
          name: formatUserName(game.host),
          age: game.host.age,
          handicap: game.host.handicap,
          rating: summary.averageRating,
          reviewCount: summary.reviewCount,
        }
      : undefined,
  };
};

const getViewerJoinStatuses = async (userId, gameIds) => {
  if (!userId || gameIds.length === 0) {
    return {};
  }

  const requests = await prisma.joinRequest.findMany({
    where: {
      userId,
      gameId: { in: gameIds },
    },
    select: { gameId: true, status: true },
  });

  return Object.fromEntries(
    requests.map((request) => [request.gameId, request.status]),
  );
};

const attachViewerContext = async (formattedGames, userId) => {
  if (!userId || formattedGames.length === 0) {
    return formattedGames.map((game) => ({
      ...game,
      viewerJoinStatus: game.viewerJoinStatus ?? null,
    }));
  }

  const joinStatuses = await getViewerJoinStatuses(
    userId,
    formattedGames.map((game) => game.id),
  );

  return formattedGames.map((game) => ({
    ...game,
    viewerJoinStatus: joinStatuses[game.id] ?? null,
  }));
};

const deleteGame = async (hostId, gameId) => {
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

  if (game.hostId !== hostId) {
    throw new AppError('You can only delete games you host', 403);
  }

  if (game.joinRequests.length > 0) {
    throw new AppError(
      'This game cannot be deleted because a player has already been accepted',
      400,
    );
  }

  await prisma.game.delete({
    where: { id: gameId },
  });

  return { id: gameId };
};

module.exports = {
  createGame,
  findGames,
  getGameById,
  deleteGame,
};
