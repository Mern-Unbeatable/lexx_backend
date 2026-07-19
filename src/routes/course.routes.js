const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const courseController = require('../controllers/course.controller');
const {
  getCoursesSchema,
  getCourseLocationsSchema,
} = require('../validations/course.validation');

const router = express.Router();

router.get('/', validate(getCoursesSchema), asyncHandler(courseController.getCourses));
router.get(
  '/:courseId/locations',
  validate(getCourseLocationsSchema),
  asyncHandler(courseController.getCourseLocations)
);

module.exports = router;
