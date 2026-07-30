const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, optionalAuthenticate } = require('../middleware/auth');
const gameController = require('../controllers/game.controller');
const joinRequestController = require('../controllers/joinRequest.controller');
const {
  createGameSchema,
  findGamesSchema,
  gameIdParamSchema,
} = require('../validations/game.validation');
const { joinRequestSchema } = require('../validations/joinRequest.validation');

const router = express.Router();

router.post(
  '/',
  authenticate,
  validate(createGameSchema),
  asyncHandler(gameController.createGame)
);
router.get(
  '/',
  optionalAuthenticate,
  validate(findGamesSchema),
  asyncHandler(gameController.findGames)
);
router.get(
  '/:id',
  optionalAuthenticate,
  validate(gameIdParamSchema),
  asyncHandler(gameController.getGameById)
);
router.delete(
  '/:id',
  authenticate,
  validate(gameIdParamSchema),
  asyncHandler(gameController.deleteGame)
);
router.post(
  '/:gameId/join',
  authenticate,
  validate(joinRequestSchema),
  asyncHandler(joinRequestController.requestToJoin)
);

module.exports = router;
