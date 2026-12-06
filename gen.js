/* Pilot Mental Math — question generators.
 * Each generator returns:
 *   { q: question (HTML), ans: exact/reference answer, lo, hi: accepted range,
 *     unit, steps: [method lines], angle?: true (compare headings modulo 360),
 *     fmt?: 'hhmm' }
 */
(function (g) {
  'use strict';

  // ---------- helpers ----------
  const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const round = (x, s = 1) => Math.round(x / s) * s;
  function fmt(x, dp = 2) {
    if (x === null || x === undefined || !isFinite(x)) return '—';
    const p = Math.pow(10, dp);
    const v = Math.round(x * p) / p;
    return v.toLocaleString('en-US', { maximumFractionDigits: dp, useGrouping: false });
  }
  const hdg = (h) => { h = ((Math.round(h) % 360) + 360) % 360; if (h === 0) h = 360; return String(h).padStart(3, '0'); };
  const hm = (min) => { const h = Math.floor(min / 60), m = Math.round(min - h * 60); return h + ' h ' + String(m).padStart(2, '0'); };
  const clock = (min) => { min = ((min % 1440) + 1440) % 1440; return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); };

  // exact answer only
  const exact = (ans, tol = 0) => ({ ans, lo: ans - tol - 1e-9, hi: ans + tol + 1e-9 });
  // accept between rule-of-thumb and exact value, padded
  function band(exactV, ruleV, rel = 0.03, abs = 0) {
    const a = Math.min(exactV, ruleV), b = Math.max(exactV, ruleV);
    const pad = (v) => Math.max(Math.abs(v) * rel, abs);
    return { ans: exactV, rule: ruleV, lo: a - pad(a) - 1e-9, hi: b + pad(b) + 1e-9 };
  }
  const B = (s) => '<b>' + s + '</b>';

  // ---------- context ----------
  // ctx = { diff: 0|1|2, P: aircraft profile or null }
  const SPEEDS = [80, 90, 100, 110, 120, 140, 150, 180];
  const cruise = (c) => (c.P ? c.P.cruise : pick(SPEEDS));
  const apprList = (c) => (c.P ? (c.P.approaches && c.P.approaches.length ? c.P.approaches : [c.P.approach]) : [65, 70, 75, 80, 90, 100, 120, 140]);
  const appr = (c) => pick(apprList(c));
  const climbS = (c) => (c.P && c.P.climb ? c.P.climb : pick([65, 70, 75, 80, 90, 100]));
  // any speed of the aircraft (cruise most often)
  const anyS = (c) => (c.P ? pick([c.P.cruise, c.P.cruise, climbS(c), appr(c)]) : pick(SPEEDS));
  const acTag = (c) => (c.P ? '<span class="ac">' + escapeHtml(c.P.name) + '</span> ' : '');
  function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
  function fuel(c) {
    if (c.P) return { F: c.P.fuelFlow, U: c.P.fuelUnit, usable: c.P.usable || c.P.fuelFlow * 5, res: c.P.reserveMin || 30 };
    const U = pick(['L', 'L', 'USG', 'kg']);
    const F = U === 'L' ? pick([20, 24, 25, 30, 35, 36, 40, 45, 60]) : U === 'USG' ? pick([6, 8, 9, 10, 12, 14, 15]) : pick([20, 25, 30, 40, 50, 60]);
    return { F, U, usable: F * pick([4, 5, 6]), res: pick([30, 45]) };
  }

  // =====================================================================
  //                             BASIC MATHS
  // =====================================================================
  function gAdd(c) {
    let a, b;
    if (c.diff === 0) { a = ri(12, 89); b = ri(12, 89); }
    else if (c.diff === 1) { a = ri(120, 899); b = ri(120, 899); }
    else { a = ri(1200, 8999); b = ri(120, 999); }
    const r = a + b, steps = [];
    if (b % 10 >= 7) {
      const br = Math.ceil(b / 10) * 10;
      steps.push('Compensation: ' + b + ' = ' + br + ' − ' + (br - b));
      steps.push(a + ' + ' + br + ' = ' + (a + br) + ', then − ' + (br - b) + ' = ' + B(r));
    } else {
      const big = b - (b % 10);
      steps.push('Left to right: ' + a + ' + ' + big + ' = ' + (a + big));
      steps.push('then + ' + (b % 10) + ' = ' + B(r));
    }
    return Object.assign({ q: a + ' + ' + b + ' = ?', unit: '', steps }, exact(r));
  }

  function gSub(c) {
    const steps = [];
    if (Math.random() < 0.35) {
      const base = c.diff === 0 ? 100 : 1000;
      let x; do { x = ri(base / 10 + 1, base - 11); } while (x % 10 === 0);
      steps.push('Complement: every digit goes to 9, the last one to 10');
      steps.push(base + ' − ' + x + ' = ' + B(base - x));
      return Object.assign({ q: base + ' − ' + x + ' = ?', unit: '', steps }, exact(base - x));
    }
    let a, b;
    if (c.diff === 0) { a = ri(40, 99); b = ri(11, a - 5); }
    else if (c.diff === 1) { a = ri(300, 999); b = ri(101, a - 20); }
    else { a = ri(2000, 9999); b = ri(300, 1999); }
    const r = a - b;
    if (b % 10 >= 6) {
      const br = Math.ceil(b / 10) * 10;
      steps.push('Compensation: subtract ' + br + ', then add back ' + (br - b));
      steps.push(a + ' − ' + br + ' = ' + (a - br) + ', + ' + (br - b) + ' = ' + B(r));
    } else {
      const big = b - (b % 10);
      steps.push(a + ' − ' + big + ' = ' + (a - big) + ', then − ' + (b % 10) + ' = ' + B(r));
    }
    return Object.assign({ q: a + ' − ' + b + ' = ?', unit: '', steps }, exact(r));
  }

  function gMul(c) {
    const pool = [['x11', 'x5', 'x9', 'gen1', 'gen1'], ['x11', 'x5', 'x9', 'x25', 'sq5', 'gen1', 'dsq'], ['x11', 'x25', 'sq5', 'near100', 'dsq', 'gen2', 'x99', 'gen2']][c.diff];
    const t = pick(pool), steps = [];
    let q, r;
    switch (t) {
      case 'x11': {
        const n = ri(12, 98), a = Math.floor(n / 10), b = n % 10; r = n * 11; q = n + ' × 11';
        steps.push('Spread the digits and put their sum in the middle: ' + a + ' _(' + a + '+' + b + ')_ ' + b);
        if (a + b >= 10) steps.push('Middle = ' + (a + b) + ' → carry 1 onto the first digit');
        steps.push('= ' + B(r)); break;
      }
      case 'x5': { const n = ri(14, 198); r = n * 5; q = n + ' × 5'; steps.push('× 10 then ÷ 2: ' + n * 10 + ' ÷ 2 = ' + B(r)); break; }
      case 'x9': { const n = ri(12, 99); r = n * 9; q = n + ' × 9'; steps.push('× 10 minus the number: ' + n * 10 + ' − ' + n + ' = ' + B(r)); break; }
      case 'x99': { const n = ri(12, 99); r = n * 99; q = n + ' × 99'; steps.push('× 100 minus the number: ' + n * 100 + ' − ' + n + ' = ' + B(r)); break; }
      case 'x25': { const n = c.diff === 1 ? 4 * ri(3, 30) : ri(12, 99); r = n * 25; q = n + ' × 25'; steps.push('× 100 then ÷ 4: ' + n * 100 + ' ÷ 4 = ' + B(r)); break; }
      case 'sq5': {
        const a = c.diff === 1 ? ri(1, 9) : ri(2, 14), n = 10 * a + 5; r = n * n; q = n + '²';
        steps.push('Tens × (tens + 1): ' + a + ' × ' + (a + 1) + ' = ' + a * (a + 1));
        steps.push('then write 25 → ' + B(r)); break;
      }
      case 'near100': {
        const a = ri(1, 9), b = ri(1, 9), below = Math.random() < 0.6;
        const x = below ? 100 - a : 100 + a, y = below ? 100 - b : 100 + b; r = x * y; q = x + ' × ' + y;
        const left = below ? x - b : x + b, right = String(a * b).padStart(2, '0');
        steps.push((below ? 'Distance below 100: ' : 'Distance above 100: ') + a + ' and ' + b);
        steps.push(x + (below ? ' − ' : ' + ') + b + ' = ' + left + ', and ' + a + ' × ' + b + ' = ' + right);
        steps.push('→ ' + B(r)); break;
      }
      case 'dsq': {
        const m = 10 * ri(2, 9), d = ri(1, 4); r = (m - d) * (m + d); q = (m - d) + ' × ' + (m + d);
        steps.push('(a − b)(a + b) = a² − b²: ' + m + '² − ' + d + '² = ' + m * m + ' − ' + d * d + ' = ' + B(r)); break;
      }
      case 'gen1': {
        const n = ri(13, 99), k = ri(3, 9), tns = n - (n % 10); r = n * k; q = n + ' × ' + k;
        steps.push('Split: ' + tns + ' × ' + k + ' + ' + (n % 10) + ' × ' + k + ' = ' + tns * k + ' + ' + (n % 10) * k + ' = ' + B(r)); break;
      }
      default: {
        const n = ri(12, 49), k = ri(12, 29), kt = k - (k % 10); r = n * k; q = n + ' × ' + k;
        steps.push('Split: ' + n + ' × ' + kt + ' + ' + n + ' × ' + (k % 10) + ' = ' + n * kt + ' + ' + n * (k % 10) + ' = ' + B(r));
      }
    }
    return Object.assign({ q: q + ' = ?', unit: '', steps }, exact(r));
  }

  function chunkSteps(n, d) {
    const base = Math.floor(n / (d * 10)) * d * 10, rest = n - base;
    if (base === 0 || rest === 0) return null;
    return 'Split: (' + base + ' + ' + rest + ') ÷ ' + d + ' = ' + base / d + ' + ' + fmt(rest / d) + ' = ' + B(fmt(n / d));
  }

  function gDiv(c) {
    const pool = [['d2', 'd3', 'd4', 'd5', 'd6', 'd05'], ['d3', 'd4', 'd5', 'd6', 'd8', 'd15', 'd25'], ['d3', 'd3r', 'd6', 'd6r', 'd8', 'd15', 'd25', 'd12']][c.diff];
    const t = pick(pool), steps = [];
    const qMax = [40, 150, 400][c.diff];
    let n, d, r, tol = 0;
    switch (t) {
      case 'd2': d = 2; n = ri(21, 199); r = n / 2; steps.push('Halve: ' + B(fmt(r))); break;
      case 'd05': d = 0.5; n = ri(7, 99); r = n * 2; steps.push('÷ 0.5 = × 2 → ' + B(r)); break;
      case 'd3': d = 3; r = ri(11, qMax); n = 3 * r; steps.push('Check: digit sum of ' + n + ' is a multiple of 3 ✓'); steps.push(chunkSteps(n, 3) || n + ' ÷ 3 = ' + B(r)); break;
      case 'd3r': {
        d = 3; const k = ri(10, 200), rem = ri(1, 2); n = 3 * k + rem; r = n / 3; tol = 0.011;
        steps.push(n + ' = 3 × ' + k + ' + ' + rem + ' → ' + k + ' remainder ' + rem);
        steps.push('remainder 1 → .33, remainder 2 → .67 → ' + B(fmt(r))); break;
      }
      case 'd4': d = 4; r = ri(11, qMax); n = 4 * r; steps.push('Halve twice: ' + n + ' → ' + n / 2 + ' → ' + B(r)); break;
      case 'd5': d = 5; r = ri(11, qMax * 2); n = 5 * r; steps.push('× 2 then ÷ 10: ' + n * 2 + ' ÷ 10 = ' + B(r)); break;
      case 'd6': d = 6; r = ri(11, qMax); n = 6 * r; steps.push('÷ 2 then ÷ 3: ' + n + ' → ' + n / 2 + ' → ' + B(r)); break;
      case 'd6r': {
        d = 6; const k = ri(10, 150), rem = ri(1, 5); n = 6 * k + rem; r = n / 6; tol = 0.011;
        steps.push(n + ' = 6 × ' + k + ' + ' + rem + ' → remainder ' + rem);
        steps.push('remainders: 1 → .17, 2 → .33, 3 → .5, 4 → .67, 5 → .83 → ' + B(fmt(r))); break;
      }
      case 'd8': d = 8; r = ri(11, qMax); n = 8 * r; steps.push('Halve three times: ' + n + ' → ' + n / 2 + ' → ' + n / 4 + ' → ' + B(r)); break;
      case 'd12': d = 12; r = ri(11, 120); n = 12 * r; steps.push('÷ 2, ÷ 2, ÷ 3: ' + n + ' → ' + n / 2 + ' → ' + n / 4 + ' → ' + B(r)); break;
      case 'd15': { d = 1.5; const k = ri(6, qMax / 2); n = 3 * k; r = 2 * k; steps.push('÷ 1.5 = × 2/3: ' + n + ' ÷ 3 = ' + k + ', × 2 = ' + B(r)); break; }
      case 'd25': d = 25; r = ri(3, qMax / 2); n = 25 * r; steps.push('× 4 then ÷ 100: ' + n * 4 + ' ÷ 100 = ' + B(r)); break;
    }
    return Object.assign({ q: n + ' ÷ ' + d + ' = ?', unit: '', steps }, exact(r, tol));
  }

  function gPct(c) {
    const steps = [];
    if (Math.random() < 0.6) {
      const X = pick([[10, 50, 25, 20, 5], [5, 10, 15, 20, 25, 30, 50, 75], [5, 15, 30, 33, 75, 25, 20]][c.diff]);
      let N, r, lo, hi;
      const sc = [1, 3, 8][c.diff];
      switch (X) {
        case 5: N = 20 * ri(2, 10 * sc); steps.push('10 % = ' + N / 10 + ', halve → ' + B(N / 20)); break;
        case 10: N = 10 * ri(3, 30 * sc); steps.push('÷ 10 → ' + B(N / 10)); break;
        case 15: N = 20 * ri(2, 10 * sc); steps.push('10 % = ' + N / 10 + ', + half (' + N / 20 + ') = ' + B(N * 0.15)); break;
        case 20: N = 5 * ri(4, 40 * sc); steps.push('10 % = ' + fmt(N / 10) + ', × 2 = ' + B(fmt(N / 5))); break;
        case 25: N = 4 * ri(5, 25 * sc); steps.push('÷ 4 → ' + B(N / 4)); break;
        case 30: N = 10 * ri(2, 20 * sc); steps.push('÷ 3 = ' + fmt(N / 3) + ', − 10 % of that = ' + B(fmt(N * 0.3)) + ' (or 10 % × 3)'); break;
        case 33: N = 3 * ri(5, 40 * sc); steps.push('≈ 1/3 → ÷ 3 = ' + B(N / 3)); break;
        case 50: N = 2 * ri(10, 100 * sc); steps.push('Halve → ' + B(N / 2)); break;
        case 75: N = 4 * ri(5, 25 * sc); steps.push('÷ 4 = ' + N / 4 + ', × 3 = ' + B(N * 0.75)); break;
      }
      r = (N * X) / 100;
      if (X === 33) { const o = band(N / 3, N * 0.33, 0.01, 0.5); lo = o.lo; hi = o.hi; r = N / 3; }
      else { lo = r - 1e-9; hi = r + 1e-9; }
      return { q: X + ' % of ' + N + ' = ?', ans: r, lo, hi, unit: '', steps };
    }
    const t = pick(['0.8', '0.9', '1.2', '0.75', '/0.8', '1.1']);
    let N, r;
    switch (t) {
      case '0.8': N = 5 * ri(4, 60); r = N * 0.8; steps.push('× 0.8 = remove 20 %: ' + N + ' − ' + N / 5 + ' = ' + B(r)); break;
      case '0.9': N = 10 * ri(2, 50); r = N * 0.9; steps.push('× 0.9 = remove 10 %: ' + N + ' − ' + N / 10 + ' = ' + B(r)); break;
      case '1.1': N = 10 * ri(2, 50); r = N * 1.1; steps.push('× 1.1 = add 10 %: ' + N + ' + ' + N / 10 + ' = ' + B(fmt(r))); break;
      case '1.2': N = 5 * ri(4, 60); r = N * 1.2; steps.push('× 1.2 = add 20 %: ' + N + ' + ' + N / 5 + ' = ' + B(r)); break;
      case '0.75': N = 4 * ri(5, 50); r = N * 0.75; steps.push('× 0.75 = remove a quarter: ' + N + ' − ' + N / 4 + ' = ' + B(r)); break;
      default: N = 4 * ri(5, 50); r = N / 0.8; steps.push('÷ 0.8 = × 1.25 = add a quarter: ' + N + ' + ' + N / 4 + ' = ' + B(r)); return Object.assign({ q: N + ' ÷ 0.8 = ?', unit: '', steps }, exact(r));
    }
    return Object.assign({ q: N + ' × ' + t + ' = ?', unit: '', steps }, exact(r, 1e-6));
  }

  const TABLE_TRICK = {
    2: 'double it', 3: 'double it, then add the number once more', 4: 'double it twice',
    5: '× 10, then halve', 6: '× 5, then add the number once more', 7: '× 5 plus × 2',
    8: 'double it three times', 9: '× 10, then subtract the number', 10: 'add a zero',
    11: '× 10, then add the number', 12: '× 10 plus × 2',
  };
  const trick = (a) => TABLE_TRICK[a] || ('× 10 plus × ' + (a - 10));
  function gTables(c) {
    const tables = c.tables && c.tables.length ? c.tables : [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    const a = pick(tables), maxB = [10, 12, 15][c.diff];
    const b = ri(2, maxB), prod = a * b, r = Math.random(), steps = [];
    const show = Math.random() < 0.5 ? a + ' × ' + b : b + ' × ' + a;
    steps.push('Table of ' + a + ': ' + a + ' × ' + b + ' = ' + B(prod));
    steps.push('Trick for × ' + a + ': ' + trick(a));
    if (c.diff === 0 || r < 0.6) return Object.assign({ q: show + ' = ?', unit: '', steps }, exact(prod));
    if (r < 0.85) {
      steps[0] = a + ' × ' + B(b) + ' = ' + prod;
      return Object.assign({ q: a + ' × ? = ' + prod, unit: '', steps }, exact(b));
    }
    steps[0] = a + ' × ' + B(b) + ' = ' + prod + ' → ' + prod + ' ÷ ' + a + ' = ' + B(b);
    return Object.assign({ q: prod + ' ÷ ' + a + ' = ?', unit: '', steps }, exact(b));
  }

  function gTime(c) {
    const t = pick(['m2h', 'h2m', 'eta', 'sum', 'm2h', 'eta']);
    const steps = [];
    if (t === 'm2h') {
      const m = pick([6, 12, 15, 18, 20, 24, 30, 36, 40, 42, 45, 48, 54]);
      steps.push('6 min = 0.1 h → ' + m + ' min = ' + B(fmt(m / 60)) + ' h');
      return Object.assign({ q: m + ' min = ? h (decimal)', unit: 'h', steps }, exact(m / 60, 0.011));
    }
    if (t === 'h2m') {
      const h = pick([0.1, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1.2, 1.25, 1.5, 1.75, 2.25, 2.4]);
      steps.push('0.1 h = 6 min → ' + h + ' h = ' + B(fmt(h * 60)) + ' min');
      return Object.assign({ q: h + ' h = ? min', unit: 'min', steps }, exact(h * 60));
    }
    if (t === 'eta') {
      const dep = ri(6 * 60, 20 * 60), dur = c.diff === 0 ? 5 * ri(4, 30) : ri(17, 200), eta = dep + dur;
      const e = ((eta % 1440) + 1440) % 1440, ans = Math.floor(e / 60) * 100 + (e % 60);
      const h = Math.floor(dur / 60), m = dur - h * 60, t1 = dep + h * 60, toHour = 60 - (t1 % 60);
      if (h) steps.push('Add the hours first: ' + clock(dep) + ' + ' + h + ' h = ' + clock(t1));
      if (m >= toHour && toHour < 60) steps.push('Fill up to the hour: ' + clock(t1) + ' + ' + toHour + ' min = ' + clock(t1 + toHour) + ', then + ' + (m - toHour) + ' min = ' + B(clock(eta)));
      else steps.push(clock(t1) + ' + ' + m + ' min = ' + B(clock(eta)));
      return Object.assign({ q: 'Departure ' + B(clock(dep)) + ', flight time ' + B(hm(dur)) + '.<br>ETA? <small>(type hhmm, e.g. 1435)</small>', unit: '', steps, fmt: 'hhmm' }, exact(ans));
    }
    const n = c.diff === 2 ? 4 : 3, legs = [];
    for (let i = 0; i < n; i++) legs.push(ri(7, 55));
    const s = legs.reduce((a, b) => a + b, 0);
    steps.push('Group to round numbers where possible: ' + legs.join(' + ') + ' = ' + B(s) + ' min (' + hm(s) + ')');
    return Object.assign({ q: 'Leg times ' + legs.map((x) => x + ' min').join(' + ') + '.<br>Total in minutes?', unit: 'min', steps }, exact(s));
  }

  // =====================================================================
  //                           AVIATION
  // =====================================================================
  const CONV = [
    { q: (v) => v + ' USG → litres', f: 3.785, rule: (v) => v * 4 * 0.95, txt: '× 4, then − 5 %', u: 'L', v: [[5, 60, 5], [5, 80, 1], [20, 200, 1]] },
    { q: (v) => v + ' L → USG', f: 1 / 3.785, rule: (v) => (v / 4) * 1.05, txt: '÷ 4, then + 5 %', u: 'USG', v: [[20, 200, 20], [20, 300, 5], [30, 600, 1]] },
    { q: (v) => v + ' imp. gal → litres', f: 4.546, rule: (v) => v * 4 * 1.1, txt: '× 4, then + 10 %', u: 'L', v: [[5, 50, 5], [5, 80, 1], [10, 150, 1]] },
    { q: (v) => v + ' lb → kg', f: 0.4536, rule: (v) => (v / 2) * 0.9, txt: '÷ 2, then − 10 %', u: 'kg', v: [[100, 1000, 100], [100, 2000, 20], [150, 5000, 5]] },
    { q: (v) => v + ' kg → lb', f: 2.2046, rule: (v) => v * 2 * 1.1, txt: '× 2, then + 10 %', u: 'lb', v: [[50, 500, 50], [50, 900, 10], [50, 2000, 5]] },
    { q: (v) => v + ' ft → metres', f: 0.3048, rule: (v) => (v * 3) / 10, txt: '× 3, then ÷ 10', u: 'm', v: [[1000, 10000, 1000], [500, 12000, 100], [200, 15000, 50]] },
    { q: (v) => v + ' m → feet', f: 3.2808, rule: (v) => v * 3 * 1.1, txt: '× 3, then + 10 %', u: 'ft', v: [[100, 1000, 100], [100, 3000, 50], [100, 5000, 10]] },
    { q: (v) => v + ' NM → km', f: 1.852, rule: (v) => v * 2 * 0.9, txt: '× 2, then − 10 %', u: 'km', v: [[10, 100, 10], [10, 250, 5], [10, 500, 1]] },
    { q: (v) => v + ' km → NM', f: 1 / 1.852, rule: (v) => (v / 2) * 1.1, txt: '÷ 2, then + 10 %', u: 'NM', v: [[20, 200, 20], [20, 400, 10], [20, 800, 1]] },
    { q: (v) => v + ' kt → km/h', f: 1.852, rule: (v) => v * 2 * 0.9, txt: '× 2, then − 10 %', u: 'km/h', v: [[50, 200, 10], [50, 300, 5], [50, 480, 1]] },
    { q: (v) => v + ' km/h → kt', f: 1 / 1.852, rule: (v) => (v / 2) * 1.1, txt: '÷ 2, then + 10 %', u: 'kt', v: [[100, 400, 20], [100, 600, 10], [100, 900, 5]] },
    { q: (v) => v + ' kt → m/s', f: 0.5144, rule: (v) => v / 2, txt: '÷ 2', u: 'm/s', v: [[10, 60, 2], [10, 80, 1], [10, 120, 1]] },
    { q: (v) => v + ' m/s → kt', f: 1.9438, rule: (v) => v * 2, txt: '× 2', u: 'kt', v: [[2, 30, 1], [2, 40, 1], [2, 60, 1]] },
    { q: (v) => v + ' m/s → ft/min', f: 196.85, rule: (v) => v * 200, txt: '× 200', u: 'ft/min', v: [[1, 10, 1], [1, 15, 0.5], [1, 25, 0.5]] },
    { q: (v) => v + ' L of AVGAS 100LL → kg', f: 0.72, rule: (v) => v * 0.7, txt: '× 7/10 (density 0.72)', u: 'kg', v: [[20, 200, 10], [20, 300, 5], [20, 500, 1]] },
    { q: (v) => v + ' kg of AVGAS 100LL → litres', f: 1 / 0.72, rule: (v) => v * 1.4, txt: '+ 40 %', u: 'L', v: [[20, 200, 10], [20, 300, 5], [20, 400, 1]] },
    { q: (v) => v + ' L of AVGAS 100LL → lb', f: 1.587, rule: (v) => v * 1.6, txt: '+ 60 %', u: 'lb', v: [[20, 200, 10], [20, 300, 5], [20, 400, 1]] },
    { q: (v) => v + ' L of Jet A1 → kg', f: 0.8, rule: (v) => v * 0.8, txt: '× 0.8 (density 0.80)', u: 'kg', v: [[100, 1000, 50], [100, 3000, 50], [100, 5000, 10]] },
    { q: (v) => v + ' inHg difference → hPa', f: 33.86, rule: (v) => v * 34, txt: '× 34', u: 'hPa', v: [[0.1, 1, 0.1], [0.1, 1, 0.05], [0.05, 1.5, 0.01]] },
  ];
  function gConv(c) {
    const k = pick(CONV), [a, b, s] = k.v[c.diff];
    const v = +fmt(round(a + Math.random() * (b - a), s), 2);
    const ex = v * k.f, rl = k.rule(v), o = band(ex, rl, 0.03);
    return Object.assign({ q: 'Convert ' + B(k.q(v)), unit: k.u, steps: ['Rule: ' + k.txt + ' → ' + fmt(rl, 1) + ' ' + k.u, 'Exact: ' + v + ' × ' + fmt(k.f, 4) + ' = ' + fmt(ex, 1) + ' ' + k.u] }, o);
  }

  function gTsd(c) {
    const t = pick(['fb', 'time', 'time', 'dist', 'gs', 'wind']);
    const V = t === 'fb' ? (c.P ? pick([c.P.cruise, climbS(c), appr(c), pick(SPEEDS)]) : pick([60, 80, 90, 100, 120, 150, 180, 240])) : (t === 'wind' ? cruise(c) : anyS(c));
    const fb = 60 / V, steps = [];
    if (t === 'fb') {
      steps.push('Fb = 60 ÷ ' + V + ' = ' + B(fmt(fb)) + ' min per NM');
      return Object.assign({ q: 'Base factor (Fb) at ' + B(V + ' kt') + '?', unit: 'min/NM', steps }, exact(fb, 0.021));
    }
    if (t === 'time' || t === 'wind') {
      let gs = V, extra = '';
      if (t === 'wind') { const w = 5 * ri(2, 6), head = Math.random() < 0.6; gs = head ? V - w : V + w; extra = ', ' + (head ? 'headwind ' : 'tailwind ') + B(w + ' kt'); steps.push('GS = ' + V + (head ? ' − ' : ' + ') + w + ' = ' + gs + ' kt'); }
      const D = c.diff === 0 ? 5 * ri(3, 20) : ri(12, 140), m = (D * 60) / gs;
      steps.push('Fb = 60 ÷ ' + gs + ' = ' + fmt(60 / gs) + ' → ' + D + ' × ' + fmt(60 / gs) + ' = ' + B(fmt(m, 1)) + ' min');
      return Object.assign({ q: acTag(c) + (t === 'wind' ? 'TAS ' : 'GS ') + B(V + ' kt') + extra + '.<br>Time for a ' + B(D + ' NM') + ' leg (min)?', unit: 'min', steps }, band(m, m, 0.04, 1));
    }
    if (t === 'dist') {
      const M = pick([5, 6, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45]), d = (V * M) / 60;
      steps.push(V + ' kt = ' + fmt(V / 60) + ' NM/min → × ' + M + ' = ' + B(fmt(d, 1)) + ' NM');
      return Object.assign({ q: acTag(c) + 'GS ' + B(V + ' kt') + '. Distance flown in ' + B(M + ' min') + ' (NM)?', unit: 'NM', steps }, band(d, d, 0.04, 1));
    }
    const M = pick([6, 10, 12, 15, 20, 24, 30]), D = Math.max(2, Math.round((V * M) / 60) + ri(-3, 3)), gs = (D * 60) / M;
    steps.push('GS = D × 60 ÷ t = ' + D + ' × ' + fmt(60 / M) + ' = ' + B(fmt(gs, 0)) + ' kt');
    return Object.assign({ q: 'You flew ' + B(D + ' NM') + ' in ' + B(M + ' min') + '. Ground speed (kt)?', unit: 'kt', steps }, band(gs, gs, 0.03, 2));
  }

  function gFuel(c) {
    const { F, U, usable, res } = fuel(c), t = pick(['used', 'used', 'endur', 'hold', 'leg']), steps = [];
    const tag = acTag(c) + 'Fuel flow ' + B(F + ' ' + U + '/h') + '. ';
    if (t === 'used') {
      const m = c.diff === 0 ? pick([6, 12, 15, 18, 20, 24, 30, 36, 40, 45, 48, 54, 60, 90]) : ri(8, 150), u = (F * m) / 60;
      steps.push(m + ' min = ' + fmt(m / 60) + ' h → ' + F + ' × ' + fmt(m / 60) + ' = ' + B(fmt(u, 1)) + ' ' + U);
      return Object.assign({ q: tag + '<br>Fuel used in ' + B(hm(m)) + '?', unit: U, steps }, band(u, u, 0.03, 0.6));
    }
    if (t === 'endur') {
      const X = Math.max(F, Math.round(usable * (0.3 + Math.random() * 0.7))), m = (X / F) * 60;
      steps.push(X + ' ÷ ' + F + ' = ' + fmt(X / F) + ' h = ' + B(fmt(m, 0)) + ' min (' + hm(m) + ')');
      return Object.assign({ q: tag + 'Fuel on board ' + B(X + ' ' + U) + '.<br>Endurance (min)?', unit: 'min', steps }, band(m, m, 0.03, 2));
    }
    if (t === 'hold') {
      const altMin = 5 * ri(4, 9), holdMin = 5 * ri(2, 12);
      const A = Math.round((F * altMin) / 60), R = Math.round((F * res) / 60);
      const X = A + R + Math.round((F * holdMin) / 60) + ri(0, 2), spare = X - A - R, m = (spare / F) * 60;
      steps.push('Minimum to divert = alternate + final reserve = ' + A + ' + ' + R + ' = ' + (A + R) + ' ' + U);
      steps.push('Holding fuel = ' + X + ' − ' + (A + R) + ' = ' + spare + ' ' + U);
      steps.push(spare + ' ÷ ' + F + ' × 60 = ' + B(fmt(m, 0)) + ' min');
      return Object.assign({ q: tag + 'On board ' + B(X + ' ' + U) + ', alternate fuel ' + B(A + ' ' + U) + ', final reserve ' + B(R + ' ' + U) + '.<br>How long can you hold before diverting (min)?', unit: 'min', steps }, band(m, m, 0.03, 2));
    }
    const gs = cruise(c), D = ri(20, 180), f = (D / gs) * F;
    steps.push('Time = ' + D + ' × ' + fmt(60 / gs) + ' = ' + fmt((D * 60) / gs, 0) + ' min = ' + fmt(D / gs) + ' h');
    steps.push('Fuel = ' + F + ' × ' + fmt(D / gs) + ' = ' + B(fmt(f, 1)) + ' ' + U);
    return Object.assign({ q: tag + 'GS ' + B(gs + ' kt') + '. Fuel needed for ' + B(D + ' NM') + '?', unit: U, steps }, band(f, f, 0.05, 1));
  }

  function trueTas(ias, alt, oat) {
    const p = Math.pow(1 - 6.8756e-6 * alt, 5.2559), sigma = p * (288.15 / (oat + 273.15));
    return ias / Math.sqrt(sigma);
  }
  function gTas(c) {
    const t = pick(['tas', 'tas', 'isa', 'dev']), steps = [];
    const A = c.diff === 0 ? 600 * ri(2, 15) : 500 * ri(2, 22), isa = 15 - (2 * A) / 1000;
    if (t === 'isa') {
      steps.push('ISA = 15 − 2 × ' + A / 1000 + ' = ' + B(fmt(isa, 1)) + ' °C');
      return Object.assign({ q: 'ISA temperature at ' + B(A + ' ft') + ' (°C)?', unit: '°C', steps }, exact(isa, 1));
    }
    const dev = c.diff === 0 ? pick([-10, -5, 0, 5, 10, 15]) : ri(-15, 20), oat = Math.round(isa + dev), realDev = oat - isa;
    if (t === 'dev') {
      steps.push('ISA at ' + A + ' ft = ' + fmt(isa, 1) + ' °C → ' + oat + ' − ' + fmt(isa, 1) + ' = ' + B('ISA ' + (realDev >= 0 ? '+' : '') + fmt(realDev, 1)));
      return Object.assign({ q: 'Altitude ' + B(A + ' ft') + ', OAT ' + B(oat + ' °C') + '.<br>ISA deviation (°C)?', unit: '°C', steps }, exact(realDev, 1));
    }
    const I = c.P ? round(c.P.cruise * 0.93, 5) : pick([90, 100, 110, 120, 130, 140, 150, 160]);
    const corr = A / 600 + realDev / 5, rule = I * (1 + corr / 100), ex = trueTas(I, A, oat);
    steps.push('Altitude: ' + A + ' ÷ 600 = +' + fmt(A / 600, 1) + ' %');
    steps.push('Temperature: ISA ' + (realDev >= 0 ? '+' : '') + fmt(realDev, 1) + ' → ' + (realDev >= 0 ? '+' : '') + fmt(realDev / 5, 1) + ' %');
    steps.push('Total ' + fmt(corr, 1) + ' % of ' + I + ' → TAS ≈ ' + B(fmt(rule, 0)) + ' kt (exact ≈ ' + fmt(ex, 0) + ')');
    return Object.assign({ q: acTag(c) + 'IAS ' + B(I + ' kt') + ' at ' + B(A + ' ft') + ', OAT ' + B(oat + ' °C') + '.<br>TAS (kt)?', unit: 'kt', steps }, band(ex, rule, 0.02, 2));
  }

  const FT_PER_NM_3 = 6076.12 * Math.tan(rad(3)); // ≈ 318
  function gDescent(c) {
    const t = pick(['vz3', 'vz3', 'tod', 'tod', 'h3', 'tdesc', 'vzp', 'slope']), steps = [];
    if (t === 'vz3') {
      const gs = c.P ? pick(apprList(c).concat([c.P.cruise])) : 10 * ri(6, 18), rl = 5 * gs, ex = (gs * FT_PER_NM_3) / 60;
      steps.push('3° ≈ 5 % → Vz = 5 × GS = 5 × ' + gs + ' = ' + B(rl) + ' ft/min');
      return Object.assign({ q: acTag(c) + '3° glide path, GS ' + B(gs + ' kt') + '.<br>Rate of descent (ft/min)?', unit: 'ft/min', steps }, band(ex, rl, 0.03));
    }
    if (t === 'vzp') {
      const climb = Math.random() < 0.5, P = ri(2, 8), gs = c.P ? (climb ? climbS(c) : c.P.cruise) : 10 * ri(7, 20), rl = P * gs, ex = (gs * 6076.12 * P) / 100 / 60;
      steps.push('Vz = P(%) × GS = ' + P + ' × ' + gs + ' = ' + B(rl) + ' ft/min');
      return Object.assign({ q: acTag(c) + (climb ? 'Climb' : 'Descent') + ' gradient ' + B(P + ' %') + ', GS ' + B(gs + ' kt') + '.<br>Vertical speed (ft/min)?', unit: 'ft/min', steps }, band(ex, rl, 0.03));
    }
    if (t === 'tod') {
      const from = 500 * ri(c.diff === 0 ? 8 : 6, c.diff === 2 ? 40 : 22), to = 500 * ri(2, Math.min(10, from / 500 - 4));
      const dfl = (from - to) / 100, rl = dfl / 3, ex = (from - to) / FT_PER_NM_3;
      steps.push('ΔFL = ' + from / 100 + ' − ' + to / 100 + ' = ' + dfl);
      steps.push('TOD = ΔFL ÷ 3 = ' + B(fmt(rl, 1)) + ' NM before the point');
      return Object.assign({ q: 'Cruise ' + B(from + ' ft') + ', must be at ' + B(to + ' ft') + ' over the IAF (3° path).<br>Start descent how many NM before?', unit: 'NM', steps }, band(ex, rl, 0.04, 0.5));
    }
    if (t === 'h3') {
      const D = c.diff === 0 ? ri(1, 10) : pick([1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 12]), rl = 300 * D, ex = FT_PER_NM_3 * D;
      steps.push('3° ≈ 300 ft per NM → 300 × ' + D + ' = ' + B(rl) + ' ft');
      return Object.assign({ q: 'On a 3° final, ' + B(D + ' NM') + ' from the threshold.<br>Height above the runway (ft)?', unit: 'ft', steps }, band(ex, rl, 0.03));
    }
    if (t === 'tdesc') {
      const dz = 500 * ri(3, 16), vz = pick([300, 400, 500, 600, 700, 750, 800, 1000]), m = dz / vz;
      steps.push(dz + ' ÷ ' + vz + ' = ' + B(fmt(m, 1)) + ' min');
      return Object.assign({ q: 'Lose ' + B(dz + ' ft') + ' at ' + B(vz + ' ft/min') + '.<br>Time (min)?', unit: 'min', steps }, exact(m, 0.3));
    }
    if (Math.random() < 0.5) {
      const d = pick([2, 3, 4, 5, 6, 7]), rl = d * 1.7, ex = Math.tan(rad(d)) * 100;
      steps.push('P(%) = P(°) × 1.7 = ' + d + ' × 1.7 = ' + B(fmt(rl, 1)) + ' %');
      return Object.assign({ q: 'Slope of ' + B(d + '°') + ' = ? %', unit: '%', steps }, band(ex, rl, 0.04, 0.2));
    }
    const p = pick([3, 4, 5, 6, 7, 8, 10, 12]), rl = p * 0.6, ex = deg(Math.atan(p / 100));
    steps.push('P(°) = P(%) × 0.6 = ' + p + ' × 0.6 = ' + B(fmt(rl, 1)) + '°');
    return Object.assign({ q: 'Slope of ' + B(p + ' %') + ' = ? degrees', unit: '°', steps }, band(ex, rl, 0.04, 0.2));
  }

  function g160(c) {
    const t = pick(['xte', 'corr', 'corr', 'half']), steps = [];
    const D1 = pick(c.diff === 0 ? [20, 30, 60] : [15, 20, 30, 40, 45, 60, 90, 120]), X = c.diff === 0 ? ri(1, 4) : ri(1, 6);
    const d = (X * 60) / D1;
    if (t === 'xte') {
      steps.push('1° ≈ 1 NM at 60 NM → ' + X + ' × 60 ÷ ' + D1 + ' = ' + B(fmt(d, 1)) + '°');
      return Object.assign({ q: 'After ' + B(D1 + ' NM') + ' you are ' + B(X + ' NM') + ' off track.<br>Track error (°)?', unit: '°', steps }, band(deg(Math.atan(X / D1)), d, 0.03, 1));
    }
    const trk = ri(1, 360), right = Math.random() < 0.5, D2 = t === 'half' ? D1 : pick([15, 20, 30, 40, 60, 90]);
    const d2 = (X * 60) / D2, C = d + d2, newH = right ? trk - C : trk + C;
    steps.push('Drift d = ' + X + ' × 60 ÷ ' + D1 + ' = ' + fmt(d, 1) + '°');
    steps.push(t === 'half' ? 'Halfway → C = 2 × d = ' + fmt(C, 1) + '°' : "Closing angle d' = " + X + ' × 60 ÷ ' + D2 + ' = ' + fmt(d2, 1) + '° → C = ' + fmt(C, 1) + '°');
    steps.push((right ? 'Right of track → turn left: ' : 'Left of track → turn right: ') + hdg(trk) + (right ? ' − ' : ' + ') + fmt(C, 1) + ' = ' + B(hdg(newH)));
    const q = 'Track ' + B(hdg(trk) + '°') + '. After ' + B(D1 + ' NM') + ' you are ' + B(X + ' NM ' + (right ? 'right' : 'left')) + ' of track' + (t === 'half' ? ', halfway to destination' : ', ' + B(D2 + ' NM') + ' to go') + '.<br>New heading to reach destination?';
    const o = exact(newH, 1.6); o.angle = true;
    return Object.assign({ q, unit: '°', steps }, o);
  }

  // ---------- heading arithmetic ----------
  const norm = (h) => ((Math.round(h) % 360) + 360) % 360;
  function gHdg(c) {
    const step = [10, 5, 1][c.diff];
    const H = () => { const h = step * ri(1, 360 / step); return h === 0 ? 360 : h; };
    const pool = [['recip', 'recip', 'rwy', 'turn', 'turn', 'between'],
      ['recip', 'rwy', 'turn', 'turn', 'short', 'between', 'var'],
      ['recip', 'turn', 'short', 'short', 'between', 'var', 'var', 'brg']][c.diff];
    const t = pick(pool), steps = [];
    const ang = (v) => { const o = exact(v, 0); o.angle = true; return o; };
    if (t === 'recip') {
      const h = H(), r = norm(h + 180);
      steps.push(h < 180 ? hdg(h) + ' is below 180 → + 180 = ' + B(hdg(r)) : hdg(h) + ' is above 180 → − 180 = ' + B(hdg(r)));
      if (h < 160 || h >= 200) steps.push('Quick trick: ' + (h < 180 ? '+ 200 then − 20' : '− 200 then + 20') + ' → ' + hdg(h) + (h < 180 ? ' + 200 = ' + String(h + 200).padStart(3, '0') + ', − 20' : ' − 200 = ' + String(h - 200).padStart(3, '0') + ', + 20') + ' = ' + hdg(r));
      return Object.assign({ q: 'Reciprocal of ' + B(hdg(h) + '°') + '?', unit: '°', steps }, ang(r));
    }
    if (t === 'rwy') {
      const n = ri(1, 36), r = n > 18 ? n - 18 : n + 18;
      steps.push('Runway numbers: ± 18 → ' + String(n).padStart(2, '0') + (n > 18 ? ' − 18' : ' + 18') + ' = ' + B(String(r).padStart(2, '0')));
      return Object.assign({ q: 'Runway ' + B(String(n).padStart(2, '0')) + '. Number of the opposite runway?', unit: '', steps, strict: true }, exact(r));
    }
    if (t === 'turn') {
      const h = H(), d = step * ri(Math.ceil(20 / step), Math.floor(170 / step)), right = Math.random() < 0.5;
      let raw = right ? h + d : h - d;
      const r = norm(raw);
      steps.push(raw > 360 || raw <= 0
        ? hdg(h) + (right ? ' + ' : ' − ') + d + ' = ' + raw + (raw > 360 ? ' → past 360, − 360' : ' → below 0, + 360') + ' = ' + B(hdg(r))
        : hdg(h) + (right ? ' + ' : ' − ') + d + ' = ' + B(hdg(r)));
      return Object.assign({ q: 'Heading ' + B(hdg(h) + '°') + ', turn ' + B((right ? 'right ' : 'left ') + d + '°') + '. New heading?', unit: '°', steps }, ang(r));
    }
    if (t === 'short') {
      let from, to, d;
      do { from = H(); to = H(); d = ((to - from + 540) % 360) - 180; } while (Math.abs(d) < 10 || Math.abs(d) > 175);
      const right = d > 0;
      steps.push('Difference = ' + hdg(to) + ' − ' + hdg(from) + (Math.abs(to - from) > 180 ? ', across 360' : '') + ' → ' + Math.abs(d) + '° ' + (right ? 'right' : 'left') + ' (the other way would be ' + (360 - Math.abs(d)) + '°)');
      steps.push('Answer ' + B((right ? '+' : '−') + Math.abs(d)));
      return Object.assign({ q: 'From heading ' + B(hdg(from) + '°') + ' to ' + B(hdg(to) + '°') + '. Shortest turn? <small>(right = +, left = −)</small>', unit: '°', steps }, exact(d));
    }
    if (t === 'between') {
      let a, b, d;
      do { a = H(); b = H(); d = Math.abs(((b - a + 540) % 360) - 180); } while (d < 5 || d > 175);
      const runwayQ = Math.random() < 0.5;
      const raw = Math.abs(a - b);
      steps.push(raw > 180
        ? 'Larger − smaller = ' + raw + ' → more than 180, so 360 − ' + raw + ' = ' + B(d + '°')
        : 'Larger − smaller: ' + hdg(Math.max(a, b)) + ' − ' + hdg(Math.min(a, b)) + ' = ' + B(d + '°'));
      return Object.assign({ q: (runwayQ ? 'Runway axis ' + B(hdg(a) + '°') + ', wind from ' + B(hdg(b) + '°') + '. Angle between wind and runway?' : 'Heading ' + B(hdg(a) + '°') + ', wind from ' + B(hdg(b) + '°') + '. Angle off the nose?'), unit: '°', steps }, exact(d));
    }
    if (t === 'var') {
      const tr = H(), v = c.diff === 2 ? ri(1, 15) : ri(1, 5), east = Math.random() < 0.6, toMag = Math.random() < 0.6;
      const r = toMag ? norm(east ? tr - v : tr + v) : norm(east ? tr + v : tr - v);
      steps.push('“East is least, west is best”: magnetic = true ' + (east ? '− east' : '+ west') + ' variation');
      steps.push(toMag ? hdg(tr) + (east ? ' − ' : ' + ') + v + ' = ' + B(hdg(r)) : 'Going back to true: do the opposite → ' + hdg(tr) + (east ? ' + ' : ' − ') + v + ' = ' + B(hdg(r)));
      return Object.assign({ q: (toMag ? 'True track ' : 'Magnetic track ') + B(hdg(tr) + '°') + ', variation ' + B(v + '° ' + (east ? 'E' : 'W')) + '. ' + (toMag ? 'Magnetic' : 'True') + ' track?', unit: '°', steps }, ang(r));
    }
    const h = H(), rel = 5 * ri(2, 34), r = norm(h + rel);
    const side = rel <= 180 ? rel + '° right of the nose' : (360 - rel) + '° left of the nose';
    steps.push('Bearing = heading ' + (rel <= 180 ? '+ ' + rel : '− ' + (360 - rel)) + ' = ' + B(hdg(r)));
    return Object.assign({ q: 'Heading ' + B(hdg(h) + '°') + ', a beacon is ' + B(side) + '. Magnetic bearing to it?', unit: '°', steps }, ang(r));
  }

  // =====================================================================
  //                 PLANNING (PET, PNR, range, density alt, glide)
  // =====================================================================
  function winds(c) {
    const T = cruise(c), W = c.diff === 0 ? 10 * ri(1, 3) : c.diff === 1 ? 5 * ri(1, 6) : ri(5, 35);
    const headOut = Math.random() < 0.6;
    return { T, W, headOut, gso: headOut ? T - W : T + W, gsr: headOut ? T + W : T - W };
  }
  const windTxt = (w) => B(w.W + ' kt') + ' ' + (w.headOut ? 'headwind' : 'tailwind') + ' on the way out';
  function gPetPnr(c) {
    const w = winds(c), t = pick(c.diff === 0 ? ['gs', 'pet', 'pet', 'pnrT'] : ['gs', 'pet', 'pet', 'pnrT', 'pnrD', 'pnrD']), steps = [];
    const gsLine = 'GS out = ' + w.T + (w.headOut ? ' − ' : ' + ') + w.W + ' = ' + w.gso + ' kt · GS return = ' + w.T + (w.headOut ? ' + ' : ' − ') + w.W + ' = ' + w.gsr + ' kt';
    const tag = acTag(c) + 'TAS ' + B(w.T + ' kt') + ', ' + windTxt(w) + '. ';
    if (t === 'gs') {
      const out = Math.random() < 0.5, g = out ? w.gso : w.gsr;
      steps.push('GS = TAS ± wind (headwind −, tailwind +) → ' + B(g) + ' kt');
      return Object.assign({ q: tag + '<br>Ground speed ' + B(out ? 'outbound' : 'on the return') + ' (kt)?', unit: 'kt', steps }, exact(g));
    }
    if (t === 'pet') {
      const D = c.diff === 0 ? 20 * ri(3, 15) : ri(60, 320), pet = (D * w.gsr) / (w.gso + w.gsr);
      steps.push(gsLine);
      steps.push('PET = D × GS return ÷ (GS out + GS return) = ' + D + ' × ' + w.gsr + ' ÷ ' + (w.gso + w.gsr) + ' = ' + B(fmt(pet, 1)) + ' NM from departure');
      steps.push('Tip: GS out + GS return = 2 × TAS = ' + 2 * w.T);
      return Object.assign({ q: tag + 'Leg ' + B(D + ' NM') + '.<br>Point of equal time (NM from departure)?', unit: 'NM', steps }, band(pet, pet, 0.03, 1));
    }
    const E = c.diff === 0 ? pick([2, 2.5, 3, 3.5, 4]) : pick([1.5, 2, 2.5, 3, 3.5, 4, 4.5]) + (c.diff === 2 ? pick([0, 0.1, 0.2, 0.3]) : 0);
    const tP = (E * w.gsr) / (w.gso + w.gsr), dP = tP * w.gso;
    steps.push(gsLine);
    steps.push('Time to PNR = endurance × GS return ÷ (GS out + GS return) = ' + fmt(E) + ' × ' + w.gsr + ' ÷ ' + (w.gso + w.gsr) + ' = ' + fmt(tP) + ' h = ' + (t === 'pnrT' ? B(fmt(tP * 60, 0) + ' min') : fmt(tP * 60, 0) + ' min'));
    if (t === 'pnrT') return Object.assign({ q: tag + 'Safe endurance ' + B(hm(E * 60)) + '.<br>Time to the point of no return (min)?', unit: 'min', steps }, band(tP * 60, tP * 60, 0.03, 2));
    steps.push('PNR distance = time × GS out = ' + fmt(tP) + ' × ' + w.gso + ' = ' + B(fmt(dP, 0)) + ' NM');
    return Object.assign({ q: tag + 'Safe endurance ' + B(hm(E * 60)) + '.<br>Distance to the point of no return (NM)?', unit: 'NM', steps }, band(dP, dP, 0.03, 2));
  }

  function gRange(c) {
    const { F, U, res } = fuel(c), t = pick(['endur', 'range', 'range', 'req', 'reqD']), steps = [];
    const tag = acTag(c) + 'Fuel flow ' + B(F + ' ' + U + '/h') + '. ';
    if (t === 'endur' || t === 'range') {
      const E = c.diff === 0 ? pick([2, 2.5, 3, 3.5, 4, 5]) : pick([1.5, 2, 2.5, 3, 3.2, 3.5, 4, 4.5, 5]);
      const X = Math.round(E * F);
      const e = X / F;
      steps.push('Endurance = usable fuel ÷ FF = ' + X + ' ÷ ' + F + ' = ' + (t === 'endur' ? B(fmt(e) + ' h') : fmt(e) + ' h') + ' (' + hm(e * 60) + ')');
      if (t === 'endur') return Object.assign({ q: tag + 'Usable fuel ' + B(X + ' ' + U) + '.<br>Endurance (hours, decimal)?', unit: 'h', steps }, exact(e, Math.max(0.05, e * 0.02)));
      const gs = c.P ? c.P.cruise + pick([-20, -10, 0, 0, 10, 15]) : 10 * ri(8, 16), R = e * gs;
      steps.push('Range = endurance × GS = ' + fmt(e) + ' × ' + gs + ' = ' + B(fmt(R, 0)) + ' NM');
      return Object.assign({ q: tag + 'Usable fuel ' + B(X + ' ' + U) + ', GS ' + B(gs + ' kt') + '.<br>Still-air range (NM)?', unit: 'NM', steps }, band(R, R, 0.03, 2));
    }
    const r = res || 30;
    let ft, q;
    if (t === 'req') { ft = c.diff === 0 ? 30 * ri(1, 6) : 5 * ri(4, 40); q = 'Flight time ' + B(hm(ft)); }
    else { const gs = cruise(c), D = c.diff === 0 ? 10 * ri(5, 20) : ri(40, 250); ft = (D * 60) / gs; q = 'Leg ' + B(D + ' NM') + ' at GS ' + B(gs + ' kt'); steps.push('Flight time = ' + D + ' × 60 ÷ ' + gs + ' = ' + fmt(ft, 0) + ' min'); }
    const req = ((ft + r) / 60) * F;
    steps.push('Fuel required = (flight time + reserve) × FF = (' + fmt(ft, 0) + ' + ' + r + ') min = ' + fmt((ft + r) / 60) + ' h × ' + F + ' = ' + B(fmt(req, 1)) + ' ' + U);
    return Object.assign({ q: tag + q + ', reserve ' + B(r + ' min') + '.<br>Fuel required?', unit: U, steps }, band(req, req, 0.03, 1));
  }

  function gDensity(c) {
    const t = pick(c.diff === 0 ? ['zp', 'zp', 'isa', 'zd'] : ['zp', 'isa', 'zd', 'zd', 'full']), steps = [];
    const elev = c.diff === 0 ? 100 * ri(0, 30) : 10 * ri(0, 400), qnh = 1013 + (Math.random() < 0.5 ? -1 : 1) * ri(c.diff === 0 ? 2 : 1, 25);
    const zpOf = (e, q, k) => e + (1013 - q) * k;
    if (t === 'zp') {
      const zp = zpOf(elev, qnh, 30);
      steps.push('ZP = elevation + (1013 − QNH) × 30 = ' + elev + ' + (' + (1013 - qnh) + ') × 30 = ' + B(zp) + ' ft');
      steps.push(qnh < 1013 ? 'QNH below 1013 → pressure altitude is higher than elevation' : 'QNH above 1013 → pressure altitude is lower than elevation');
      const o = band(zpOf(elev, qnh, 27), zpOf(elev, qnh, 30), 0, 15); o.ans = zp;
      return Object.assign({ q: 'Field elevation ' + B(elev + ' ft') + ', QNH ' + B(qnh + ' hPa') + '.<br>Pressure altitude (ft)?', unit: 'ft', steps }, o);
    }
    const zp = c.diff === 0 ? 1000 * ri(0, 8) : 100 * ri(0, 90), isa = 15 - (2 * zp) / 1000;
    if (t === 'isa') {
      steps.push('ISA = 15 − 2 × ' + fmt(zp / 1000, 1) + ' = ' + B(fmt(isa, 1)) + ' °C');
      return Object.assign({ q: 'Pressure altitude ' + B(zp + ' ft') + '.<br>ISA temperature (°C)?', unit: '°C', steps }, exact(isa, 0.6));
    }
    const oat = Math.round(isa + (c.diff === 0 ? 5 * ri(-2, 6) : ri(-10, 25)));
    if (t === 'zd') {
      const zd = zp + 120 * (oat - isa);
      steps.push('ISA at ' + zp + ' ft = ' + fmt(isa, 1) + ' °C → ISA ' + (oat - isa >= 0 ? '+' : '') + fmt(oat - isa, 1));
      steps.push('Zd = ZP + 120 × (T − ISA) = ' + zp + ' + 120 × ' + fmt(oat - isa, 1) + ' = ' + B(fmt(zd, 0)) + ' ft');
      return Object.assign({ q: 'Pressure altitude ' + B(zp + ' ft') + ', OAT ' + B(oat + ' °C') + '.<br>Density altitude (ft)?', unit: 'ft', steps }, exact(zd, 60));
    }
    const zp2 = zpOf(elev, qnh, 30), isa2 = 15 - (2 * zp2) / 1000, oat2 = Math.round(isa2 + ri(-5, 25)), zd2 = zp2 + 120 * (oat2 - isa2);
    steps.push('ZP = ' + elev + ' + (' + (1013 - qnh) + ') × 30 = ' + zp2 + ' ft');
    steps.push('ISA at ZP = 15 − 2 × ' + fmt(zp2 / 1000, 2) + ' = ' + fmt(isa2, 1) + ' °C → ISA ' + (oat2 - isa2 >= 0 ? '+' : '') + fmt(oat2 - isa2, 1));
    steps.push('Zd = ' + zp2 + ' + 120 × ' + fmt(oat2 - isa2, 1) + ' = ' + B(fmt(zd2, 0)) + ' ft');
    const lo = Math.min(zd2, zpOf(elev, qnh, 27) + 120 * (oat2 - (15 - (2 * zpOf(elev, qnh, 27)) / 1000)));
    const o = { ans: zd2, lo: Math.min(lo, zd2) - 100, hi: Math.max(lo, zd2) + 100 };
    return Object.assign({ q: 'Field elevation ' + B(elev + ' ft') + ', QNH ' + B(qnh + ' hPa') + ', OAT ' + B(oat2 + ' °C') + '.<br>Density altitude (ft)?', unit: 'ft', steps }, o);
  }

  function gGlide(c) {
    const t = pick(['ratio', 'dist', 'dist', 'height']), steps = [];
    let r, H, D;
    do {
      r = c.diff === 0 ? pick([6, 8, 9, 10, 12]) : ri(7, 13);
      H = c.diff === 0 ? 1000 * ri(1, 8) : 500 * ri(2, 20);
      D = (H * r) / 6000;
    } while (c.diff < 2 && Math.abs(D * 2 - Math.round(D * 2)) > 1e-9);
    if (t === 'ratio') {
      steps.push('Same units: ' + fmt(D, 2) + ' NM ≈ ' + fmt(D * 6000, 0) + ' ft (1 NM ≈ 6000 ft)');
      steps.push('Glide ratio = distance ÷ height lost = ' + fmt(D * 6000, 0) + ' ÷ ' + H + ' = ' + B(r));
      return Object.assign({ q: 'You glided ' + B(fmt(D, 2) + ' NM') + ' and lost ' + B(H + ' ft') + '.<br>Glide ratio?', unit: '', steps }, exact(r, 0.3));
    }
    if (t === 'dist') {
      steps.push('Glide distance = height × ratio ÷ 6000 = ' + H + ' × ' + r + ' ÷ 6000 = ' + B(fmt(D, 1)) + ' NM');
      return Object.assign({ q: 'Engine failure at ' + B(H + ' ft') + ' above the ground, glide ratio ' + B(r) + '.<br>Glide distance in still air (NM)?', unit: 'NM', steps }, band(D, D, 0.03, 0.2));
    }
    const Dn = c.diff === 0 ? ri(2, 8) : pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 12]), h = (Dn * 6000) / r;
    steps.push('Height = distance × 6000 ÷ ratio = ' + Dn + ' × 6000 ÷ ' + r + ' = ' + B(fmt(h, 0)) + ' ft');
    return Object.assign({ q: 'A field is ' + B(Dn + ' NM') + ' away, glide ratio ' + B(r) + '.<br>Minimum height to reach it in still air (ft)?', unit: 'ft', steps }, band(h, h, 0.03, 20));
  }

  function runway() {
    const rwy = ri(1, 36), axis = rwy * 10 + pick([-5, 0, 0, 0, 3, 5]);
    return { label: 'Runway ' + String(rwy).padStart(2, '0') + ' (axis ' + hdg(axis) + '°)', axis };
  }
  function windQ(c, method) {
    const rw = runway(), cross = Math.random() < 0.55;
    let angle;
    if (method === 'thirds') { do { angle = 5 * ri(1, 35); } while (angle % 30 === 0); }
    else angle = c.diff === 0 ? pick([15, 30, 45, 60, 75, 90]) : 5 * ri(1, 17);
    if (method === 'clock' && !cross && angle > 90) angle = 180 - angle;
    const left = Math.random() < 0.5, wdir = rw.axis + (left ? -angle : angle), V = c.diff === 0 ? 5 * ri(2, 6) : ri(8, 35);
    const s = Math.sin(rad(angle)), co = Math.cos(rad(angle));
    const steps = ['Angle between wind and runway = ' + angle + '°'];
    let rule, ex, what;
    if (method === 'clock') {
      const fr = Math.min(cross ? angle / 60 : (90 - angle) / 60, 1);
      rule = V * fr; ex = cross ? V * s : V * co; what = cross ? 'Crosswind' : 'Headwind';
      steps.push(cross ? 'Clock: ' + angle + '° ≈ ' + angle + ' min → ' + fmt(fr, 2) + ' of the wind' : 'Clock with 90 − ' + angle + ' = ' + (90 - angle) + '° → ' + fmt(fr, 2) + ' of the wind');
    } else {
      const a = angle > 90 ? 180 - angle : angle, sec = a < 30 ? 0 : a < 60 ? 1 : 2;
      const frX = [1 / 3, 2 / 3, 1][sec], frE = [1, 2 / 3, 1 / 3][sec];
      rule = V * (cross ? frX : frE); ex = cross ? V * s : V * Math.abs(co);
      what = cross ? 'Crosswind' : angle > 90 ? 'Tailwind' : 'Headwind';
      steps.push('Sector ' + ['0–30°', '30–60°', '60–90°'][sec] + (angle > 90 ? ' (behind the wing)' : '') + ' → crosswind ' + ['1/3', '2/3', '3/3'][sec] + ', effective ' + ['3/3', '2/3', '1/3'][sec]);
    }
    steps.push(what + ' ≈ ' + B(fmt(rule, 0)) + ' kt (exact ' + fmt(ex, 1) + ' kt)');
    const o = band(ex, rule, 0, 2); o.lo = Math.max(0, o.lo);
    return Object.assign({ q: rw.label + ', wind ' + B(hdg(wdir) + '° / ' + V + ' kt') + '.<br>' + what + ' component (kt)?', unit: 'kt', steps }, o);
  }
  const gWindClock = (c) => windQ(c, 'clock');
  const gWindThirds = (c) => windQ(c, 'thirds');

  function gDrift(c) {
    const T = cruise(c), W = c.diff === 0 ? 5 * ri(2, 6) : ri(8, 35), fb = 60 / T, steps = [];
    const max = W * fb, exMax = deg(Math.asin(Math.min(1, W / T)));
    steps.push('Fb = 60 ÷ ' + T + ' = ' + fmt(fb) + ' → max drift = ' + W + ' × ' + fmt(fb) + ' = ' + fmt(max, 1) + '°');
    if (Math.random() < 0.4) {
      steps[0] = steps[0].replace(fmt(max, 1) + '°', B(fmt(max, 1)) + '°');
      return Object.assign({ q: acTag(c) + 'TAS ' + B(T + ' kt') + ', wind ' + B(W + ' kt') + ' fully across.<br>Maximum drift (°)?', unit: '°', steps }, band(exMax, max, 0.03, 1));
    }
    const a = c.diff === 0 ? pick([15, 30, 45, 60]) : 5 * ri(2, 17), fr = Math.min(a / 60, 1), rl = max * fr, ex = deg(Math.asin(Math.min(1, (W * Math.sin(rad(a))) / T)));
    steps.push('Wind ' + a + '° off track → clock ' + fmt(fr, 2) + ' → ' + fmt(max, 1) + ' × ' + fmt(fr, 2) + ' = ' + B(fmt(rl, 1)) + '°');
    return Object.assign({ q: acTag(c) + 'TAS ' + B(T + ' kt') + ', wind ' + B(W + ' kt') + ' at ' + B(a + '°') + ' to your track.<br>Drift (°)?', unit: '°', steps }, band(ex, rl, 0.03, 1.2));
  }

  function gTurn(c) {
    const steps = [];
    if (Math.random() < 0.55) {
      const T = c.P ? anyS(c) : pick([60, 70, 80, 90, 100, 110, 120, 140, 150]), rl = T / 10 + 7;
      const ex = deg(Math.atan((T * 0.5144 * rad(3)) / 9.81));
      steps.push('Bank ≈ TAS ÷ 10 + 7 = ' + T / 10 + ' + 7 = ' + B(fmt(rl, 0)) + '°');
      return Object.assign({ q: acTag(c) + 'Rate-one turn at ' + B(T + ' kt') + '.<br>Bank angle (°)?', unit: '°', steps }, band(ex, rl, 0.03, 2));
    }
    const a = c.diff === 0 ? pick([90, 180, 270, 360]) : 15 * ri(2, 24), s = a / 3;
    steps.push('Rate one = 3°/s → ' + a + ' ÷ 3 = ' + B(fmt(s, 0)) + ' s');
    return Object.assign({ q: 'Rate-one turn through ' + B(a + '°') + '.<br>Time (s)?', unit: 's', steps }, exact(s, 1));
  }

  function gAlt(c) {
    const t = pick(['fl', 'wrong', 'diff']), steps = [];
    if (t === 'diff') {
      const d = ri(2, 25), ex = d * 27.3, rl = d * 28;
      steps.push('1 hPa ≈ 28 ft (27–30) → ' + d + ' × 28 = ' + B(rl) + ' ft');
      return Object.assign({ q: B(d + ' hPa') + ' of pressure difference ≈ ? ft', unit: 'ft', steps }, band(ex, d * 30, 0.02, 10));
    }
    const qnh = 1013 + (Math.random() < 0.5 ? -1 : 1) * ri(3, 25);
    if (t === 'fl') {
      const fl = 5 * ri(6, 20), alt = fl * 100 + (qnh - 1013) * 28;
      steps.push('Altitude = FL × 100 + (QNH − 1013) × 28');
      steps.push(fl * 100 + ' ' + (qnh >= 1013 ? '+' : '−') + ' ' + Math.abs(qnh - 1013) + ' × 28 = ' + B(alt) + ' ft');
      const o = band(fl * 100 + (qnh - 1013) * 27, fl * 100 + (qnh - 1013) * 30, 0, 20); o.ans = alt;
      return Object.assign({ q: B('FL ' + String(fl).padStart(3, '0')) + ', QNH ' + B(qnh + ' hPa') + '.<br>Altitude (ft)?', unit: 'ft', steps }, o);
    }
    const ind = 500 * ri(3, 12), set = Math.random() < 0.5 ? 1013 : qnh + (Math.random() < 0.5 ? -1 : 1) * ri(5, 15);
    const tru = ind + (qnh - set) * 28;
    steps.push('True ≈ indicated + (actual QNH − setting) × 28');
    steps.push(ind + ' + (' + qnh + ' − ' + set + ') × 28 = ' + B(tru) + ' ft' + (qnh < set ? ' — high to low, look out below!' : ''));
    const o = band(ind + (qnh - set) * 27, ind + (qnh - set) * 30, 0, 20); o.ans = tru;
    return Object.assign({ q: 'Altimeter set to ' + B(set + ' hPa') + ', actual QNH ' + B(qnh + ' hPa') + ', indicating ' + B(ind + ' ft') + '.<br>True altitude (ft)?', unit: 'ft', steps }, o);
  }

  const TOPICS = [
    { id: 'tables', name: 'Times tables', group: 'Basic', gen: gTables, tip: '×4 double twice · ×5 = ×10 ÷ 2 · ×6 = ×5 + n · ×7 = ×5 + ×2 · ×8 double 3× · ×9 = ×10 − n · ×12 = ×10 + ×2.' },
    { id: 'add', name: 'Addition', group: 'Basic', gen: gAdd, tip: 'Add left to right, or round one number and compensate (e.g. + 298 = + 300 − 2).' },
    { id: 'sub', name: 'Subtraction', group: 'Basic', gen: gSub, tip: 'Round and compensate. 1000 − x: every digit to 9, the last one to 10.' },
    { id: 'mul', name: 'Multiplication', group: 'Basic', gen: gMul, tip: '×11 spread digits · ×5 = ×10÷2 · ×9 = ×10−n · ×25 = ×100÷4 · n5² = n(n+1)|25 · (a−b)(a+b) = a²−b².' },
    { id: 'div', name: 'Division', group: 'Basic', gen: gDiv, tip: '÷5 = ×2÷10 · ÷25 = ×4÷100 · ÷4/÷8 halve twice/3× · ÷6 = ÷2÷3 · ÷1.5 = ÷3×2 · split into easy multiples.' },
    { id: 'pct', name: 'Percentages & factors', group: 'Basic', gen: gPct, tip: '10 % = ÷10 · 5 % = half of 10 % · 15 % = 10 % + 5 % · 25 % = ÷4 · ×0.8 = −20 % · ÷0.8 = +25 %.' },
    { id: 'time', name: 'Time (min ↔ h, ETA)', group: 'Basic', gen: gTime, tip: '6 min = 0.1 h · 15 = 0.25 · 20 = 0.33 · 40 = 0.67 · 45 = 0.75. For ETA add hours, then minutes.' },
    { id: 'conv', name: 'Unit conversions', group: 'Aviation', gen: gConv, tip: 'USG→L ×4−5 % · lb→kg ÷2−10 % · ft→m ×3÷10 · NM→km ×2−10 % · kt→m/s ÷2 · AVGAS L→kg ×0.7.' },
    { id: 'tsd', name: 'Time / speed / distance', group: 'Aviation', gen: gTsd, tip: 'Fb = 60 ÷ speed (min per NM). Time = distance × Fb. Distance = speed ÷ 60 × minutes.' },
    { id: 'fuel', name: 'Fuel planning', group: 'Aviation', gen: gFuel, tip: 'Fuel = flow × time (6 min = 0.1 h). Holding time = (on board − alternate − final reserve) ÷ flow.' },
    { id: 'tas', name: 'IAS → TAS, ISA', group: 'Aviation', gen: gTas, tip: 'TAS: +1 % per 600 ft, ±1 % per 5 °C from ISA. ISA = 15 − 2 °C per 1000 ft.' },
    { id: 'descent', name: 'Descent, slopes, 3° path', group: 'Aviation', gen: gDescent, tip: 'Vz = P(%) × GS (3° ≈ 5 %) · TOD = ΔFL ÷ 3 · height on 3° = 300 × NM · °→% ×1.7 · %→° ×0.6.' },
    { id: 'r160', name: '1 in 60 rule', group: 'Aviation', gen: g160, tip: 'Error (°) = XTE × 60 ÷ distance flown. Correction = drift + closing angle (halfway: 2 × drift).' },
    { id: 'hdgmath', name: 'Heading arithmetic', group: 'Aviation', gen: gHdg, tip: 'Reciprocal ± 180 (trick: ± 200 ∓ 20) · runway ± 18 · past 360 subtract 360, below 0 add 360 · variation: east is least, west is best.' },
    { id: 'windclock', name: 'Wind — clock method', group: 'Aviation', gen: gWindClock, tip: 'Crosswind: 15° = 1/4, 30° = 1/2, 45° = 3/4, 60°+ = all. Headwind: same with (90° − angle).' },
    { id: 'windthirds', name: 'Wind — thirds method', group: 'Aviation', gen: gWindThirds, tip: '0–30°: cross 1/3, eff. 3/3 · 30–60°: 2/3 & 2/3 · 60–90°: 3/3 & 1/3. Behind the wing → tailwind.' },
    { id: 'drift', name: 'Drift', group: 'Aviation', gen: gDrift, tip: 'Max drift = wind × Fb. Then × the clock fraction for the wind angle.' },
    { id: 'turn', name: 'Rate-one turns', group: 'Aviation', gen: gTurn, tip: 'Bank ≈ TAS ÷ 10 + 7. Rate one = 3°/s → 360° in 2 min.' },
    { id: 'alt', name: 'QNH & altimetry', group: 'Aviation', gen: gAlt, tip: '1 hPa ≈ 28 ft. Altitude = FL×100 + (QNH − 1013) × 28. High to low, look out below.' },
    { id: 'petpnr', name: 'PET & PNR', group: 'Planning', gen: gPetPnr, tip: 'GS = TAS ± wind · PET = D × GSr ÷ (GSo + GSr) · PNR time = endurance × GSr ÷ (GSo + GSr), PNR distance = time × GSo · GSo + GSr = 2 × TAS.' },
    { id: 'range', name: 'Endurance, range & fuel', group: 'Planning', gen: gRange, tip: 'Endurance (h) = usable fuel ÷ FF · range (NM) = endurance × GS · fuel required = (flight time + reserve) × FF.' },
    { id: 'density', name: 'Pressure & density altitude', group: 'Planning', gen: gDensity, tip: 'ZP = elevation + (1013 − QNH) × 30 · ISA = 15 − 2 °C/1000 ft · Zd = ZP + 120 × (OAT − ISA).' },
    { id: 'glide', name: 'Glide', group: 'Planning', gen: gGlide, tip: 'Glide ratio = distance ÷ height (same units) · glide distance (NM) = height (ft) × ratio ÷ 6000 · height = NM × 6000 ÷ ratio.' },
  ];

  function generate(topicId, ctx) {
    const t = TOPICS.find((x) => x.id === topicId);
    const o = t.gen(ctx);
    o.topic = t.id; o.topicName = t.name;
    return o;
  }

  // Wider accepted range for aviation / planning answers.
  // level: 'precise' (unchanged), 'relaxed' (default) or 'wide' (twice relaxed).
  const MARGIN = {            // [relative, absolute] per unit, for 'relaxed'
    'kt': [0.07, 5], 'min': [0.08, 3], 'NM': [0.08, 2], 'ft': [0.08, 100], 'ft/min': [0.08, 50],
    '°': [0, 3], '°C': [0, 2], 'h': [0.08, 0.1], 's': [0.08, 5], '%': [0.08, 0.5], 'min/NM': [0.05, 0.05],
    'hPa': [0.08, 1], '': [0.08, 0.5],
  };
  function widen(o, level) {
    if (!o || o.strict || level === 'precise') return o;
    const k = level === 'wide' ? 2 : 1;
    const [rel, abs] = MARGIN[o.unit] || [0.08, 1];
    const pad = Math.max(Math.abs(o.ans) * rel * k, abs * k);
    if (o.angle) { const tol = Math.max(o.hi - o.ans, pad); o.lo = o.ans - tol; o.hi = o.ans + tol; return o; }
    o.lo = Math.min(o.lo, o.ans - pad); o.hi = Math.max(o.hi, o.ans + pad);
    if (o.rule !== undefined) { o.lo = Math.min(o.lo, o.rule - pad); o.hi = Math.max(o.hi, o.rule + pad); }
    if (o.lo < 0 && o.ans >= 0 && ['kt', 'min', 'NM', 'h', 's', 'L', 'USG', 'kg', 'lb'].includes(o.unit)) o.lo = 0;
    return o;
  }

  function check(o, raw) {
    if (raw === '' || raw === null || raw === undefined) return false;
    const v = parseFloat(String(raw).replace(',', '.'));
    if (!isFinite(v)) return false;
    if (o.angle) {
      const d = Math.abs((((v - o.ans) % 360) + 540) % 360 - 180);
      return d <= (o.hi - o.ans);
    }
    return v >= o.lo && v <= o.hi;
  }

  g.PMM = { TOPICS, generate, check, widen, fmt, hdg };
})(typeof window !== 'undefined' ? window : globalThis);
