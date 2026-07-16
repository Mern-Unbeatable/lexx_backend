const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const locationController = require('../controllers/location.controller');
const {
  searchLocationsSchema,
  reverseGeocodeSchema,
} = require('../validations/location.validation');

const router = express.Router();

router.use(authenticate);

router.get('/search', validate(searchLocationsSchema), asyncHandler(locationController.searchLocations));
router.get('/reverse', validate(reverseGeocodeSchema), asyncHandler(locationController.reverseGeocode));

module.exports = router;
