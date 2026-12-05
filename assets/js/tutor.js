/* One floating helper for the paid course pages: AI Tutor, My review list, Contact and menu.
   It replaces the old chat bubble and the mobile menu bubble (their features are inside this panel).
   It also adds a "Lock it in" closing step under every lesson. */
(function () {
  'use strict';
  var fsRoot = document.documentElement, fsOK = !!(fsRoot.requestFullscreen || fsRoot.webkitRequestFullscreen);
  var SRC = (document.currentScript && document.currentScript.src) || '';
  var course = /analyst/i.test(location.pathname) ? 'analyst' : /literacy/i.test(location.pathname) ? 'literacy' : /webdev/i.test(location.pathname) ? 'webdev' : /dbfundamentals/i.test(location.pathname) ? 'database' : /excelskills/i.test(location.pathname) ? 'excelskills' : /proficiency/i.test(location.pathname) ? 'proficiency' : null; /* null = any other page of the site */
  var COURSE_LABEL = { analyst: 'Analyst Pro', literacy: 'Computer Literacy', webdev: 'Web Development', database: 'Database Fundamentals', excelskills: 'Excel Skills Assessment', proficiency: 'Computer Proficiency' };
  var STORE = 'tjl:' + (course || 'site');
  /* Saves the Python and SQL engines in the browser after the first download (see /sw.js). */
  try { if ('serviceWorker' in navigator && /^https:|^http:\/\/localhost/.test(location.protocol + '//' + location.host)) window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); } catch (e) {}
  function pageText() { var m = document.querySelector('main') || document.body; var t = ((document.title || '') + '. ' + (m.innerText || '')).replace(/\s+/g, ' ').trim(); return t.slice(0, 2200); }
  /* What the learner has typed or produced right now (their code, answers, results and error messages), so the tutor can answer "it does not work" from what is on screen. */
  function seen(e) { if (!e || !e.getClientRects().length) return false; var c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none'; }
  function screenWork() {
    var out = [], total = 0, LIM = 3400;
    function put(label, txt, lim) { txt = String(txt || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim(); if (!txt) return; txt = txt.slice(0, lim || 1200); if (total + txt.length > LIM) txt = txt.slice(0, Math.max(0, LIM - total)); if (!txt) return; total += txt.length; out.push(label + ':\n' + txt); }
    try {
      document.querySelectorAll('textarea, select, input[type="text"], input[type="search"], input[type="number"]').forEach(function (f) {
        if (f === ta || f.closest('.tjh-form') || !seen(f)) return;
        var inPanel = !!f.closest('.tjh-panel');
        if (inPanel && f.tagName === 'SELECT') return;
        var lab = f.getAttribute('aria-label') || (f.labels && f.labels[0] && f.labels[0].innerText.trim()) || f.getAttribute('placeholder') || 'selection';
        if (inPanel) lab = 'Help panel practice box: ' + lab;
        var v = f.tagName === 'SELECT' ? (f.options[f.selectedIndex] ? f.options[f.selectedIndex].text : '') : f.value;
        put('Learner typed in "' + lab + '"', v);
      });
      document.querySelectorAll('.tj-console, .tj-friendly, .tj-out, .tj-term, .tj-total, .tj-status').forEach(function (o) {
        if (!seen(o)) return; var lab = (o.className || '').toString().split(' ')[0].replace('tj-', '');
        put('On screen (' + (lab === 'console' ? 'program output or error' : lab === 'friendly' ? 'hint shown to learner' : lab) + ')', o.innerText || o.textContent, 900);
      });
      document.querySelectorAll('.tj-quiz input:checked').forEach(function (c) { var l = c.closest('label'); put('Quiz answer chosen', l ? l.innerText : c.value, 200); });
    } catch (e) {}
    return out.join('\n\n');
  }
  var prevQ = '', prevA = '', busy = false;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function icon(c) { var i = el('i', c); i.setAttribute('aria-hidden', 'true'); return i; }
  function where() { var m = -1, s = -1; if (!course) return { module: m, slide: s }; try { if (typeof currentModule === 'number') { m = currentModule; s = currentSlide; } } catch (e) {} return { module: m, slide: s }; }
  function load() { try { return JSON.parse(localStorage.getItem(STORE) || '{}') || {}; } catch (e) { return {}; } }
  function save(o) { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) {} }

  var launcher = el('button', 'tjh-launcher'); launcher.type = 'button'; launcher.setAttribute('aria-expanded', 'false'); launcher.setAttribute('aria-label', 'Help: AI tutor, my review list, contact and menu');
  launcher.appendChild(icon('fas fa-robot')); launcher.appendChild(el('span', '', 'Help'));
  var panel = el('div', 'tjh-panel'); panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Tujengane help');
  var head = el('div', 'tjh-head'); var titleBox = el('div', 'tjh-title'); titleBox.appendChild(el('strong', '', 'Tujengane Help')); var ctxLine = el('small', 'tjh-ctx'); titleBox.appendChild(ctxLine); head.appendChild(titleBox);
  var fsBtn = el('button', 'tjh-hbtn'); fsBtn.type = 'button'; var splitBtn = el('button', 'tjh-hbtn'); splitBtn.type = 'button'; var dockBtn = el('button', 'tjh-hbtn tjh-dockbtn'); dockBtn.type = 'button';
  var close = el('button', 'tjh-hbtn tjh-x', '\u00D7'); close.type = 'button'; close.setAttribute('aria-label', 'Close help'); head.appendChild(splitBtn); head.appendChild(dockBtn); head.appendChild(close);
  var tabs = el('div', 'tjh-tabs'); tabs.setAttribute('role', 'tablist');
  var canTry = !!(course || window.TJLabs || !document.querySelector('meta[http-equiv="Content-Security-Policy"]'));
  var tabNames = canTry ? [['ai', 'Ask'], ['try', 'Practice'], ['rev', 'Review'], ['more', 'More']] : [['ai', 'Ask'], ['rev', 'Review'], ['more', 'More']], tabBtn = {}, pane = {};
  tabNames.forEach(function (t) { var b = el('button', '', t[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.addEventListener('click', function () { show(t[0]); }); tabs.appendChild(b); tabBtn[t[0]] = b; pane[t[0]] = el('div', 'tjh-pane'); });
  if (!course) { var ri = tabNames.map(function (t) { return t[0]; }).indexOf('rev'); tabNames.splice(ri, 1); delete pane.rev; tabs.removeChild(tabBtn.rev); delete tabBtn.rev; }
  Object.keys(pane).forEach(function (k) { pane[k].classList.add('tjh-p-' + k); });
  panel.appendChild(head); panel.appendChild(tabs); tabNames.forEach(function (t) { if (pane[t[0]]) panel.appendChild(pane[t[0]]); });

  /* ---- AI tab ---- */
  var log = el('div', 'tjh-log'); log.setAttribute('aria-live', 'polite');
  var chips = el('div', 'tjh-chips');
  var form = el('form', 'tjh-form'); var ta = el('textarea'); ta.rows = 1; ta.maxLength = 600; ta.placeholder = 'Ask anything about this page...'; ta.setAttribute('aria-label', 'Your question');
  var send = el('button', 'tjh-send', 'Send'); send.type = 'submit'; form.appendChild(ta); form.appendChild(send);
  var MODE_LIST = [['', 'Ask (normal)', ''], ['predict', 'Predict first', 'Start: ask me to predict the key idea of this lesson before you explain it.'], ['case', 'Give me a case', 'Start: give me one invented practice case for this lesson, and let me work on it.'], ['quiz', 'Quiz me', 'Start: quiz me on this lesson, one question at a time.'], ['teachback', 'Teach-back', 'Start: play a confused beginner and let me teach you this lesson.'], ['examiner', 'Examiner', 'Start: examine my understanding of this lesson.'], ['devil', 'Challenge me', 'Start: challenge my understanding of this lesson with the strongest objection.'], ['analogy', 'Kenyan analogy', 'Start: explain this lesson with a Kenyan small-business analogy.'], ['code', 'Review my code', '']];
  var curMode = '', modeBar = el('div', 'tjh-modebar'), modeSel = el('select'); modeSel.setAttribute('aria-label', 'Tutor mode');
  MODE_LIST.forEach(function (m) { var o = el('option', '', m[1]); o.value = m[0]; modeSel.appendChild(o); });
  modeBar.appendChild(el('span', '', 'Mode')); modeBar.appendChild(modeSel);
  modeSel.addEventListener('change', function () { curMode = modeSel.value; var m = MODE_LIST.filter(function (x) { return x[0] === curMode; })[0]; ta.placeholder = curMode === 'code' ? 'Paste your code here...' : curMode ? 'Type your answer or reply...' : 'Ask anything about this page...'; if (m && m[2]) ask(m[2]); else if (curMode === 'code') ta.focus(); });
  pane.ai.appendChild(log); pane.ai.appendChild(chips); pane.ai.appendChild(modeBar); pane.ai.appendChild(form);
  function render(box, text) {
    String(text).split('\n').forEach(function (line, i) {
      if (i) box.appendChild(document.createTextNode('\n'));
      line = line.replace(/^#+\s*/, '');
      line.split('**').forEach(function (part, j) { if (j % 2) { var b = document.createElement('strong'); b.textContent = part; box.appendChild(b); } else box.appendChild(document.createTextNode(part)); });
    });
  }
  function add(cls, text, plain) { var m = el('div', 'tjh-msg ' + cls); if (plain) m.textContent = text; else render(m, text); log.appendChild(m); log.scrollTop = log.scrollHeight; return m; }
  function ask(q) {
    q = (q || '').trim(); if (!q || busy) return;
    busy = true; chips.hidden = true;  send.disabled = true; add('tjh-user', q, true);
    var wait = add('tjh-ai tjh-note', 'Thinking...', true), w = where();
    var body = { action: 'ask', question: q, module: w.module, slide: w.slide }; if (curMode) body.mode = curMode;
    body.page = pageText(); var sw = screenWork(); if (sw) body.screen = sw;
    if (prevQ && prevA) { body.prevQ = prevQ; body.prevA = prevA; }
    var tries = course ? [course] : ['literacy', 'analyst', 'webdev', 'database', 'excelskills', 'proficiency'];
    function tryOne(i) {
      return fetch('/api/' + tries[i], { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { s: r.status, d: d }; }); })
        .then(function (x) { return (x.s === 401 && i + 1 < tries.length) ? tryOne(i + 1) : x; });
    }
    /* When the AI cannot answer, never leave the learner with nothing: say what happened, answer from the text on screen, and give next steps. */
    function cause(code) {
    if (!code) return '';
    if (code === 'no_key') return ' Cause: no AI key reached the server. The owner must add GROQ_API_KEY (or GEMINI_API_KEY) in Vercel Settings, Environment Variables, for Production, then redeploy.';
    var m = /(\w+):(\w+)/.exec(code), st = m ? m[2] : '', who = m ? m[1] : 'the AI service';
    var why = st === '401' || st === '403' ? who + ' rejected the key (wrong, expired or restricted). Create a new key and replace it.' : st === '404' ? who + ' does not know the model name. Remove any TUTOR_MODEL setting or fix it.' : st === '429' ? who + ' free quota is used up for now. Wait, or add a second provider key.' : st === 'timeout' ? who + ' was too slow to answer. Try again.' : who + ' returned an error (' + st + ').';
    return ' Cause: ' + why + ' [code ' + code + ']';
  }
  function help(why) {
      add('tjh-ai tjh-note', why, true);
      var la = localAnswer(q);
      if (la) add('tjh-ai', la);
      add('tjh-ai tjh-note', la ? 'That came straight from the page you are on. ' + (canTry ? 'You can also test it in the Practice tab. ' : '') + 'For a person, use More, then Email or WhatsApp.' : 'I could not find that on this page. Try different words, open the lesson that covers it, ' + (canTry ? 'test your idea in the Practice tab, ' : '') + 'or use More to message your trainer.', true);
    }
    tryOne(0)
      .then(function (x) {
        wait.remove();
        if (x.s === 200 && x.d.answer) {
          add('tjh-ai', x.d.answer); prevQ = q; prevA = x.d.provider === 'lessons' ? '' : x.d.answer;
          if (x.d.reason === 'no_key') add('tjh-ai tjh-note', 'Note: the AI service is not switched on yet. This answer came from the course text.' + cause('no_key'), true);
          else if (x.d.reason === 'providers_failed') add('tjh-ai tjh-note', 'Note: the AI service did not respond just now, so this answer came from the course text.' + cause(x.d.code), true);
        }
        else if (x.s === 429) add('tjh-ai tjh-note', x.d.error === 'daily_cap' ? 'The tutor is very busy today, so it is resting until tomorrow. Everything else on the page still works, and you can email your trainer from More.' : 'You have asked a lot in the last hour, so the tutor needs a short break. Try again in a few minutes. Meanwhile, re-read the lesson and test it in the Practice tab.', true);
        else if (x.s === 401) help('The tutor is switched off for visitors right now. Sign in to your course to use it.');
        else if (x.s === 503 || (x.d && (x.d.error === 'tutor_unavailable' || x.d.error === 'no_match'))) help('The AI tutor is not available right now.' + cause((x.d && x.d.code) || 'no_key'));
        else help('The tutor could not answer just now.');
      })
      .catch(function () { wait.remove(); help('No connection to the tutor. Check your internet. Answers below come from this page, which works offline.'); })
      .then(function () { busy = false; send.disabled = false; });
  }
  var STOP = ' the and for with that this what how why when where does about from into your you are was were can could would should have has had not but its it\'s than then them they their there which who whom will shall may might must also just more most some any each one two use used using make made like give tell please explain mean means meaning lesson page ';
  function localAnswer(question) {
    var box = document.querySelector('.slide-content') || document.querySelector('main') || document.body;
    var text = (box.innerText || '').replace(/\s+/g, ' ');
    var words = {}; question.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(' ').forEach(function (w) { if (w.length > 2 && STOP.indexOf(' ' + w + ' ') < 0) words[w] = 1; });
    var keys = Object.keys(words); if (!keys.length) return '';
    var sents = (text.match(/[^.!?]+[.!?]?/g) || []).map(function (t) { return t.trim(); }).filter(function (t) { return t.length > 30 && t.length < 320; });
    var scored = sents.map(function (t, i) { var l = t.toLowerCase(), n = 0; keys.forEach(function (k) { if (l.indexOf(k) > -1) n++; }); return { t: t, i: i, n: n }; }).filter(function (x) { return x.n > 0; });
    if (!scored.length) return '';
    scored.sort(function (a, b) { return b.n - a.n || a.i - b.i; });
    var top = scored.slice(0, 3).sort(function (a, b) { return a.i - b.i; });
    return 'Here is what this page says about it:\n' + top.map(function (x) { return '• ' + x.t; }).join('\n');
  }
  [['Explain simply', 'Explain this lesson in simple words.'], ['Quiz me', 'Ask me one question about this lesson and wait for my answer.'], ['I am stuck', 'I am stuck on this lesson. Help me step by step with a hint.']].forEach(function (c) {
    var b = el('button', '', c[0]); b.type = 'button'; b.addEventListener('click', function () { ask(c[1]); }); chips.appendChild(b);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); var q = ta.value; ta.value = ''; ask(q); });
  ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.dispatchEvent(new Event('submit', { cancelable: true })); } });

  /* ---- My review tab ---- */
  var rev = el('div', 'tjh-list'); if (pane.rev) pane.rev.appendChild(rev);
  function go(m, s) {
    var a = document.querySelector('.sidebar-link[data-module="' + m + '"][data-slide="' + s + '"]') || document.querySelector('.module-slides a[data-module="' + m + '"][data-slide="' + s + '"]');
    if (a) { a.click(); if (!docked) { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); paintDock(); } }
  }
  var DAY = 86400000, REVIEW_DEBT = 3;
  function progress() { try { return JSON.parse(localStorage.getItem(STORE + ':p') || '{}') || {}; } catch (e) { return {}; } }
  function saveProgress(o) { try { localStorage.setItem(STORE + ':p', JSON.stringify(o)); } catch (e) {} }
  function totalLessons() { return document.querySelectorAll('.module-slides a[data-module]').length; }
  function renderRev() {
    if (!course) return;
    var st = load(), keys = Object.keys(st), now = Date.now();
    var need = keys.filter(function (k) { var it = st[k]; return it.s !== 'got' || (it.d && now - it.d > 2 * DAY); });
    var got = keys.filter(function (k) { return st[k].s === 'got'; }).length;
    var pr = progress(), seen = Object.keys(pr.v || {}).length, total = totalLessons();
    while (rev.firstChild) rev.removeChild(rev.firstChild);
    if (total) {
      rev.appendChild(el('h3', '', 'Your progress'));
      var bar = el('div'); bar.style.cssText = 'height:10px;border-radius:6px;background:#e1e8e4;overflow:hidden'; var fill = el('div'); fill.style.cssText = 'height:100%;background:#49a078;width:' + Math.min(100, Math.round(100 * seen / total)) + '%'; bar.appendChild(fill); rev.appendChild(bar);
      rev.appendChild(el('p', 'tjh-note', seen + ' of ' + total + ' lessons opened, ' + got + ' locked in.'));
      if (pr.last) { var rb = el('button', 'tjh-item'); rb.type = 'button'; var rt = el('span'); rt.appendChild(document.createTextNode('Continue where you left off')); rt.appendChild(el('small', '', pr.last.t)); rb.appendChild(rt); rb.appendChild(icon('fas fa-chevron-right')); rb.addEventListener('click', function () { go(pr.last.m, pr.last.i); }); rev.appendChild(rb); }
    }
    rev.appendChild(el('h3', '', need.length ? 'Come back to these' : 'Nothing to review yet'));
    rev.appendChild(el('p', 'tjh-note', 'Under every lesson, tell yourself honestly: can I explain it? Partly and Not yet lessons wait here, and lessons you locked in come back after 2 days so they stay in your memory.'));
    need.forEach(function (k) {
      var it = st[k], b = el('button', 'tjh-item'); b.type = 'button';
      var t = el('span'); t.appendChild(document.createTextNode(it.t)); t.appendChild(el('small', '', it.s === 'part' ? 'Partly understood' : it.s === 'not' ? 'Not yet' : 'Refresh: can you still explain it?')); b.appendChild(t); b.appendChild(icon('fas fa-chevron-right'));
      b.addEventListener('click', function () { go(it.m, it.i); }); rev.appendChild(b);
    });
    tabBtn.rev.textContent = 'My review' + (need.length ? ' (' + need.length + ')' : '');
  }

  /* ---- Contact & menu tab ---- */
  var more = el('div', 'tjh-list'); pane.more.appendChild(more);
  function linkBtn(label, ic, href, ext) { var a = el('a', 'tjh-link'); a.href = href; if (ext) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } var s = el('span'); s.appendChild(icon(ic)); s.appendChild(document.createTextNode('  ' + label)); a.appendChild(s); return a; }
  function actBtn(label, ic, fn) { var b = el('button', 'tjh-link'); b.type = 'button'; var s = el('span'); s.appendChild(icon(ic)); s.appendChild(document.createTextNode('  ' + label)); b.appendChild(s); b.addEventListener('click', fn); return b; }
  if (homeHref() && !/^\/?(index\.html)?$/.test(location.pathname)) { more.appendChild(el('h3', '', 'Navigate')); more.appendChild(linkBtn('Home: all courses', 'fas fa-home', homeHref(), false)); }
  more.appendChild(el('h3', '', 'Practise'));
  if (!/^\/playground/.test(location.pathname)) more.appendChild(linkBtn('Practice Playground (Python, SQL, Cyber Lab)', 'fas fa-flask', '/playground/', true));
  if (document.getElementById('mobile-nav-dropdown')) {
    more.appendChild(el('h3', '', 'Menu'));
    more.appendChild(actBtn('Open the navigation menu', 'fas fa-bars', function () { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); paintDock(); var d = document.getElementById('mobile-nav-dropdown'); if (d) d.classList.add('active'); }));
  }
  more.appendChild(el('h3', '', 'Contact your trainer'));
  more.appendChild(linkBtn('WhatsApp (fastest)', 'fab fa-whatsapp', 'https://wa.me/254791360805?text=' + encodeURIComponent('Hi DericBI, I need help with ' + (COURSE_LABEL[course] || 'Tujengane')), true));
  more.appendChild(linkBtn('Email us', 'fas fa-envelope', 'mailto:dericmarangu@gmail.com?subject=' + encodeURIComponent((COURSE_LABEL[course] || 'Tujengane') + ' help'), false));
  if (typeof openModal === 'function' && document.getElementById('projectModal')) more.appendChild(actBtn('Enroll or request training', 'fas fa-rocket', function () { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); paintDock(); try { openModal('projectModal'); } catch (e) {} }));
  more.appendChild(el('p', 'tjh-note', 'Usually we reply within 1 hour.'));

  /* ---- Try it tab: a small Python / SQL practice box that sits next to the lesson ---- */
  var tryKind = course === 'database' ? 'sql' : 'py', tryApi = {}, tryBox = {}, tryReady = false;
  function ensureLabs(cb) {
    if (window.TJLabs) return cb(true);
    var base = SRC ? SRC.replace(/js\/tutor\.js.*$/, '') : '/assets/';
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'css/labs.css'; document.head.appendChild(l);
    var sc = document.createElement('script'); sc.src = base + 'js/labs.js'; sc.onload = function () { cb(!!window.TJLabs); }; sc.onerror = function () { cb(false); }; document.head.appendChild(sc);
  }
  function lessonCode() { var c = document.querySelector('.slide-content pre code') || document.querySelector('main pre code'); return c ? c.textContent.replace(/\s+$/, '') + '\n' : ''; }
  function setKind(k) {
    tryKind = k;
    ['py', 'sql'].forEach(function (x) { if (tryBox[x]) tryBox[x].hidden = x !== k; if (kindBtn[x]) kindBtn[x].setAttribute('aria-pressed', String(x === k)); });
    if (!tryApi[k] && window.TJLabs) {
      tryApi[k] = k === 'py'
        ? window.TJLabs.mountPython(tryBox.py, { code: '# Try things here while you read the lesson\nprint("Hello, Tujengane")\n', saveKey: 'tjh:try:py', label: 'Python - edit, then press Run' })
        : window.TJLabs.mountSql(tryBox.sql, { code: 'SELECT * FROM customers;', saveKey: 'tjh:try:sql', label: 'SQL - edit, then press Run' });
    }
  }
  var kindBtn = {}, tryPane = pane.try;
  if (tryPane) {
    var kr = el('div', 'tjh-kind'); tryPane.appendChild(kr);
    var kinds = [['py', 'Python']]; if (course !== 'literacy' && course !== 'proficiency') kinds.push(['sql', 'SQL']); if (course === 'database') kinds.reverse();
    kinds.forEach(function (k) { var b = el('button', '', k[1]); b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.addEventListener('click', function () { setKind(k[0]); }); kr.appendChild(b); kindBtn[k[0]] = b; });
    var tryActs = el('div', 'tjh-tryacts'); tryPane.appendChild(tryActs);
    var scroller = el('div', 'tjh-tryscroll'); tryPane.appendChild(scroller);
    tryBox.py = el('div', 'tj-lab'); tryBox.sql = el('div', 'tj-lab'); scroller.appendChild(tryBox.py); scroller.appendChild(tryBox.sql);
    var tmsg = el('p', 'tjh-note', 'Loading the practice box...'); scroller.insertBefore(tmsg, scroller.firstChild);
    function sendCode(lead) {
      var a = tryApi[tryKind]; if (!a) return;
      var code = (a.getCode() || '').slice(0, 700), outp = (a.getOutput ? a.getOutput() : '').slice(0, 450);
      showTab('ai');
      ask(lead + '\nMy ' + (tryKind === 'py' ? 'Python' : 'SQL') + ' code:\n' + code + '\nWhat it showed: ' + (outp || '(I have not run it yet)'));
    }
    [['Lesson code', function () { var c = lessonCode(), a = tryApi[tryKind]; if (!c) { tmsg.hidden = false; tmsg.textContent = 'This lesson has no code to copy. Type your own and press Run.'; return; } if (a && tryKind === 'py') { a.setCode(c); } }],
     ['Explain result', function () { sendCode('Explain what my code did and why it gave this result. Keep it short.'); }],
     ['Check attempt', function () { sendCode('Check my attempt for this lesson. Tell me what is right and what is wrong. Give a hint, not the full answer.'); }],
     ['Challenge me', function () { showTab('ai'); ask('Give me one small challenge from this lesson that I can try in the practice box. Do not give the solution. When I tap Check my attempt, review it.'); }]
    ].forEach(function (x) { var b = el('button', '', x[0]); b.type = 'button'; b.addEventListener('click', x[1]); tryActs.appendChild(b); });
    tryReady = false;
  }
  function initTry() {
    if (!tryPane || tryReady) return; tryReady = true;
    ensureLabs(function (okk) {
      var m = scroller.querySelector('.tjh-note');
      if (!okk) { if (m) m.textContent = 'The practice box could not load here. Use the Playground page instead.'; tryReady = false; return; }
      if (m) m.hidden = true;
      setKind(kindBtn[tryKind] ? tryKind : 'py');
    });
  }

  var cur = 'ai';
  function splitOn() { return canTry && docked && wide() && pref('split') !== '0'; }
  function showTab(name) {
    cur = name;
    var vis = {}; vis[name] = 1; if (splitOn() && (name === 'ai' || name === 'try')) { vis.ai = 1; vis.try = 1; }
    tabNames.forEach(function (t) { if (pane[t[0]]) pane[t[0]].hidden = !vis[t[0]]; tabBtn[t[0]].setAttribute('aria-selected', String(t[0] === name)); });
    panel.classList.toggle('tjh-both', !!(vis.ai && vis.try));
    if (name === 'rev') renderRev();
    if (vis.try) initTry();
    if (vis.ai && !(vis.ai && vis.try)) ta.focus();
    paintSplit();
  }
  var show = showTab;

  /* ---- docking: panel sits beside (wide screens) or below (small screens) the lesson ---- */
  function pref(k) { try { return localStorage.getItem('tjh:' + k); } catch (e) { return null; } }
  function setPref(k, v) { try { localStorage.setItem('tjh:' + k, v); } catch (e) {} }
  var docked = pref('dock') !== '0';
  /* resizable: drag the grip (left edge on wide screens, top edge on small ones); keys and double-click work too */
  var grip = el('div', 'tjh-grip'); grip.setAttribute('role', 'separator'); grip.tabIndex = 0; grip.setAttribute('aria-label', 'Resize help panel. Drag, or use arrow keys. Double-click to reset.');
  panel.insertBefore(grip, panel.firstChild);
  var root = document.documentElement;
  function wide() { return window.innerWidth >= 1000; }
  function clampW(w) { return Math.max(320, Math.min(w, Math.round(window.innerWidth * 0.6), 760)); }
  function clampH(h) { return Math.max(Math.round(window.innerHeight * 0.3), Math.min(h, Math.round(window.innerHeight * 0.8))); }
  var sizeW = parseInt(pref('w'), 10) || 440, sizeH = parseInt(pref('h'), 10) || Math.round(window.innerHeight * 0.58);
  function applySize() { sizeW = clampW(sizeW); sizeH = clampH(sizeH); root.style.setProperty('--tjh-w', sizeW + 'px'); root.style.setProperty('--tjh-h', sizeH + 'px'); fitBars(); }
  /* full-width fixed bars (page headers and footers) shrink so nothing hides under the docked panel */
  var squeezed = [];
  function fitBars() {
    squeezed.forEach(function (x) { x.e.style.width = x.w; x.e.style.overflow = x.o; x.e.style.flexWrap = x.f; }); squeezed = [];
    if (!(docked && !panel.hidden && wide())) return;
    var seen = document.querySelectorAll('body > *');
    for (var i = 0; i < seen.length; i++) {
      var e = seen[i]; if (e === panel || e === launcher || panel.contains(e)) continue;
      var cs = getComputedStyle(e); if (cs.position !== 'fixed') continue;
      var r = e.getBoundingClientRect();
      if (r.left <= 1 && r.right >= window.innerWidth - 2 && r.width > 0) { squeezed.push({ e: e, w: e.style.width, o: e.style.overflow, f: e.style.flexWrap }); e.style.width = 'calc(100% - ' + sizeW + 'px)'; e.style.overflow = 'hidden'; e.style.flexWrap = 'nowrap'; }
    }
  }
  function drag(ev) {
    ev.preventDefault(); var move, up; document.body.classList.add('tjh-resizing');
    move = function (m) { if (wide()) sizeW = window.innerWidth - m.clientX; else sizeH = window.innerHeight - m.clientY; applySize(); };
    up = function () { document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.body.classList.remove('tjh-resizing'); setPref('w', sizeW); setPref('h', sizeH); };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
  }
  grip.addEventListener('pointerdown', drag);
  grip.addEventListener('dblclick', function () { sizeW = 440; sizeH = Math.round(window.innerHeight * 0.58); applySize(); setPref('w', sizeW); setPref('h', sizeH); });
  grip.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? 30 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? -30 : 0; if (!d) return; e.preventDefault();
    if (wide()) sizeW += d; else sizeH += d; applySize(); setPref('w', sizeW); setPref('h', sizeH);
  });
  window.addEventListener('resize', function () { applySize(); });
  function paintDock() {
    var isOpen = !panel.hidden;
    panel.classList.toggle('tjh-dock', docked);
    document.body.classList.toggle('tjh-docked-open', docked && isOpen);
    launcher.hidden = isOpen;
    applySize();
    dockBtn.textContent = docked ? 'Float' : 'Dock';
    dockBtn.setAttribute('aria-label', docked ? 'Float the help window over the page' : 'Dock the help window beside the lesson');
  }
  dockBtn.addEventListener('click', function () { docked = !docked; setPref('dock', docked ? '1' : '0'); paintDock(); showTab(cur); });
  function paintSplit() { var can = canTry && docked && wide(); splitBtn.hidden = !can; var on = splitOn(); splitBtn.textContent = on ? 'Single' : 'Split'; splitBtn.setAttribute('aria-label', on ? 'Show one tool at a time' : 'Show the tutor and practice box together'); }
  splitBtn.addEventListener('click', function () { setPref('split', splitOn() ? '0' : '1'); showTab(cur === 'try' ? 'try' : 'ai'); });
  function lessonTitle() { var h = document.querySelector('.slide-content h2, main h1, h1'); return h ? h.textContent.trim().slice(0, 70) : ''; }
  function paintCtx() { var t = lessonTitle(); ctxLine.textContent = t || 'Ask, practise, review'; }
  function open() {
    panel.hidden = false; launcher.setAttribute('aria-expanded', 'true');
    if (!log.children.length) add('tjh-ai tjh-note', course ? 'Ask about the lesson on your screen. I explain and give hints, not answers to checks.' : 'Ask about this page or any Tujengane topic. I can see this page.', true);
    paintDock(); paintCtx();
    showTab(pref('tab') && tabBtn[pref('tab')] ? pref('tab') : 'ai');
  }
  function openPanel(tab) { if (panel.hidden) open(); if (tabBtn[tab]) showTab(tab); }
  function shut() { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); paintDock(); sched(); }
  tabs.addEventListener('click', function () { setPref('tab', cur); });
  /* ---- full screen (whole page, so the lesson, the panel and the labs all stay together) ---- */
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  /* ---- Focus mode: only the slide area (lesson, labs, Previous / Next) fills the screen ---- */
  function focusTarget() { var sc = document.getElementById('slide-container'); return sc ? (sc.closest('.max-w-5xl') || sc.closest('.main-content') || sc.parentNode) : null; }
  var focusOn = false;
  function setFocus(on) {
    var t = focusTarget(); if (!t) return; focusOn = on; t.classList.toggle('tjh-focusing', on);
    try { if (on) { var r = (t.requestFullscreen || t.webkitRequestFullscreen); if (r) { var q = r.call(t); if (q && q.catch) q.catch(function () {}); } } else if (isFs()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
    focusMoved(); paintFocus(); setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 150);
  }
  function toggleFs() { setFocus(!focusOn); }
  function paintFs() { if (focusOn && !isFs()) { focusOn = false; var t = focusTarget(); if (t) t.classList.remove('tjh-focusing'); focusMoved(); } paintFocus(); }
  var focusBtn = el('button', 'tjh-focusbtn'); focusBtn.type = 'button';
  function paintFocus() { focusBtn.innerHTML = ''; focusBtn.appendChild(icon(focusOn ? 'fas fa-compress' : 'fas fa-expand')); var l = focusOn ? 'Exit focus mode' : 'Focus on this slide: full screen, nothing else (press F; Esc to leave; arrow keys change slide)'; focusBtn.setAttribute('aria-label', l); focusBtn.title = l; }
  focusBtn.addEventListener('click', toggleFs); paintFocus();
  /* sits inside the slide, bottom-right corner of the part of the slide you can see, whatever the layout */
  var focusRaf = 0;
  function placeFocus() {
    focusRaf = 0; var sc = document.getElementById('slide-container'); if (!sc) return;
    if (focusBtn.parentNode !== (focusTarget() || document.body)) (focusTarget() || document.body).appendChild(focusBtn);
    var r = sc.getBoundingClientRect(), ft = document.querySelector('footer'), fr = ft && !focusOn ? ft.getBoundingClientRect() : null, H = window.innerHeight, W = window.innerWidth;
    var bottom = Math.min(r.bottom, fr && fr.top > 0 ? fr.top : H, H), right = Math.min(r.right, W), top = Math.max(r.top, 0);
    var nv = document.querySelector('.navigation'), nr = nv && nv.getBoundingClientRect();
    var live = !!(nv && !nv.classList.contains('hidden') && nr.height > 0 && sc.firstElementChild && (sc.textContent || '').trim().length > 20);
    var show = live && r.width > 120 && bottom - top > 120 && right > 80;
    if (!show && focusOn) setFocus(false);
    focusBtn.style.display = show ? '' : 'none'; if (!show) return;
    focusBtn.style.left = (right - 54) + 'px'; focusBtn.style.top = (bottom - 54) + 'px';
  }
  function mountFocus() { if (!focusRaf) focusRaf = requestAnimationFrame(placeFocus); return !!document.getElementById('slide-container'); }
  window.addEventListener('resize', mountFocus); document.addEventListener('scroll', mountFocus, true);
  setInterval(function () { if (document.visibilityState === 'visible') mountInline(); }, 1500);
  setInterval(function () { if (document.visibilityState === 'visible') mountFocus(); }, 1000);
  document.addEventListener('fullscreenchange', paintFs); document.addEventListener('webkitfullscreenchange', paintFs);
  document.addEventListener('keydown', function (e) { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && focusTarget()) { var t = e.target, tg = t && t.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA' || tg === 'SELECT' || (t && t.isContentEditable)) return; toggleFs(); } else if (e.key === 'Escape' && focusOn && panel.hidden) setFocus(false); });

  var dodgeT = 0;
  function sched() { clearTimeout(dodgeT); dodgeT = setTimeout(placeLauncher, 220); }
  /* Help lives bottom-left, docked at the foot of the lesson list on wide screens, and in the top bar on small ones. Never over content. */
  /* phones hide the header links, so a Home button sits beside Help (course and tool pages only) */
  var homeBtn = null;
  function homeHref() {
    var as = document.querySelectorAll('nav a'), i, t;
    for (i = 0; i < as.length; i++) { t = (as[i].textContent || '').replace(/\s+/g, ' ').trim().toLowerCase(); if (t === 'home') return as[i].href; }
    return '';
  }
  function syncHome(host) {
    if (!host || !document.querySelector('nav .hamburger') || /^\/?(index\.html)?$/.test(location.pathname)) { if (homeBtn && homeBtn.parentNode) homeBtn.parentNode.removeChild(homeBtn); return; }
    var h = homeHref(); if (!h) return;
    if (!homeBtn) { homeBtn = el('a', 'tjh-home'); homeBtn.setAttribute('aria-label', 'Home: back to all courses'); homeBtn.appendChild(icon('fas fa-home')); homeBtn.appendChild(el('span', '', 'Home')); }
    homeBtn.href = h;
    if (launcher.parentNode === host && (homeBtn.parentNode !== host || homeBtn.nextSibling !== launcher)) host.insertBefore(homeBtn, launcher);
  }
  function mountInline() {
    var host, want, before = null;
    if (focusOn) { var nx = document.getElementById('nextBtn'); host = nx && nx.parentNode; want = 'focus'; before = nx; }
    else {
      var fl = window.innerWidth >= 769 && document.querySelector('footer .footer-logo'), nl = document.querySelector('nav .nav-links');
      if (fl && fl.getBoundingClientRect().width > 0) { host = fl; want = 'foot'; } else { host = nl && nl.parentNode; want = 'nav'; before = host && host.firstChild; }
    }
    if (!host) return false;
    if (launcher.getAttribute('data-inl') === want && launcher.parentNode === host) { syncHome(want === 'nav' ? host : null); return true; }
    host.insertBefore(launcher, before);
    launcher.classList.remove('tjh-inline', 'tjh-foot', 'tjh-infocus'); launcher.classList.add({ nav: 'tjh-inline', foot: 'tjh-foot', focus: 'tjh-infocus' }[want]); launcher.setAttribute('data-inl', want);
    ['left', 'top', 'right', 'bottom'].forEach(function (k) { launcher.style[k] = ''; }); syncHome(want === 'nav' ? host : null); return true;
  }
  /* in focus mode only the slide area is on screen, so the Help button and its panel move in with it */
  function focusMoved() {
    var t = focusTarget(), nav = document.getElementById('slide-navigator-modal');
    if (t && focusOn) { t.appendChild(panel); if (nav && nav.parentNode !== t) { nav._tjhHome = nav._tjhHome || { p: nav.parentNode, n: nav.nextSibling }; t.appendChild(nav); } }
    else {
      if (panel.parentNode !== document.body) document.body.appendChild(panel);
      if (nav && nav._tjhHome) { try { nav._tjhHome.p.insertBefore(nav, nav._tjhHome.n && nav._tjhHome.n.parentNode === nav._tjhHome.p ? nav._tjhHome.n : null); } catch (e) { document.body.appendChild(nav); } nav._tjhHome = null; }
    }
    mountInline();
  }
  window.addEventListener('resize', function () { setTimeout(mountInline, 120); });
  function placeLauncher() {
    mountFocus(); if (mountInline()) return;
    if (!document.body.contains(launcher) || !panel.hidden) return;
    if (launcher.matches(':hover') || document.activeElement === launcher) return;
    var W = window.innerWidth, H = window.innerHeight, lw = launcher.offsetWidth || 48, lh0 = launcher.offsetHeight || 48, lh = lh0, pad = 10, gap = 8;
    var els = document.querySelectorAll('button, a[href], input, select, textarea, summary, [role="button"], [onclick]'), rects = [], i, e, r, cs;
    for (i = 0; i < els.length; i++) {
      e = els[i]; if (e === launcher || panel.contains(e)) continue;
      r = e.getBoundingClientRect(); if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.pointerEvents === 'none') continue;
      rects.push(r);
    }
    var cx = parseFloat(launcher.style.left), cy = parseFloat(launcher.style.top);
    if (!isNaN(cx) && !isNaN(cy) && cx >= 0 && cy >= 0 && cx + lw <= W && cy + lh <= H) { // already placed: stay put unless something is now underneath
      var hit = false; for (i = 0; i < rects.length; i++) { var q0 = rects[i]; if (Math.min(cx + lw + gap, q0.right) - Math.max(cx - gap, q0.left) > 0 && Math.min(cy + lh + gap, q0.bottom) - Math.max(cy - gap, q0.top) > 0) { hit = true; break; } }
      if (!hit) return;
    }
    var xs = [pad, W - lw - pad], ys = [0.93, 0.85, 0.7, 0.55, 0.4, 0.25, 0.12], cand = [];
    xs.forEach(function (x) { ys.forEach(function (f) { cand.push([x, Math.max(pad, Math.min(H - lh - pad, Math.round(H * f - lh / 2)))]); }); });
    var best = null, bestA = Infinity;
    for (i = 0; i < cand.length; i++) {
      var a = 0, c = cand[i];
      rects.forEach(function (q) { var ox = Math.min(c[0] + lw + gap, q.right) - Math.max(c[0] - gap, q.left), oy = Math.min(c[1] + lh + gap, q.bottom) - Math.max(c[1] - gap, q.top); if (ox > 0 && oy > 0) a += ox * oy; });
      if (a < bestA) { bestA = a; best = c; } if (a === 0) break;
    }
    if (best) { launcher.style.right = 'auto'; launcher.style.bottom = 'auto'; launcher.style.left = best[0] + 'px'; launcher.style.top = best[1] + 'px'; }
  }
  window.addEventListener('resize', sched); window.addEventListener('orientationchange', sched);
  document.addEventListener('scroll', sched, true); document.addEventListener('click', function () { setTimeout(sched, 350); }, true); document.addEventListener('keyup', sched, true);
  setTimeout(placeLauncher, 400); setTimeout(placeLauncher, 1800); setInterval(function () { if (document.visibilityState === 'visible') placeLauncher(); }, 8000);
  launcher.addEventListener('click', function () { if (panel.hidden) open(); else shut(); });
  close.addEventListener('click', shut);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) shut(); });

  /* ---- "Lock it in" closing step under every lesson ---- */
  function enhanceCheck(c) {
    var d = c.querySelector('details.layer-check .layer-body');
    if (!d || d.getAttribute('data-tjh')) return;
    var ans = null; d.querySelectorAll('p').forEach(function (p) { if (!ans && /^\s*Answer:/.test(p.textContent)) ans = p; });
    if (!ans) return;
    d.setAttribute('data-tjh', '1'); ans.hidden = true;
    var box = el('div'); box.appendChild(el('p', 'tjh-note', 'Write your answer first, in your own words. Trying to recall it is what builds memory. Then check it.'));
    var t = el('textarea'); t.rows = 3; t.setAttribute('aria-label', 'Your answer'); t.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid #c4d3ca;border-radius:10px;padding:8px;font:inherit';
    var b = el('button', '', 'Check my answer'); b.type = 'button'; b.style.cssText = 'margin-top:8px;min-height:44px;padding:8px 16px;border-radius:10px;border:0;background:#256d4f;color:#fff;font-weight:700;cursor:pointer';
    var tip = el('p', 'tjh-note'); tip.hidden = true; tip.textContent = 'Compare with yours: what did you miss or get differently? Fix it in your own words.';
    b.addEventListener('click', function () { if (t.value.trim().split(/\s+/).filter(Boolean).length < 3 && !b.getAttribute('data-sure')) { b.setAttribute('data-sure', '1'); b.textContent = 'Show it anyway'; tip.hidden = false; tip.textContent = 'Try writing at least a short answer first. If you are really stuck, press again.'; return; } ans.hidden = false; tip.hidden = false; tip.textContent = 'Compare with yours: what did you miss or get differently? Fix it in your own words.'; b.hidden = true; });
    box.appendChild(t); box.appendChild(b); box.appendChild(tip); d.insertBefore(box, d.firstChild);
  }
  function addLock() {
    var c = document.querySelector('.slide-content');
    if (!c || c.querySelector('.tjh-lock')) return;
    var w = where(), titleEl = c.querySelector('h2'); if (w.module < 0 || !titleEl) return;
    var pr0 = progress(), fresh = !(pr0.v && pr0.v[w.module + ':' + w.slide]);
    if (fresh && !c.querySelector('.tjh-gate')) {
      var st0 = load(), now0 = Date.now(), due = Object.keys(st0).filter(function (k) { var it = st0[k]; return it.s !== 'got' || (it.d && now0 - it.d > 2 * DAY); });
      var skipped = 0; try { skipped = +(sessionStorage.getItem('tjh:skip') || 0); } catch (e) {}
      if (due.length >= REVIEW_DEBT && now0 > skipped) {
        c.classList.add('tjh-gated');
        var g = el('div', 'tjh-gate'); g.setAttribute('role', 'region'); g.setAttribute('aria-label', 'Review first');
        g.appendChild(el('h3', '', 'Review first, then move on'));
        g.appendChild(el('p', '', 'You have ' + due.length + ' lessons waiting for review. Clearing them first is what makes new lessons stick. It takes a few minutes.'));
        var gb = el('button', 'tjh-gbtn', 'Open my review list'); gb.type = 'button'; gb.addEventListener('click', function () { openPanel('rev'); });
        var gs = el('button', 'tjh-gbtn tjh-gghost', 'Skip for 1 hour'); gs.type = 'button';
        gs.addEventListener('click', function () { try { sessionStorage.setItem('tjh:skip', String(Date.now() + 3600000)); } catch (e) {} c.classList.remove('tjh-gated'); if (g.parentNode) g.parentNode.removeChild(g); addLock(); });
        g.appendChild(gb); g.appendChild(gs); c.insertBefore(g, c.firstChild); return;
      }
    }
    var pr = progress(); pr.v = pr.v || {}; pr.v[w.module + ':' + w.slide] = 1; pr.last = { m: w.module, i: w.slide, t: titleEl.textContent.trim() }; saveProgress(pr);
    enhanceCheck(c);
    var key = w.module + ':' + w.slide, st = load(), cur = st[key] && st[key].s;
    var box = el('div', 'tjh-lock'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Lock it in');
    var t = el('p'); t.appendChild(el('strong', '', 'Lock it in. ')); t.appendChild(document.createTextNode('Before you move on, close your eyes and say the main idea out loud in your own words, then give one example from your own life or work. How did it go?'));
    box.appendChild(t);
    var row = el('div', 'tjh-row'), said = el('div', 'tjh-said'); said.setAttribute('aria-live', 'polite');
    var MSG = { got: 'Locked in. Tomorrow, try to recall it without looking: that is what makes it stay.', part: 'Good honesty. It is on your My review list. Re-read the Practice layer, then ask the AI Tutor to quiz you.', not: 'That is fine. It is on your My review list. Read the lesson again slowly, do the activity, then ask the AI Tutor for a simpler explanation.' };
    var btns = {};
    [['got', 'I can explain it'], ['part', 'Partly'], ['not', 'Not yet']].forEach(function (o) {
      var b = el('button', '', o[1]); b.type = 'button'; b.setAttribute('aria-pressed', String(cur === o[0])); btns[o[0]] = b;
      b.addEventListener('click', function () {
        var s2 = load(); s2[key] = { s: o[0], t: titleEl.textContent.trim(), m: w.module, i: w.slide, d: Date.now() }; save(s2);
        Object.keys(btns).forEach(function (k) { btns[k].setAttribute('aria-pressed', String(k === o[0])); }); said.textContent = MSG[o[0]]; renderRev();
      });
      row.appendChild(b);
    });
    if (cur) said.textContent = MSG[cur];
    box.appendChild(row); box.appendChild(said); c.appendChild(box);
  }

  function boot() {
    if (document.querySelector('.tjh-launcher')) return;
    document.body.classList.add('tjh');
    document.body.appendChild(launcher); document.body.appendChild(panel); mountInline(); mountFocus();
    renderRev();
    if (!course) return;
    var sc = document.getElementById('slide-container') || document.getElementById('slideContainer');
    if (sc) { try { new MutationObserver(function () { addLock(); paintCtx(); }).observe(sc, { childList: true }); } catch (e) {} }
    addLock();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
