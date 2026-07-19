const prisma = require('../config/database');
const AppError = require('../utils/appError');

const getCourses = async (query) => {
  const search = String(query.search || '').trim();
  const where = search
    ? {
        name: {
          contains: search,
          mode: 'insensitive',
        },
      }
    : {};

  return prisma.golfCourse.findMany({
    where,
    orderBy: { id: 'asc' },
    select: {
      id: true,
      name: true,
    },
  });
};

const getCourseById = async (courseId) => {
  const course = await prisma.golfCourse.findUnique({
    where: { id: courseId },
    select: {
      id: true,
      name: true,
    },
  });

  if (!course) {
    throw new AppError('Golf course not found', 404);
  }

  return course;
};

module.exports = {
  getCourses,
  getCourseById,
};
