const gameService = require('../services/game.service');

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
  const { data, pagination } = await gameService.findGames(req.user?.id, {
    page,
    limit,
    ...filters,
  });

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

const deleteGame = async (req, res) => {
  const result = await gameService.deleteGame(req.user.id, req.params.id);

  res.status(200).json({
    success: true,
    message: 'Game deleted successfully',
    data: result,
  });
};

module.exports = {
  createGame,
  findGames,
  getGameById,
  deleteGame,
};
