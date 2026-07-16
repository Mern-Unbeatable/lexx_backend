const locationService = require('../services/location.service');
const { paginateItems } = require('../utils/pagination');

const searchLocations = async (req, res) => {
  const { q, page, limit } = req.query;
  // Nominatim max limit is 40; paginate the returned suggestions locally.
  const fetchLimit = Math.min(40, (Number(page) || 1) * (Number(limit) || 10));
  const results = await locationService.searchLocations(q, fetchLimit);
  const { data, pagination } = paginateItems(results, page, limit);

  res.status(200).json({
    success: true,
    data,
    pagination,
  });
};

const reverseGeocode = async (req, res) => {
  const lat = req.query.lat ?? req.query.latitude;
  const lon = req.query.lon ?? req.query.longitude;
  const result = await locationService.reverseGeocode(lat, lon);

  res.status(200).json({
    success: true,
    data: result,
  });
};

module.exports = {
  searchLocations,
  reverseGeocode,
};
