const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const reviewController = require('../controllers/review.controller');
const { submitReviewSchema } = require('../validations/review.validation');

const router = express.Router();

router.use(authenticate);

router.post('/:gameId', validate(submitReviewSchema), asyncHandler(reviewController.submitReview));

module.exports = router;
