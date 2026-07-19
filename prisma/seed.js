require('dotenv').config();

const prisma = require('../src/config/database');
const courseNames = require('./data/golf-courses.json');

const EXPECTED_COURSE_COUNT = 2861;
const courseNameCollator = new Intl.Collator('en', {
  sensitivity: 'base',
  numeric: true,
});

const seedGolfCourses = async () => {
  if (
    courseNames.length !== EXPECTED_COURSE_COUNT ||
    courseNames.some((name) => typeof name !== 'string' || !name.trim())
  ) {
    throw new Error(`Golf course dataset must contain ${EXPECTED_COURSE_COUNT} valid names`);
  }

  const sortedCourseNames = [...courseNames].sort(courseNameCollator.compare);

  await prisma.$transaction([
    prisma.golfCourse.deleteMany(),
    prisma.golfCourse.createMany({
      data: sortedCourseNames.map((name, index) => ({
        id: index + 1,
        name,
      })),
    }),
  ]);

  const total = await prisma.golfCourse.count();
  console.log(`Seeded ${courseNames.length} golf courses (${total} total records).`);
};

seedGolfCourses()
  .catch((error) => {
    console.error('Golf course seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
