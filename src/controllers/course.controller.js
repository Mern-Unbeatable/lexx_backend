const courseService = require('../services/course.service');
const locationService = require('../services/location.service');
const { paginateItems } = require('../utils/pagination');

const getCourses = async (req, res) => {
  const courses = await courseService.getCourses(req.query);

  res.status(200).json({
    success: true,
    data: courses,
  });
};

const getCourseLocations = async (req, res) => {
  const { page, limit } = req.query;
  const course = await courseService.getCourseById(req.params.courseId);
  const fetchLimit = Math.min(40, page * limit);
  const locations = await locationService.searchCourseLocations(course.name, fetchLimit);
  const { data, pagination } = paginateItems(locations, page, limit);

  res.status(200).json({
    success: true,
    course,
    data,
    pagination,
  });
};

module.exports = {
  getCourses,
  getCourseLocations,
};
