'use strict';
// Web Development gate. Password comes from the COURSE_PASSWORD_WEBDEV environment variable.
const createCourseHandler = require('./_lib/course-handler');

module.exports = createCourseHandler({
  course: 'webdev',
  passwordEnv: 'COURSE_PASSWORD_WEBDEV',
  modules: require('./_data/webdev.json'),
});
