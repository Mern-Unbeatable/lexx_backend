const sumSpotsRequested = (requests = []) =>
  requests.reduce((sum, request) => sum + (Number(request.spotsRequested) || 1), 0);

module.exports = {
  sumSpotsRequested,
};
