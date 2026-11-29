'use strict';
// Computer Proficiency gate. Password comes from the COURSE_PASSWORD_PROFICIENCY environment variable.
const createCourseHandler = require('./_lib/course-handler');

module.exports = createCourseHandler({
  course: 'proficiency',
  passwordEnv: 'COURSE_PASSWORD_PROFICIENCY',
  modules: require('./_data/proficiency.json'),
});
