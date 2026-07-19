const { z } = require('zod');
const { paginationQuerySchema } = require('./common.validation');

const getCoursesSchema = z.object({
  query: z.object({
    search: z.string().trim().max(100).optional(),
  }),
});

const getCourseLocationsSchema = z.object({
  params: z.object({
    courseId: z.coerce.number().int().positive('Invalid course ID'),
  }),
  query: paginationQuerySchema,
});

module.exports = {
  getCoursesSchema,
  getCourseLocationsSchema,
};
