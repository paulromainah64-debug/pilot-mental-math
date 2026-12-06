/* Pilot Mental Math — app logic */
(function () {
  'use strict';
  const { TOPICS, generate, check, widen, fmt, hdg } = window.PMM;
  const $ = (id) => document.getElementById(id);
  const KEY = 'pmm.v1.';

  // ---------- storage ----------
  function load(k, d) { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }

  const DEFAULT_AC = { id: 'default', name: 'Generic trainer (edit me)', cruise: 110, climb: 75, approach: 70, approaches: [70], fuelFlow: 30, fuelUnit: 'L', usable: 150, reserveMin: 30 };
  // Built-in aircraft, added on every device unless the user deleted them.
  const PRESETS = [
    { id: 'pmentor', name: 'P-Mentor', cruise: 100, climb: 70, approach: 80, approaches: [80, 65, 60], fuelFlow: 17, fuelUnit: 'L', usable: 0, reserveMin: 30 },
  ];
  let profiles = load('profiles', null) || [DEFAULT_AC];
  const removedPresets = load('removedPresets', []);
  PRESETS.forEach((pr) => { if (!profiles.some((p) => p.id === pr.id) && !removedPresets.includes(pr.id)) profiles.push(pr); });
  const firstPresetRun = !load('presetSelected', false);
  if (firstPresetRun) save('presetSelected', true);
  let settings = Object.assign({
    mode: 'practice', len: 20, qt: 20, sprint: 120, diff: 1, margin: 'relaxed', tables: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    topics: TOPICS.map((t) => t.id), ac: 'default', theme: 'dark',
  }, load('settings', {}));
  if (firstPresetRun && profiles.some((p) => p.id === 'pmentor')) { settings.ac = 'pmentor'; save('settings', settings); }
  let stats = load('stats', {});      // topicId -> {n, ok, ms}
  let best = load('best', {});        // sprint duration -> best score

  // ---------- theme ----------
  const THEMES = ['dark', 'day', 'night'];
  function applyTheme() {
    document.documentElement.dataset.theme = settings.theme;
    const m = document.querySelector('meta[name=theme-color]');
    if (m) m.content = settings.theme === 'day' ? '#f3f6f9' : settings.theme === 'night' ? '#000000' : '#0f1720';
    $('themeBtn').textContent = settings.theme === 'dark' ? '◐ Dark' : settings.theme === 'day' ? '☀ Day' : '● Night';
  }
  $('themeBtn').onclick = () => { settings.theme = THEMES[(THEMES.indexOf(settings.theme) + 1) % 3]; save('settings', settings); applyTheme(); };

  // ---------- navigation ----------
  const SCREENS = ['home', 'quiz', 'results', 'aircraft', 'stats', 'cheat'];
  function show(id) {
    SCREENS.forEach((s) => $(s).classList.toggle('hide', s !== id));
    window.scrollTo(0, 0);
    if (id === 'home') renderHome();
    if (id === 'aircraft') renderAircraft();
    if (id === 'stats') renderStats();
    if (id === 'cheat') renderCheat();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]');
    if (b) { if (!$('quiz').classList.contains('hide')) stopTimer(); show(b.dataset.go); }
  });

  // ---------- home ----------
  function seg(id, key, num) {
    const el = $(id);
    el.querySelectorAll('button').forEach((b) => {
      b.classList.toggle('on', String(settings[key]) === b.dataset.v);
      b.onclick = () => { settings[key] = num ? +b.dataset.v : b.dataset.v; save('settings', settings); renderHome(); };
    });
  }
  const MODE_HELP = {
    practice: 'No clock. Check each answer and read the method.',
    timed: 'A countdown on every question. Time out = miss.',
    sprint: 'As many correct answers as possible before the clock runs out.',
  };
  function accOf(id) { const s = stats[id]; return s && s.n ? Math.round((100 * s.ok) / s.n) : null; }
  function renderHome() {
    seg('modeSeg', 'mode'); seg('lenSeg', 'len', true); seg('qtSeg', 'qt', true); seg('spSeg', 'sprint', true); seg('diffSeg', 'diff', true); seg('marginSeg', 'margin');
    $('modeHelp').textContent = MODE_HELP[settings.mode];
    $('optLen').classList.toggle('hide', settings.mode === 'sprint');
    $('optQT').classList.toggle('hide', settings.mode !== 'timed');
    $('optSprint').classList.toggle('hide', settings.mode !== 'sprint');
    const sel = $('acSel');
    sel.innerHTML = profiles.map((p) => '<option value="' + p.id + '">' + esc(p.name) + ' — ' + p.cruise + ' kt, ' + p.fuelFlow + ' ' + p.fuelUnit + '/h</option>').join('') + '<option value="random">Random values (no aircraft)</option>';
    if (settings.ac !== 'random' && !profiles.find((p) => p.id === settings.ac)) settings.ac = profiles[0].id;
    sel.value = settings.ac;
    sel.onchange = () => { settings.ac = sel.value; save('settings', settings); };
    ['Basic', 'Aviation', 'Planning'].forEach((g) => {
      $('chips' + g).innerHTML = TOPICS.filter((t) => t.group === g).map((t) => {
        const a = accOf(t.id);
        return '<button class="chip' + (settings.topics.includes(t.id) ? ' on' : '') + '" data-t="' + t.id + '">' + t.name + (a !== null ? '<span class="acc">' + a + '%</span>' : '') + '</button>';
      }).join('');
    });
    document.querySelectorAll('.chip').forEach((c) => {
      c.onclick = () => {
        const id = c.dataset.t, i = settings.topics.indexOf(id);
        if (i >= 0) settings.topics.splice(i, 1); else settings.topics.push(id);
        save('settings', settings); renderHome();
      };
    });
    $('topicCount').textContent = '(' + settings.topics.length + ' selected)';
    renderTables();
    $('startBtn').disabled = settings.topics.length === 0;
    $('startBtn').style.opacity = settings.topics.length ? 1 : 0.5;
  }
  function setTopics(list) { settings.topics = list; save('settings', settings); $('weakMsg').textContent = ''; renderHome(); }
  $('selAll').onclick = () => setTopics(TOPICS.map((t) => t.id));
  $('selNone').onclick = () => setTopics([]);
  document.querySelectorAll('[data-grp]').forEach((b) => { b.onclick = () => setTopics(TOPICS.filter((t) => t.group === b.dataset.grp).map((t) => t.id)); });
  $('selWeak').onclick = () => {
    const ranked = TOPICS.filter((t) => stats[t.id] && stats[t.id].n >= 3)
      .sort((a, b) => (stats[a.id].ok / stats[a.id].n) - (stats[b.id].ok / stats[b.id].n) || (stats[b.id].ms / stats[b.id].n) - (stats[a.id].ms / stats[a.id].n));
    if (!ranked.length) { $('weakMsg').textContent = 'Answer a few questions in each topic first (3+), then this picks your 3 weakest.'; return; }
    setTopics(ranked.slice(0, 3).map((t) => t.id));
    $('weakMsg').textContent = 'Selected your weakest: ' + ranked.slice(0, 3).map((t) => t.name).join(', ');
  };

  // ---------- quiz ----------
  let S = null; // session
  let raf = null;

  function ctx() {
    const P = settings.ac === 'random' ? null : profiles.find((p) => p.id === settings.ac) || null;
    return { diff: settings.diff, P, tables: settings.tables };
  }

  // topics: optional list for this session only (home selection is kept)
  function startSession(topics) {
    const list = (topics && topics.length ? topics : settings.topics).slice();
    if (!list.length) return;
    S = {
      mode: settings.mode, total: settings.mode === 'sprint' ? 0 : settings.len, qt: settings.qt,
      sprint: settings.sprint, topics: list, i: 0, score: 0, streak: 0, bestStreak: 0,
      log: [], recent: [], lastTopic: null, start: performance.now(), over: false,
    };
    S.sprintEnd = S.start + S.sprint * 1000;
    show('quiz');
    $('tbar').classList.toggle('hide', S.mode === 'practice');
    nextQ();
    if (S.mode === 'sprint') runTimer();
  }
  $('startBtn').onclick = () => startSession();

  function newQuestion() {
    let o, tries = 0;
    do {
      let t = S.topics[Math.floor(Math.random() * S.topics.length)];
      if (S.topics.length > 1 && t === S.lastTopic && Math.random() < 0.5) t = S.topics[Math.floor(Math.random() * S.topics.length)];
      o = generate(t, ctx());
      if (TOPICS.find((x) => x.id === o.topic).group !== 'Basic') widen(o, settings.margin);
      tries++;
    } while (S.recent.includes(o.q) && tries < 12);
    S.recent.push(o.q); if (S.recent.length > 40) S.recent.shift();
    S.lastTopic = o.topic;
    return o;
  }

  function nextQ() {
    if (S.over) return;
    if (S.total && S.i >= S.total) return finish();
    if (S.mode === 'sprint' && performance.now() >= S.sprintEnd) return finish();
    S.cur = newQuestion(); S.i++;
    S.input = ''; S.answered = false; S.hint = false; S.qStart = performance.now();
    $('qTopic').textContent = S.cur.topicName;
    $('qText').innerHTML = S.cur.q;
    $('ansU').textContent = S.cur.unit || '';
    $('ansBox').className = 'ansbox';
    $('fb').className = 'fb hide';
    $('tipBox').className = 'tip hide';
    $('okKey').textContent = 'OK';
    $('hintBtn').disabled = false; $('skipBtn').disabled = false;
    renderInput(); renderBar();
    $('qText').classList.remove('flash'); void $('qText').offsetWidth; $('qText').classList.add('flash');
    if (S.mode === 'timed') { S.qEnd = performance.now() + S.qt * 1000; runTimer(); }
  }

  function renderInput() { $('ansV').textContent = S.input; }
  function renderBar() {
    $('qProg').textContent = S.mode === 'sprint' ? '' : 'Q ' + S.i + (S.total ? ' / ' + S.total : '');
    $('qScore').textContent = S.score; $('qStreak').textContent = S.streak;
  }

  function runTimer() {
    cancelAnimationFrame(raf);
    const tick = () => {
      if (!S || S.over) return;
      const now = performance.now();
      let frac, left;
      if (S.mode === 'sprint') { left = S.sprintEnd - now; frac = left / (S.sprint * 1000); $('qProg').textContent = '⏱ ' + Math.max(0, Math.ceil(left / 1000)) + ' s'; }
      else if (S.mode === 'timed' && !S.answered) { left = S.qEnd - now; frac = left / (S.qt * 1000); }
      else { return; }
      $('tfill').style.transform = 'scaleX(' + Math.max(0, frac) + ')';
      $('tbar').classList.toggle('low', frac < 0.25);
      if (left <= 0) {
        if (S.mode === 'sprint') return finish(); // unanswered last question is not counted
        submit(true); return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  function stopTimer() { cancelAnimationFrame(raf); if (S) S.over = true; }

  function press(k) {
    if (!S || S.over) return;
    if (S.answered) { if (k === 'ok') advance(); return; }
    if (k === 'ok') return submit(false);
    if (k === 'del') S.input = S.input.slice(0, -1);
    else if (k === 'clr') S.input = '';
    else if (k === '-') S.input = S.input.startsWith('-') ? S.input.slice(1) : '-' + S.input;
    else if (k === '.') { if (!S.input.includes('.')) S.input += S.input === '' || S.input === '-' ? '0.' : '.'; }
    else if (S.input.replace(/[-.]/g, '').length < 9) S.input += k;
    renderInput();
  }
  $('keys').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) press(b.dataset.k); });
  document.addEventListener('keydown', (e) => {
    if ($('quiz').classList.contains('hide')) return;
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === '.' || e.key === ',') press('.');
    else if (e.key === '-') press('-');
    else if (e.key === 'Backspace') press('del');
    else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
    else if (e.key === 'Escape') finish();
    else return;
  });

  function record(ok, given, timeout) {
    const ms = performance.now() - S.qStart;
    S.log.push({ o: S.cur, ok, given, ms, timeout, hint: S.hint });
    const st = stats[S.cur.topic] || { n: 0, ok: 0, ms: 0 };
    st.n++; if (ok) st.ok++; st.ms += Math.min(ms, 120000);
    stats[S.cur.topic] = st; save('stats', stats);
    if (ok) { S.score++; S.streak = S.hint ? 0 : S.streak + 1; S.bestStreak = Math.max(S.bestStreak, S.streak); } else S.streak = 0;
  }

  function ansText(o) {
    if (o.fmt === 'hhmm') { const v = Math.round(o.ans); return String(Math.floor(v / 100)).padStart(2, '0') + ':' + String(v % 100).padStart(2, '0'); }
    if (o.angle) return hdg(o.ans) + '°';
    const dp = (x) => (Math.abs(x) < 10 ? 2 : Math.abs(x) < 100 ? 1 : 0);
    const u = o.unit ? ' ' + o.unit : '';
    if (o.rule !== undefined && Math.abs(o.rule - o.ans) > Math.max(0.05, Math.abs(o.ans) * 0.005)) {
      return '≈ ' + fmt(o.rule, dp(o.rule)) + u + ' <span class="muted small">(exact ' + fmt(o.ans, dp(o.ans)) + ')</span>';
    }
    return fmt(o.ans, dp(o.ans)) + u;
  }
  function rangeText(o) {
    if (o.angle) return hdg(o.ans - (o.hi - o.ans)) + '° – ' + hdg(o.ans + (o.hi - o.ans)) + '°';
    if (o.hi - o.lo < 1e-6) return null;
    const dp = Math.abs(o.ans) < 10 ? 2 : Math.abs(o.ans) < 100 ? 1 : 0;
    return fmt(o.lo, dp) + ' – ' + fmt(o.hi, dp) + (o.unit ? ' ' + o.unit : '');
  }

  function submit(timeout) {
    if (S.answered) return;
    if (!timeout && (S.input === '' || S.input === '-')) { $('ansBox').classList.add('bad'); setTimeout(() => $('ansBox').classList.remove('bad'), 250); return; }
    S.answered = true; cancelAnimationFrame(raf);
    const ok = !timeout && check(S.cur, S.input);
    record(ok, S.input, timeout);
    renderBar();
    $('ansBox').className = 'ansbox ' + (ok ? 'ok' : 'bad');
    const o = S.cur, rg = rangeText(o);
    let h = '<div class="h">' + (ok ? '✓ Correct' : timeout ? '⏱ Time’s up' : '✗ Not quite') + '</div>';
    h += '<div>Answer: <b>' + ansText(o) + '</b>' + (rg ? ' <span class="muted small">(accepted ' + rg + ')</span>' : '') + '</div>';
    h += '<ul>' + o.steps.map((s) => '<li>' + s + '</li>').join('') + '</ul>';
    $('fb').innerHTML = h; $('fb').className = 'fb ' + (ok ? 'ok' : 'bad');
    $('hintBtn').disabled = true; $('skipBtn').disabled = true;
    $('okKey').textContent = 'Next ›';
    if (S.mode === 'sprint') {
      if (S.mode === 'sprint') runTimer();
      setTimeout(() => { if (S && !S.over && S.answered) advance(); }, ok ? 350 : 1400);
    } else if (S.mode === 'timed' && ok) {
      setTimeout(() => { if (S && !S.over && S.answered && S.log.length === S.i) advance(); }, 700);
    }
  }
  function advance() { if (!S || S.over) return; if (S.mode === 'sprint' && performance.now() >= S.sprintEnd) return finish(); nextQ(); }

  $('hintBtn').onclick = () => {
    if (!S || S.answered) return;
    S.hint = true;
    const t = TOPICS.find((x) => x.id === S.cur.topic);
    $('tipBox').innerHTML = '💡 ' + t.tip; $('tipBox').className = 'tip';
  };
  $('skipBtn').onclick = () => { if (!S || S.answered) return; S.input = ''; S.answered = true; cancelAnimationFrame(raf); record(false, '', false); S.answered = false; showSkip(); };
  function showSkip() {
    S.answered = true; renderBar();
    const o = S.cur;
    $('fb').innerHTML = '<div class="h">Skipped</div><div>Answer: <b>' + ansText(o) + '</b></div><ul>' + o.steps.map((s) => '<li>' + s + '</li>').join('') + '</ul>';
    $('fb').className = 'fb bad'; $('okKey').textContent = 'Next ›';
    $('hintBtn').disabled = true; $('skipBtn').disabled = true;
    if (S.mode === 'sprint') { runTimer(); setTimeout(() => { if (S && !S.over && S.answered) advance(); }, 1200); }
  }
  $('quitBtn').onclick = () => finish();

  // ---------- results ----------
  function finish() {
    if (!S) return show('home');
    cancelAnimationFrame(raf);
    // drop an unanswered current question from the log (quit mid-question)
    S.over = true;
    const L = S.log, n = L.length, ok = L.filter((x) => x.ok).length;
    $('rScore').textContent = ok + '/' + n;
    $('rAcc').textContent = n ? Math.round((100 * ok) / n) + '%' : '—';
    $('rTime').textContent = n ? (L.reduce((a, x) => a + x.ms, 0) / n / 1000).toFixed(1) + ' s' : '—';
    let bestTxt = 'Best streak: ' + S.bestStreak;
    if (S.mode === 'sprint') {
      const k = String(S.sprint), prev = best[k] || 0;
      if (ok > prev) { best[k] = ok; save('best', best); bestTxt += ' · 🏆 New sprint record for ' + S.sprint / 60 + ' min!'; }
      else bestTxt += ' · Sprint record (' + S.sprint / 60 + ' min): ' + prev;
    }
    $('rBest').textContent = bestTxt;
    const by = {};
    L.forEach((x) => { const b = by[x.o.topic] || (by[x.o.topic] = { name: x.o.topicName, n: 0, ok: 0, ms: 0 }); b.n++; if (x.ok) b.ok++; b.ms += x.ms; });
    $('rTable').innerHTML = '<tr><th>Topic</th><th class="n">Score</th><th class="n">Avg</th></tr>' + Object.values(by).sort((a, b) => a.ok / a.n - b.ok / b.n).map((b) =>
      '<tr><td>' + b.name + '<div class="bar"><i style="width:' + (100 * b.ok) / b.n + '%"></i></div></td><td class="n">' + b.ok + '/' + b.n + '</td><td class="n">' + (b.ms / b.n / 1000).toFixed(1) + ' s</td></tr>').join('');
    const miss = L.filter((x) => !x.ok);
    $('rMissCard').classList.toggle('hide', !miss.length);
    $('rMiss').innerHTML = miss.map((x) => '<div class="miss"><div class="q">' + x.o.q.replace(/<br>/g, ' ') + '</div><div class="small">You: <b>' + (x.timeout ? 'time out' : x.given === '' ? 'skipped' : esc(x.given)) + '</b> · Answer: <b>' + ansText(x.o) + '</b></div><div class="small muted">' + x.o.steps.join(' · ') + '</div></div>').join('');
    S.missTopics = [...new Set(miss.map((x) => x.o.topic))];
    $('missTopicsBtn').classList.toggle('hide', !S.missTopics.length);
    show('results');
  }
  $('againBtn').onclick = () => startSession(S && S.topics);
  $('missTopicsBtn').onclick = () => { if (S && S.missTopics.length) startSession(S.missTopics); };

  // ---------- times tables ----------
  const ALL_TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  let viewTables = false;
  function renderTables() {
    $('tabChips').innerHTML = ALL_TABLES.map((n) => '<button class="chip' + (settings.tables.includes(n) ? ' on' : '') + '" data-tab="' + n + '">× ' + n + '</button>').join('');
    $('tabChips').querySelectorAll('[data-tab]').forEach((b) => {
      b.onclick = () => {
        const n = +b.dataset.tab, i = settings.tables.indexOf(n);
        if (i >= 0) settings.tables.splice(i, 1); else settings.tables.push(n);
        settings.tables.sort((x, y) => x - y); save('settings', settings); renderTables();
      };
    });
    const ok = settings.tables.length > 0;
    $('tabStart').disabled = !ok; $('tabStart').style.opacity = ok ? 1 : 0.5;
    $('tabView').textContent = viewTables ? 'Hide tables' : 'Show tables';
    $('tabGrid').classList.toggle('hide', !viewTables);
    if (viewTables) {
      const maxB = [10, 12, 15][settings.diff];
      $('tabGrid').innerHTML = settings.tables.map((n) => '<div class="tcol"><div class="th">× ' + n + '</div>' +
        Array.from({ length: maxB }, (_, k) => '<div>' + n + ' × ' + (k + 1) + ' = <b>' + n * (k + 1) + '</b></div>').join('') + '</div>').join('') ||
        '<span class="muted small">Select at least one table.</span>';
    }
  }
  const setTables = (l) => { settings.tables = l; save('settings', settings); renderTables(); };
  $('tab2_10').onclick = () => setTables([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  $('tab2_12').onclick = () => setTables([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  $('tabHard').onclick = () => setTables([6, 7, 8, 9, 12]);
  $('tabAll').onclick = () => setTables(ALL_TABLES.slice());
  $('tabView').onclick = () => { viewTables = !viewTables; renderTables(); };
  $('tabStart').onclick = () => startSession(['tables']);

  // ---------- aircraft ----------
  let editing = null;
  function renderAircraft() {
    $('acList').innerHTML = profiles.map((p) =>
      '<div class="card row" style="justify-content:space-between"><div><b>' + esc(p.name) + '</b><div class="small muted">Cruise ' + p.cruise + ' kt' + (p.climb ? ' · climb ' + p.climb + ' kt' : '') + ' · approach ' + (p.approaches && p.approaches.length ? p.approaches.join(' / ') : p.approach) + ' kt · ' + p.fuelFlow + ' ' + p.fuelUnit + '/h' + (p.usable ? ' · usable ' + p.usable + ' ' + p.fuelUnit : '') + ' · final reserve ' + p.reserveMin + ' min</div></div>' +
      '<div class="row" style="gap:6px"><button class="btn small" data-edit="' + p.id + '">Edit</button>' + (profiles.length > 1 ? '<button class="btn small danger" data-del="' + p.id + '">Delete</button>' : '') + '</div></div>').join('');
    $('acList').querySelectorAll('[data-edit]').forEach((b) => { b.onclick = () => fillForm(profiles.find((p) => p.id === b.dataset.edit)); });
    $('acList').querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = 'Tap to confirm'; return; }
        profiles = profiles.filter((p) => p.id !== b.dataset.del); save('profiles', profiles);
        if (PRESETS.some((x) => x.id === b.dataset.del)) { removedPresets.push(b.dataset.del); save('removedPresets', removedPresets); }
        if (settings.ac === b.dataset.del) { settings.ac = profiles[0].id; save('settings', settings); }
        renderAircraft();
      };
    });
    if (!editing) fillForm(null);
  }
  function fillForm(p) {
    editing = p ? p.id : null;
    $('acFormTitle').textContent = p ? 'Edit ' + p.name : 'New aircraft';
    const v = p || { name: '', cruise: '', climb: '', approach: '', fuelFlow: '', fuelUnit: 'L', usable: '', reserveMin: 30 };
    $('f_name').value = v.name; $('f_cruise').value = v.cruise; $('f_climb').value = v.climb || '';
    $('f_approach').value = v.approaches && v.approaches.length ? v.approaches.join(', ') : v.approach;
    $('f_flow').value = v.fuelFlow; $('f_unit').value = v.fuelUnit; $('f_usable').value = v.usable || ''; $('f_res').value = v.reserveMin;
    $('acMsg').textContent = '';
    if (p) $('acForm').scrollIntoView({ behavior: 'smooth' });
  }
  $('acNew').onclick = () => fillForm(null);
  $('acSave').onclick = () => {
    const num = (id) => parseFloat(String($(id).value).replace(',', '.'));
    const approaches = String($('f_approach').value).split(/[,;/\s]+/).map((x) => Math.round(parseFloat(x))).filter((x) => x > 0);
    const climb = Math.round(num('f_climb')), usable = Math.round(num('f_usable'));
    const p = { name: $('f_name').value.trim(), cruise: Math.round(num('f_cruise')), climb: climb > 0 ? climb : 0, approach: approaches[0], approaches, fuelFlow: num('f_flow'), fuelUnit: $('f_unit').value, usable: usable > 0 ? usable : 0, reserveMin: Math.round(num('f_res')) };
    const bad = [];
    if (!p.name) bad.push('name');
    if (!(p.cruise >= 40 && p.cruise <= 600)) bad.push('cruise TAS (40–600 kt)');
    if (p.climb && !(p.climb >= 30 && p.climb <= 400)) bad.push('climb speed (30–400 kt)');
    if (!approaches.length || approaches.some((x) => x < 30 || x > 250)) bad.push('approach speed(s) (30–250 kt)');
    if (!(p.fuelFlow > 0)) bad.push('fuel flow');
    if (p.usable && !(p.usable > p.fuelFlow * 0.5)) bad.push('usable fuel');
    if (!(p.reserveMin >= 0 && p.reserveMin <= 120)) bad.push('final reserve (0–120 min)');
    if (bad.length) { $('acMsg').textContent = 'Please check: ' + bad.join(', '); return; }
    if (editing) { p.id = editing; profiles = profiles.map((x) => (x.id === editing ? p : x)); }
    else { p.id = 'ac' + Date.now(); profiles.push(p); settings.ac = p.id; save('settings', settings); }
    save('profiles', profiles); editing = null;
    renderAircraft(); $('acMsg').textContent = 'Saved ✓';
  };

  // ---------- stats & cheat ----------
  function renderStats() {
    const rows = TOPICS.map((t) => {
      const s = stats[t.id];
      if (!s || !s.n) return '<tr><td>' + t.name + '</td><td class="n muted">—</td><td class="n muted">—</td><td class="n muted">0</td></tr>';
      const a = Math.round((100 * s.ok) / s.n);
      return '<tr><td>' + t.name + '<div class="bar"><i style="width:' + a + '%"></i></div></td><td class="n">' + a + '%</td><td class="n">' + (s.ms / s.n / 1000).toFixed(1) + ' s</td><td class="n">' + s.n + '</td></tr>';
    });
    $('sTable').innerHTML = '<tr><th>Topic</th><th class="n">Acc.</th><th class="n">Avg</th><th class="n">Qs</th></tr>' + rows.join('');
    const b = Object.keys(best).sort((a, c) => a - c).map((k) => k / 60 + ' min: <b>' + best[k] + '</b>').join(' · ');
    $('sBest').innerHTML = '<div class="lbl" style="margin-top:0">Sprint records</div>' + (b || '<span class="muted">No sprint yet</span>');
    const r = $('resetStats'); r.textContent = 'Reset all stats'; r.dataset.confirm = '';
  }
  $('resetStats').onclick = (e) => {
    const b = e.currentTarget;
    if (b.dataset.confirm !== '1') { b.dataset.confirm = '1'; b.textContent = 'Tap again to erase all stats'; return; }
    stats = {}; best = {}; save('stats', stats); save('best', best); renderStats();
  };
  function renderCheat() {
    $('cheatList').innerHTML = TOPICS.map((t) => '<dt>' + t.name + '</dt><dd>' + t.tip + '</dd>').join('');
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  // ---------- init ----------
  settings.topics = settings.topics.filter((id) => TOPICS.some((t) => t.id === id));
  // New topics added in an update are switched on automatically (once).
  const known = load('knownTopics', null);
  if (known) TOPICS.forEach((t) => { if (!known.includes(t.id) && !settings.topics.includes(t.id)) settings.topics.push(t.id); });
  save('knownTopics', TOPICS.map((t) => t.id));
  if (!Array.isArray(settings.tables)) settings.tables = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  applyTheme();
  show('home');
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
