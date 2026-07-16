const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const joinRequestController = require('../controllers/joinRequest.controller');
const { paginationOnlySchema } = require('../validations/pagination.validation');

const router = express.Router();

router.use(authenticate);

router.get('/counts', asyncHandler(joinRequestController.getMyGamesCounts));
router.get(
  '/hosting',
  validate(paginationOnlySchema),
  asyncHandler(joinRequestController.getHostingGames)
);
router.get(
  '/joined',
  validate(paginationOnlySchema),
  asyncHandler(joinRequestController.getJoinedGames)
);
router.get(
  '/past/hosted',
  validate(paginationOnlySchema),
  asyncHandler(joinRequestController.getPastHostedGames)
);
router.get(
  '/past/joined',
  validate(paginationOnlySchema),
  asyncHandler(joinRequestController.getPastJoinedGames)
);

module.exports = router;
