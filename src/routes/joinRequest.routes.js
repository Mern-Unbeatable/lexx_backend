const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const joinRequestController = require('../controllers/joinRequest.controller');
const { joinRequestIdParamSchema } = require('../validations/joinRequest.validation');

const router = express.Router();

router.use(authenticate);

router.patch(
  '/:id/accept',
  validate(joinRequestIdParamSchema),
  asyncHandler(joinRequestController.acceptRequest)
);
router.patch(
  '/:id/decline',
  validate(joinRequestIdParamSchema),
  asyncHandler(joinRequestController.declineRequest)
);

module.exports = router;
