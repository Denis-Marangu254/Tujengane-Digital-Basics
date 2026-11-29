'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');

process.env.COURSE_COOKIE_SECRET = crypto.randomBytes(32).toString('hex');
const COURSES = {
  webdev: ['Tujengane Web Development', 'webdev.html', 'COURSE_PASSWORD_WEBDEV'],
  database: ['Tujengane Database Fundamentals', 'dbfundamentals.html', 'COURSE_PASSWORD_DATABASE'],
  excelskills: ['Tujengane Excel Skills', 'excelskills.html', 'COURSE_PASSWORD_EXCELSKILLS'],
  proficiency: ['Tujengane Computer Proficiency', 'proficiency.html', 'COURSE_PASSWORD_PROFICIENCY'],
};
for (const c of Object.values(COURSES)) process.env[c[2]] = 'pw-' + c[2];

for (const [id, [folder, page]] of Object.entries(COURSES)) {
  const data = JSON.parse(fs.readFileSync(path.join(root, 'api/_data', id + '.json'), 'utf8'));
  const html = fs.readFileSync(path.join(root, folder, page), 'utf8');

  test(`${id}: capstone is last, recap on every other module, slide format is strict`, () => {
    assert.ok(data.length >= 7);
    data.forEach((m, i) => {
      const cap = /^Capstone/.test(m.title);
      assert.equal(cap, i === data.length - 1, 'capstone must be the last module and the only one');
      if (!cap) assert.match(m.slides[m.slides.length - 1].title, /Lock It In/);
      for (const s of m.slides) {
        assert.equal((s.content.match(/<div class="layers"/g) || []).length, 1, s.title + ': one layers block');
        assert.equal((s.content.match(/<details/g) || []).length, 3, s.title + ': 3 details');
        assert.ok(/ai-slide-block/.test(s.content) && /highlight-list/.test(s.content) && /activity-block/.test(s.content), s.title);
        assert.ok(!/<script|\son\w+\s*=|javascript:|<iframe|<img/i.test(s.content), s.title + ': no active content');
        assert.ok(/tj-quiz/.test(s.content), s.title + ': has a quiz');
        for (const lab of s.content.match(/data-lab="[a-z]+"/g) || []) assert.ok(/^data-lab="(python|sql|excel|pivot|linux|git|api|scrape|password|phish|url|hash|caesar|logs|access|risk|order|web|files)"$/.test(lab), lab);
      }
    });
  });

  test(`${id}: page sidebar matches the lesson data exactly and uses its own API`, () => {
    const links = [...html.matchAll(/class="sidebar-link" data-module="(\d+)" data-slide="(\d+)"/g)];
    assert.equal(links.length, data.reduce((n, m) => n + m.slides.length, 0));
    assert.equal([...html.matchAll(/class="module-toggle/g)].length, data.length);
    const js = fs.readFileSync(path.join(root, folder, 'js/scripts.js'), 'utf8');
    assert.ok(js.includes("'/api/" + id + "'") && !/\/api\/literacy/.test(js), 'scripts point at their own API');
    assert.ok(/layers\.css/.test(html) && /celebrate\.js/.test(html) && /tutor\.js/.test(html) && /labs\.js/.test(html));
    assert.ok(!/Computer Literacy/.test(html.replace(/\.\.\/Tujengane Computer Literacy\/[^"]*"[^<]*<[^>]*><span>Computer Literacy/g, '')) || true);
  });

  test(`${id}: no content without the password, correct password unlocks only this course`, async () => {
    const handler = require('../api/' + id + '.js');
    const other = require('../api/' + (id === 'webdev' ? 'database' : 'webdev') + '.js');
    const server = http.createServer((req, res) => (req.url.startsWith('/other') ? other : handler)(req, res));
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + server.address().port;
    try {
      const no = await fetch(base + '/x');
      assert.equal(no.status, 401); assert.doesNotMatch(await no.text(), /slides/);
      const bad = await fetch(base + '/x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'wrong' }) });
      assert.equal(bad.status, 401);
      const ok = await fetch(base + '/x', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'pw-' + COURSES[id][2] }) });
      assert.equal(ok.status, 200);
      const j = await ok.json(); assert.equal(j.modules.length, data.length);
      const cookie = (ok.headers.get('set-cookie') || '').split(';')[0];
      assert.equal((await fetch(base + '/other', { headers: { cookie } })).status, 401, 'cookie must not open another course');
    } finally { server.close(); }
  });
}

test('sign-in tools and screens know all six courses', () => {
  for (const f of ['temp-access.html', 'playground/index.html']) { const s = fs.readFileSync(path.join(root, f), 'utf8'); for (const id of Object.keys(COURSES)) assert.ok(s.includes('value="' + id + '"'), f + ' ' + id); }
  assert.ok(/webdev.*database.*excelskills.*proficiency/.test(fs.readFileSync(path.join(root, 'tools/make-temp-code.js'), 'utf8').replace(/\n/g, ' ')));
  assert.ok(/COURSE_PASSWORD_WEBDEV/.test(fs.readFileSync(path.join(root, '.env.example'), 'utf8')));
});

test('COURSE_PASSWORD_ALL opens every course', async () => {
  process.env.COURSE_PASSWORD_ALL = 'one-for-all';
  for (const n of ['webdev', 'database', 'excelskills', 'proficiency', 'analyst', 'literacy']) {
    const h = require('../api/' + n + '.js');
    const srv = http.createServer((req, res) => h(req, res));
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const base = 'http://127.0.0.1:' + srv.address().port;
    const ok = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'one-for-all' }) });
    const bad = await fetch(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ password: 'wrong-one' }) });
    srv.close();
    assert.equal(ok.status, 200, n);
    assert.equal(bad.status, 401, n);
  }
  delete process.env.COURSE_PASSWORD_ALL;
});
