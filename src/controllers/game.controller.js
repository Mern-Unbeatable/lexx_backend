const gameService = require('../services/game.service');
const { paginateItems } = require('../utils/pagination');

const createGame = async (req, res) => {
  const game = await gameService.createGame(req.user.id, req.body);

  res.status(201).json({
    success: true,
    message: 'Game created successfully',
    data: game,
  });
};

const findGames = async (req, res) => {
  const { page, limit, ...filters } = req.query;
  const games = await gameService.findGames(req.user?.id, filters);
  const { data, pagination } = paginateItems(games, page, limit);

  res.status(200).json({
    success: true,
    data,
    pagination,
  });
};

const getGameById = async (req, res) => {
  const game = await gameService.getGameById(req.params.id, req.user?.id);

  res.status(200).json({
    success: true,
    data: game,
  });
};

module.exports = {
  createGame,
  findGames,
  getGameById,
};
