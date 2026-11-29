'use strict';
// Excel Skills Assessment gate. Password comes from the COURSE_PASSWORD_EXCELSKILLS environment variable.
const createCourseHandler = require('./_lib/course-handler');

module.exports = createCourseHandler({
  course: 'excelskills',
  passwordEnv: 'COURSE_PASSWORD_EXCELSKILLS',
  modules: require('./_data/excelskills.json'),
});
