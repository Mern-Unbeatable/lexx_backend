const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const gameController = require('../controllers/game.controller');
const joinRequestController = require('../controllers/joinRequest.controller');
const {
  createGameSchema,
  findGamesSchema,
  gameIdParamSchema,
} = require('../validations/game.validation');
const { joinRequestSchema } = require('../validations/joinRequest.validation');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(createGameSchema), asyncHandler(gameController.createGame));
router.get('/', validate(findGamesSchema), asyncHandler(gameController.findGames));
router.get('/:id', validate(gameIdParamSchema), asyncHandler(gameController.getGameById));
router.post(
  '/:gameId/join',
  validate(joinRequestSchema),
  asyncHandler(joinRequestController.requestToJoin)
);

module.exports = router;
