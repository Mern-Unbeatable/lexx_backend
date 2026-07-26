const reviewService = require('../services/review.service');

const submitReview = async (req, res) => {
  const result = await reviewService.submitReview(req.user.id, req.params.gameId, {
    revieweeId: req.body.revieweeId,
    punctuality: req.body.punctuality,
    friendliness: req.body.friendliness,
    handicapAccuracy: req.body.handicapAccuracy,
    notes: req.body.notes,
    comment: req.body.comment,
  });

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully',
    data: result,
  });
};

const getUserReviews = async (req, res) => {
  const result = await reviewService.getUserReviews(req.params.userId);

  res.status(200).json({
    success: true,
    message: 'Reviews retrieved successfully',
    data: result,
  });
};

module.exports = {
  submitReview,
  getUserReviews,
};
