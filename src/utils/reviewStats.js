const round1 = (value) => Math.round(value * 10) / 10;

const reviewOverallScore = (review) => {
  if (
    review?.punctuality != null &&
    review?.friendliness != null &&
    review?.handicapAccuracy != null
  ) {
    return (review.punctuality + review.friendliness + review.handicapAccuracy) / 3;
  }

  return Number(review?.rating) || 0;
};

const summarizeReviews = (reviews = []) => {
  if (!reviews.length) {
    return {
      averageRating: null,
      reviewCount: 0,
      categoryAverages: null,
    };
  }

  const overallTotal = reviews.reduce(
    (sum, review) => sum + reviewOverallScore(review),
    0,
  );

  const punctualityTotal = reviews.reduce(
    (sum, review) => sum + (review.punctuality ?? review.rating ?? 0),
    0,
  );
  const friendlinessTotal = reviews.reduce(
    (sum, review) => sum + (review.friendliness ?? review.rating ?? 0),
    0,
  );
  const handicapAccuracyTotal = reviews.reduce(
    (sum, review) => sum + (review.handicapAccuracy ?? review.rating ?? 0),
    0,
  );

  return {
    averageRating: round1(overallTotal / reviews.length),
    reviewCount: reviews.length,
    categoryAverages: {
      punctuality: round1(punctualityTotal / reviews.length),
      friendliness: round1(friendlinessTotal / reviews.length),
      handicapAccuracy: round1(handicapAccuracyTotal / reviews.length),
    },
  };
};

const REVIEW_SELECT = {
  rating: true,
  punctuality: true,
  friendliness: true,
  handicapAccuracy: true,
};

module.exports = {
  round1,
  reviewOverallScore,
  summarizeReviews,
  REVIEW_SELECT,
};
