const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const reviewController = require('../controllers/review.controller');
const {
  submitReviewSchema,
  getUserReviewsSchema,
} = require('../validations/review.validation');

const router = express.Router();

router.use(authenticate);

router.get(
  '/user/:userId',
  validate(getUserReviewsSchema),
  asyncHandler(reviewController.getUserReviews),
);

router.post(
  '/:gameId',
  validate(submitReviewSchema),
  asyncHandler(reviewController.submitReview),
);

module.exports = router;
