'use strict';
// Database Fundamentals gate. Password comes from the COURSE_PASSWORD_DATABASE environment variable.
const createCourseHandler = require('./_lib/course-handler');

module.exports = createCourseHandler({
  course: 'database',
  passwordEnv: 'COURSE_PASSWORD_DATABASE',
  modules: require('./_data/database.json'),
});
