const reviewService = require('../services/review.service');

const submitReview = async (req, res) => {
  const { revieweeId, rating } = req.body;

  const result = await reviewService.submitReview(
    req.user.id,
    req.params.gameId,
    revieweeId,
    rating
  );

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully',
    data: result,
  });
};

module.exports = {
  submitReview,
};
