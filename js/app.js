(() => {
const motion = document.getElementById('less-motion');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let RM = preference.matches;
function syncMotion() {
  RM = preference.matches || motion.checked;
  motion.disabled = preference.matches;
  document.documentElement.classList.toggle('still', RM);
}
motion.checked = RM;
syncMotion();
motion.addEventListener('change', syncMotion);
preference.addEventListener('change', () => { motion.checked = preference.matches; syncMotion(); });
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sleep = ms => new Promise(r => setTimeout(r, RM ? 0 : ms));
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

/* ---------- highlighting ---------- */
const KW = new Set(('abstract as async await base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof stackalloc static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using var virtual void volatile while record init required with when and or not get set value partial field extension yield nameof').split(' '));
function hl(src) {
  const re = /(\/\/[^\n]*)|(\$+"""[\s\S]*?"""|"""[\s\S]*?"""|[$@]{0,2}"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)')|(\[[A-Z]\w*(?:\((?:[^()]|\([^()]*\))*\))?\])|\b(\d[\d_]*(?:\.\d+)?[mMfFdDLuU]?)\b|\b([A-Za-z_]\w*)\b/g;
  let out = '', last = 0, m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    const [t, com, str, attr, num, id] = m;
    if (com) out += `<span class="t-com">${esc(t)}</span>`;
    else if (str) out += `<span class="t-str">${esc(t)}</span>`;
    else if (attr) out += `<span class="t-attr">${esc(t)}</span>`;
    else if (num) out += `<span class="t-num">${t}</span>`;
    else if (KW.has(id)) out += `<span class="t-kw">${t}</span>`;
    else if (/^[A-Z]/.test(id)) out += `<span class="t-type">${t}</span>`;
    else out += t;
    last = re.lastIndex;
  }
  return out + esc(src.slice(last));
}
function hlXml(src) {
  return esc(src)
    .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="t-com">$1</span>')
    .replace(/(&lt;\/?)([\w.]+)/g, '$1<span class="t-type">$2</span>')
    .replace(/("[^"\n]*")/g, '<span class="t-str">$1</span>');
}
$$('code.cs').forEach(c => { c.innerHTML = hl(c.textContent); });
$$('code.xml').forEach(c => { c.innerHTML = hlXml(c.textContent); });
function hlSql(src) {
  const re = /(--[^\n]*)|(N?'(?:[^']|'')*')|\b(SELECT|FROM|WHERE|EXEC|EXECUTE|AND|OR|INSERT|INTO|VALUES|UPDATE|SET|DELETE|DROP|TABLE|AS|DECLARE|BEGIN|END)\b|\b(varchar|nvarchar|int|decimal|bit|date)\b|(@\w+)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    const [t, com, str, kw, type] = m;
    const cls = com ? 't-com' : str ? 't-str' : kw ? 't-kw' : type ? 't-type' : 't-attr';
    out += `<span class="${cls}">${esc(t)}</span>`;
    last = re.lastIndex;
  }
  return out + esc(src.slice(last));
}
$$('code.sql').forEach(c => { c.innerHTML = hlSql(c.textContent); });
// VB.NET: ' comments, "" escapes, case-insensitive keywords
const VBKW = new Set(('addhandler addressof and andalso as async await boolean byref byte byval call case catch cbool cdec cint class const cstr ctype date decimal declare dim directcast do double each else elseif end enum erase error event exit false finally for friend function get gettype global handles if implements imports in inherits integer interface is isnot let lib like long loop me mod module mustinherit mustoverride mybase myclass namespace narrowing new next not nothing notinheritable notoverridable object of on option optional or orelse overloads overridable overrides paramarray partial private property protected public raiseevent readonly redim removehandler resume return select set shadows shared short single static step stop strict string structure sub synclock then throw to true try trycast typeof until using when while widening with withevents writeonly xor yield').split(' '));
function hlVb(src) {
  const re = /('[^\n]*|\bREM\b[^\n]*)|("(?:[^"\n]|"")*"c?)|(&lt;|<)([A-Z]\w*(?:\((?:[^()]|\([^()]*\))*\))?)(>)|\b(\d[\d_]*(?:\.\d+)?[DRSIL@!#%&]?)\b|\b([A-Za-z_]\w*)\b/g;
  let out = '', last = 0, m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    const [t, com, str, , attr, , num, id] = m;
    if (com) out += `<span class="t-com">${esc(t)}</span>`;
    else if (str) out += `<span class="t-str">${esc(t)}</span>`;
    else if (attr) out += `<span class="t-attr">${esc(t)}</span>`;
    else if (num) out += `<span class="t-num">${t}</span>`;
    else if (VBKW.has(id.toLowerCase())) out += `<span class="t-kw">${t}</span>`;
    else out += t;
    last = re.lastIndex;
  }
  return out + esc(src.slice(last));
}
$$('code.vb').forEach(c => { c.innerHTML = hlVb(c.textContent); });

/* ---------- copy buttons ---------- */
function selectNode(el) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
function copyText(text, btn, node) {
  const label = btn.textContent;
  const done = ok => { btn.textContent = ok ? 'Copied' : 'Press Ctrl+C'; setTimeout(() => { btn.textContent = label; }, 1600); };
  const fail = () => { if (node) selectNode(node); done(false); };
  try { navigator.clipboard.writeText(text).then(() => done(true), fail); } catch (e) { fail(); }
}
$$('pre').forEach(pre => {
  let wrap = pre.parentElement;
  if (!wrap.classList.contains('codewrap')) { wrap = document.createElement('div'); wrap.className = 'codewrap'; pre.replaceWith(wrap); wrap.appendChild(pre); }
  const b = document.createElement('button'); b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy';
  b.addEventListener('click', () => { const code = pre.querySelector('code'); copyText(code.textContent, b, code); });
  wrap.appendChild(b);
});

/* segmented control helper */
function seg(root, attr, onPick) {
  const btns = $$('.seg button', root).filter(b => b.dataset[attr] !== undefined);
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    onPick(b.dataset[attr]);
  }));
  const on = btns.find(b => b.getAttribute('aria-pressed') === 'true');
  return on ? on.dataset[attr] : null;
}

/* ---------- switch machine ---------- */
(() => {
  const amt = $('#sw-amt'), out = $('#sw-amt-out'), type = $('#sw-type'), nul = $('#sw-null'), res = $('#sw-res');
  const arms = $$('#v-switch .arm');
  const tests = [l => l && l.amount > 1000000 && l.type === 'Commercial', l => l && l.type === 'Home', l => l === null, () => true];
  const results = ['0.015m', '0.01m', 'ArgumentNullException', '0.02m'];
  let run = 0;
  async function evaluate(instant) {
    const id = ++run;
    amt.disabled = type.disabled = nul.checked;
    out.textContent = '$' + Number(amt.value).toLocaleString('en-AU');
    const loan = nul.checked ? null : { amount: +amt.value, type: type.value };
    arms.forEach(a => { a.className = 'arm'; $('.st', a).textContent = ''; });
    res.textContent = '…'; res.className = '';
    for (let i = 0; i < arms.length; i++) {
      const a = arms[i];
      if (!instant) { a.classList.add('checking'); $('.st', a).textContent = 'checking'; await sleep(360); if (id !== run) return; a.classList.remove('checking'); }
      if (tests[i](loan)) {
        a.classList.add('hit'); if (i === 2) a.classList.add('throw');
        $('.st', a).textContent = 'match';
        res.textContent = i === 2 ? 'throws ' + results[i] : results[i];
        res.className = i === 2 ? 'bad' : 'good';
        return;
      }
      a.classList.add('miss'); $('.st', a).textContent = 'no match';
    }
  }
  amt.addEventListener('input', () => evaluate(true));
  amt.addEventListener('change', () => evaluate(false));
  type.addEventListener('change', () => evaluate(false));
  nul.addEventListener('change', () => evaluate(false));
  $('#sw-run').addEventListener('click', () => evaluate(false));
  evaluate(true);
})();

/* ---------- record vs class equality ---------- */
(() => {
  const stage = $('#eq-stage'), cap = $('#eq-cap');
  function render(k) {
    const rec = k === 'record';
    stage.innerHTML = `
      <div class="heap">
        <div class="obj pop"><span class="who">a</span><span class="addr">heap 0x1A40</span>Name = "Ana"<br>Dob = 1990-05-02</div>
        <div class="obj pop" style="animation-delay:.08s"><span class="who">b</span><span class="addr">heap 0x2F18</span>Name = "Ana"<br>Dob = 1990-05-02</div>
      </div>
      <div class="verdict"><span>a == b</span><span class="pill ${rec ? 'good' : 'bad'} pop" style="animation-delay:.2s">${rec ? 'true' : 'false'}</span><span class="stat">${rec ? 'compares every property value' : 'compares addresses: 0x1A40 ≠ 0x2F18'}</span></div>
      ${rec ? `<div class="with-row">
        <div class="obj"><span class="who">a</span>Name = "Ana"<br>Dob = 1990-05-02</div>
        <span class="arrow">a with { Name = "Ben" } →</span>
        <div class="obj pop" style="animation-delay:.32s"><span class="who">c</span><span class="addr">new object</span>Name = <span class="chg">"Ben"</span><br>Dob = 1990-05-02</div>
      </div>` : `<div class="verdict"><span class="stat">A plain class has no <code>with</code>. You would write a copy method or constructor by hand, and override Equals and GetHashCode yourself.</span></div>`}`;
    cap.innerHTML = rec
      ? 'Records compare by value, so two separately created objects with the same data are equal. <code>with</code> copies the object and changes only the listed properties; <code>a</code> is untouched.'
      : 'Classes compare by reference by default. Two objects holding identical data are still different objects.';
  }
  render(seg($('#v-eq'), 'k', render));
})();

/* ---------- spread ---------- */
(() => {
  const out = $('#spread-out');
  const items = [['1', 'c1'], ['2', 'c1'], ['3', 'c1'], ['4', 'c2'], ['5', 'c2'], ['99', 'c3']];
  function render(anim) {
    out.innerHTML = items.map(([v, c], i) => `<i class="chip ${c}${anim ? ' pop' : ''}" style="animation-delay:${i * 0.14}s">${v}</i>`).join('');
  }
  $('#spread-play').addEventListener('click', () => render(true));
  render(false);
})();

/* ---------- multiple enumeration ---------- */
(() => {
  const db = $('#en-db'), list = $('#en-list'), c1 = $('#en-c1'), c2 = $('#en-c2'), hits = $('#en-hits'), code = $('#en-code');
  const CODE = {
    lazy: `IEnumerable<Loan> open = db.Loans.Where(l => l.IsOpen);\nvar n = open.Count();          // runs the query\nforeach (var l in open) { }    // runs it again`,
    list: `List<Loan> open = db.Loans.Where(l => l.IsOpen).ToList();   // runs once\nvar n = open.Count;\nforeach (var l in open) { }`
  };
  let mode = 'lazy', run = 0;
  const flash = async (el, cls) => { el.classList.add(cls); await sleep(420); el.classList.remove(cls); };
  function rest() {
    list.classList.toggle('off', mode === 'lazy');
    hits.textContent = mode === 'lazy' ? '2' : '1';
    code.innerHTML = hl(CODE[mode]);
  }
  async function play() {
    const id = ++run; let n = 0; hits.textContent = '0';
    if (mode === 'lazy') {
      for (const c of [c1, c2]) {
        if (id !== run) return;
        hits.textContent = ++n;
        await Promise.all([flash(db, 'ping'), sleep(200).then(() => flash(c, 'recv'))]);
      }
    } else {
      hits.textContent = ++n;
      await Promise.all([flash(db, 'ping'), sleep(200).then(() => flash(list, 'recv'))]);
      for (const c of [c1, c2]) { if (id !== run) return; await flash(c, 'recv'); }
    }
  }
  mode = seg($('#v-enum'), 'm', m => { mode = m; run++; rest(); });
  $('#enum-run').addEventListener('click', play);
  rest();
})();

/* ---------- chunk ---------- */
(() => {
  const box = $('#chunks'), n = $('#chunk-n'), o = $('#chunk-out');
  function render() {
    const size = +n.value; o.textContent = size;
    const all = Array.from({ length: 11 }, (_, i) => i + 1); let html = '';
    for (let i = 0; i < all.length; i += size) {
      const part = all.slice(i, i + size);
      html += `<div class="chunkbox pop${part.length < size ? ' short' : ''}" style="animation-delay:${i / size * 0.07}s">${part.map(v => `<span class="dotn">${v}</span>`).join('')}</div>`;
    }
    box.innerHTML = html;
  }
  n.addEventListener('input', render); render();
})();

/* ---------- async timeline ---------- */
(() => {
  const T = [['GetApplicantAsync', 300], ['GetLiabilitiesAsync', 500], ['GetValuationAsync', 400]];
  const MAX = 1200, SLOW = 1.6;
  const CODE = {
    seq: `var applicant   = await GetApplicantAsync(id, ct);\nvar liabilities = await GetLiabilitiesAsync(id, ct);\nvar valuation   = await GetValuationAsync(id, ct);`,
    all: `var applicantT   = GetApplicantAsync(id, ct);     // all three start now\nvar liabilitiesT = GetLiabilitiesAsync(id, ct);\nvar valuationT   = GetValuationAsync(id, ct);\nawait Task.WhenAll(applicantT, liabilitiesT, valuationT);\nvar applicant = await applicantT;                 // already complete`,
    thr: `await Parallel.ForEachAsync(calls,\n    new ParallelOptions { MaxDegreeOfParallelism = 2, CancellationToken = ct },\n    async (call, token) => await call(token));`
  };
  function plan(mode) {
    if (mode === 'seq') { let t = 0; return T.map(([n, d]) => { const s = t; t += d; return { n, d, s }; }); }
    if (mode === 'all') return T.map(([n, d]) => ({ n, d, s: 0 }));
    const slots = [0, 0];
    return T.map(([n, d]) => { slots.sort((a, b) => a - b); const s = slots[0]; slots[0] = s + d; return { n, d, s }; });
  }
  const tl = $('#tl'), clock = $('#tl-clock'), totalEl = $('#tl-total'), code = $('#tl-code');
  let mode = 'seq', raf = 0;
  function render() {
    const p = plan(mode), total = Math.max(...p.map(x => x.s + x.d));
    tl.innerHTML = p.map(x => `
      <div class="tl-name">${x.n}<small>${x.d} ms</small></div>
      <div class="tl-track"><div class="tl-bar" style="left:${x.s / MAX * 100}%;width:${x.d / MAX * 100}%"><i class="tl-fill"></i></div><i class="tl-end" style="left:${total / MAX * 100}%"></i></div>`).join('') +
      `<div></div><div class="tl-axis">${[0, 300, 600, 900, 1200].map(v => `<span style="left:${v / MAX * 100}%">${v} ms</span>`).join('')}</div>`;
    totalEl.textContent = total + ' ms'; clock.textContent = total + ' ms';
    code.innerHTML = hl(CODE[mode]);
    return { p, total };
  }
  function play() {
    const { p, total } = render();
    cancelAnimationFrame(raf);
    if (RM) return;
    const fills = $$('.tl-fill', tl), ends = $$('.tl-end', tl);
    fills.forEach((f, i) => { f.style.transition = 'none'; f.style.transform = 'scaleX(0)'; });
    ends.forEach(e => { e.style.transition = 'none'; e.style.opacity = '0'; });
    tl.offsetWidth;
    fills.forEach((f, i) => { f.style.transition = `transform ${p[i].d * SLOW}ms linear ${p[i].s * SLOW}ms`; f.style.transform = 'scaleX(1)'; });
    ends.forEach(e => { e.style.transition = `opacity .2s ${total * SLOW}ms`; e.style.opacity = '1'; });
    const t0 = performance.now();
    const step = now => {
      const ms = Math.min(total, Math.round((now - t0) / SLOW));
      clock.textContent = ms + ' ms';
      if (ms < total) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  mode = seg($('#v-tl'), 'm', m => { mode = m; play(); });
  $('#tl-play').addEventListener('click', play);
  render();
})();

/* ---------- DI lifetimes ---------- */
(() => {
  const M = {
    singleton: { rows: ['OrderService → IRateCache', 'AuditService → IRateCache'], ids: [[1, 1], [1, 1]], cap: 'Singleton: one instance for the whole app, shared by every request. It must be thread-safe and must not hold scoped services.' },
    scoped: { rows: ['OrderService → AppDbContext', 'AuditService → AppDbContext'], ids: [[1, 1], [2, 2]], cap: 'Scoped: one instance per request, shared inside that request. DbContext belongs here.' },
    transient: { rows: ['OrderService → IFeeCalculator', 'AuditService → IFeeCalculator'], ids: [[1, 2], [3, 4]], cap: 'Transient: a new instance every time it is resolved. Fine for light, stateless services.' },
    captive: { rows: ['RateCache (singleton) → AppDbContext', 'RateCache (singleton) → AppDbContext'], ids: [[1, 1], [1, 1]], bad: true, cap: 'Captive dependency: the singleton grabbed one DbContext and keeps it for the life of the app. Every request now shares it, sees stale tracked data, and two requests at once can corrupt it because DbContext is not thread-safe. ValidateScopes and ValidateOnBuild report this at startup.' }
  };
  const root = $('#di'), cap = $('#di-cap');
  function render(m) {
    const d = M[m];
    root.className = 'di' + (d.bad ? ' bad' : '');
    root.innerHTML = [0, 1].map(r => `<div class="di-req"><h5>Request ${r + 1}</h5>${d.rows.map((row, i) => {
      const id = d.ids[r][i];
      return `<div class="di-row"><span>${row}</span><i class="chip c${id} pop" style="animation-delay:${(r * 2 + i) * 0.1}s">#${id}</i></div>`;
    }).join('')}</div>`).join('');
    cap.textContent = d.cap;
  }
  render(seg($('#v-di'), 'm', render));
})();

/* ---------- sockets ---------- */
(() => {
  const L = $('#sk-l'), R = $('#sk-r'), lc = $('#sk-lc');
  let run = 0;
  async function send(instant) {
    const id = ++run;
    L.innerHTML = ''; R.innerHTML = '<i class="sock pooled"></i><i class="sock pooled"></i>'; lc.textContent = '0';
    for (let i = 0; i < 24; i++) {
      if (id !== run) return;
      const s = document.createElement('i'); s.className = 'sock tw' + (instant ? '' : ' pop'); L.appendChild(s); lc.textContent = i + 1;
      if (!instant) { const r = R.children[i % 2]; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); await sleep(110); }
    }
  }
  $('#sk-run').addEventListener('click', () => send(false));
  send(true);
})();

/* ---------- span ---------- */
(() => {
  const INPUT = '  2026-11-30  ';
  const STEPS = [{ lab: 'input', s: 0, l: 14 }, { lab: 'Trim()', s: 2, l: 10 }, { lab: 'Trim → [..4]', s: 2, l: 4 }];
  const CODE = {
    str: `string t    = input.Trim();        // new string, 10 chars\nstring year = t.Substring(0, 4);   // new string, 4 chars\nint.TryParse(year, out var y);     // y = 2026`,
    span: `ReadOnlySpan<char> t = input.AsSpan().Trim();   // a view, no copy\nint.TryParse(t[..4], out var y);                // still no copy, y = 2026`
  };
  const mem = $('#mem'), stepEl = $('#span-step'), allocEl = $('#span-alloc'), code = $('#span-code');
  let mode = 'str', run = 0;
  const cells = (str, extra = '') => `<div class="cells ${extra}">${[...str].map(ch => `<span class="cell${ch === ' ' ? ' sp' : ''}">${ch === ' ' ? '·' : ch}</span>`).join('')}`;
  function render(step, anim) {
    const st = STEPS[step];
    stepEl.textContent = st.lab;
    code.innerHTML = hl(CODE[mode]);
    if (mode === 'str') {
      let html = `<div class="mrow"><span class="mlab">input · original string</span>${cells(INPUT)}</div></div>`;
      for (let i = 1; i <= step; i++) {
        const s = STEPS[i]; const text = INPUT.substr(s.s, s.l);
        html += `<div class="mrow${anim && i === step ? ' pop' : ''}"><span class="mlab">new string #${i} · ${s.l} chars · ${s.lab.replace('Trim → ', 'Substring ')}</span>${cells(text, 'copy')}</div></div>`;
      }
      mem.innerHTML = html; allocEl.textContent = step;
    } else {
      if (!$('.win', mem)) mem.innerHTML = `<div class="mrow"><span class="mlab">input · original string, the span is the outlined window</span>${cells(INPUT)}<i class="win"></i></div></div>`;
      const w = $('.win', mem);
      w.style.left = `calc(${st.s / 14 * 100}% - 2px)`; w.style.width = `calc(${st.l / 14 * 100}% + 2px)`;
      allocEl.textContent = '0';
    }
  }
  async function play() {
    const id = ++run;
    if (mode === 'span') mem.innerHTML = '';
    for (let i = 0; i < STEPS.length; i++) { if (id !== run) return; render(i, true); await sleep(900); }
  }
  mode = seg($('#v-span'), 'm', m => { mode = m; run++; mem.innerHTML = ''; render(2, true); });
  $('#span-play').addEventListener('click', play);
  render(2, false);
})();

/* ---------- channels ---------- */
(() => {
  const CAP = 5;
  const qEl = $('#ch-q'), ps = $('#ch-ps'), cs = $('#ch-cs'), pn = $('#ch-pn'), cn = $('#ch-cn');
  const pr = $('#ch-pr'), cr = $('#ch-cr'), pro = $('#ch-pro'), cro = $('#ch-cro'), btn = $('#ch-play');
  let q = [1, 2, 3], next = 4, produced = 3, consumed = 0, pAcc = 0, cAcc = 0, pState = 'w', cState = 'r', playing = false, last = 0, visible = false, userPaused = false;
  function draw() {
    qEl.innerHTML = Array.from({ length: CAP }, (_, i) => q[i] !== undefined ? `<div class="slot full">#${q[i]}</div>` : '<div class="slot"></div>').join('') + `<div class="q-cap">channel · ${q.length}/${CAP}</div>`;
    ps.textContent = pState === 'w' ? 'writing' : 'waiting: full'; ps.className = 'pill ' + (pState === 'w' ? 'good' : 'warn');
    cs.textContent = cState === 'r' ? 'reading' : 'waiting: empty'; cs.className = 'pill ' + (cState === 'r' ? 'good' : 'warn');
    pn.textContent = produced; cn.textContent = consumed;
  }
  function tick(now) {
    if (!playing) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    pAcc += dt * +pr.value; cAcc += dt * +cr.value;
    if (pAcc >= 1) { if (q.length < CAP) { q.push(next++); produced++; pAcc -= 1; pState = 'w'; } else { pAcc = 1; pState = 'f'; } }
    if (cAcc >= 1) { if (q.length) { q.shift(); consumed++; cAcc -= 1; cState = 'r'; } else { cAcc = 1; cState = 'e'; } }
    draw(); requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    if (on === playing) return;
    playing = on; btn.textContent = on ? 'Pause' : 'Play';
    if (on) { last = performance.now(); requestAnimationFrame(tick); }
  }
  btn.addEventListener('click', () => { userPaused = playing; setPlaying(!playing); });
  pr.addEventListener('input', () => pro.textContent = pr.value);
  cr.addEventListener('input', () => cro.textContent = cr.value);
  motion.addEventListener('change', () => { if (RM) setPlaying(false); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (!RM && !userPaused) setPlaying(visible); }), { threshold: 0.3 }).observe($('#v-ch'));
  }
  draw();
})();

/* ---------- EF ExecuteUpdate ---------- */
(() => {
  const wire = $('#ef-wire'), log = $('#ef-log'), rowsEl = $('#ef-rows'), tripsEl = $('#ef-trips');
  const LOG = {
    track: [['out', 'SELECT [l].[Id], [l].[ProductId], [l].[Rate], … FROM [Loans] AS [l] WHERE [l].[ProductId] = 7'], ['in', '6 rows materialised and tracked'], ['out', 'UPDATE [Loans] SET [Rate] = @p0 WHERE [Id] = @p1;   × 6, sent as one batch'], ['in', '6 rows affected']],
    exec: [['out', 'UPDATE [l] SET [l].[Rate] = [l].[Rate] + 0.25 FROM [Loans] AS [l] WHERE [l].[ProductId] = 7'], ['in', '6 rows affected']]
  };
  let mode = 'track', run = 0;
  const line = ([dir, text]) => `<div class="${dir}">${dir === 'out' ? '→ ' : '← '}${esc(text)}</div>`;
  function rest() {
    log.innerHTML = LOG[mode].map(line).join('');
    rowsEl.textContent = mode === 'track' ? '6' : '0'; tripsEl.textContent = mode === 'track' ? '2' : '1';
  }
  function packet(label, dir, cls) {
    if (RM) return Promise.resolve();
    return new Promise(res => {
      const p = document.createElement('span'); p.className = 'pkt ' + (cls || ''); p.textContent = label;
      p.style.left = dir > 0 ? '0%' : '100%'; p.style.transform = dir > 0 ? 'translateX(0)' : 'translateX(-100%)';
      wire.appendChild(p); p.getBoundingClientRect();
      p.style.left = dir > 0 ? '100%' : '0%'; p.style.transform = dir > 0 ? 'translateX(-100%)' : 'translateX(0)';
      setTimeout(() => { p.remove(); res(); }, 720);
    });
  }
  async function play() {
    const id = ++run; log.innerHTML = ''; rowsEl.textContent = '0'; tripsEl.textContent = '0'; wire.innerHTML = '';
    const L = LOG[mode];
    if (mode === 'track') {
      tripsEl.textContent = '1'; log.insertAdjacentHTML('beforeend', line(L[0])); await packet('SELECT', 1);
      if (id !== run) return;
      for (let i = 0; i < 6; i++) { packet('', -1, 'row'); await sleep(110); if (id !== run) return; rowsEl.textContent = i + 1; }
      await sleep(600); if (id !== run) return; log.insertAdjacentHTML('beforeend', line(L[1]));
      await sleep(300); if (id !== run) return;
      tripsEl.textContent = '2'; log.insertAdjacentHTML('beforeend', line(L[2])); await packet('UPDATE ×6', 1);
      if (id !== run) return; await packet('6 affected', -1); log.insertAdjacentHTML('beforeend', line(L[3]));
    } else {
      tripsEl.textContent = '1'; log.insertAdjacentHTML('beforeend', line(L[0])); await packet('UPDATE … + 0.25', 1);
      if (id !== run) return; await packet('6 affected', -1); log.insertAdjacentHTML('beforeend', line(L[1]));
    }
  }
  mode = seg($('#v-ef'), 'm', m => { mode = m; run++; wire.innerHTML = ''; rest(); });
  $('#ef-play').addEventListener('click', play);
  rest();
})();

/* ---------- split query ---------- */
(() => {
  const A = ['Ana Lee', 'Ben Cruz', 'Cy Park'], S = ['12 King St', '4 Bay Rd', '9 Hill Ave', '31 Park Ln'];
  const LOAN = 'Loan 1042 · $650,000';
  const rs = $('#rs'), cap = $('#rs-cap');
  function render(m) {
    let html = '', k = 0;
    const d = () => `style="animation-delay:${(k++) * 0.04}s"`;
    if (m === 'single') {
      html = `<h6>Query 1 · Loans JOIN Applicants JOIN Securities</h6><div class="rs-rows">`;
      A.forEach(a => S.forEach(s => { html += `<div class="rs-row pop" ${d()}><span class="${k > 1 ? 'dup' : ''}">${LOAN}</span><span>${a}</span><span>${s}</span></div>`; }));
      html += '</div>';
      cap.textContent = '1 query, 12 rows. The loan columns repeat 12 times (amber) and each applicant repeats 4 times. Add a third collection and it multiplies again.';
    } else {
      html = `<h6>Query 1 · Loans</h6><div class="rs-rows"><div class="rs-row one pop" ${d()}><span>${LOAN}</span></div></div>
        <h6>Query 2 · Applicants</h6><div class="rs-rows">${A.map(a => `<div class="rs-row one pop" ${d()}><span>${a}</span></div>`).join('')}</div>
        <h6>Query 3 · Securities</h6><div class="rs-rows">${S.map(s => `<div class="rs-row one pop" ${d()}><span>${s}</span></div>`).join('')}</div>`;
      cap.textContent = '3 queries, 8 rows, no duplication. The trade-off is extra round trips, and the queries can see different data if rows change between them.';
    }
    rs.innerHTML = html;
  }
  render(seg($('#v-split'), 'm', render));
})();

/* ---------- build tree ---------- */
(() => {
  const SETS = {
    build: ['net8.0', 'Nullable', 'WarningsAsErrors', 'Analyzers'],
    pkgs: ['EF Core 8.0.11', 'xunit 2.9.2'],
    edit: ['file-scoped namespaces', 'naming rules']
  };
  const projects = $$('#v-tree .inh');
  const btns = $$('#v-tree button.n');
  function render(p) {
    btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p ? 'true' : 'false'));
    projects.forEach((el, i) => {
      const list = p === 'pkgs' && i < 2 ? SETS.pkgs.slice(0, 1) : SETS[p];
      el.innerHTML = list.map((t, j) => `<i class="chip c${p === 'build' ? 1 : p === 'pkgs' ? 2 : 4} lit pop" style="animation-delay:${(i * 3 + j) * 0.05}s">${t}</i>`).join('');
    });
  }
  btns.forEach(b => b.addEventListener('click', () => render(b.dataset.p)));
  render('build');
})();

/* ---------- terminal ---------- */
(() => {
  const DATA = {
    day: [
      { c: 'dotnet watch run', w: 'Rebuild and hot-reload on every save.', o: ['dotnet watch: Hot reload enabled.', 'dotnet watch: Building...', 'Now listening on: https://localhost:5001', 'dotnet watch: File changed: Services/LoanService.cs', 'dotnet watch: Hot reload succeeded.'] },
      { c: 'dotnet build -bl', w: 'Build and write msbuild.binlog. Open it in MSBuild Structured Log Viewer to see why a build is slow or broken.', o: ['  Restore complete (0.6s)', '  Loans.Api succeeded (4.1s) → bin\\Debug\\net8.0\\Loans.Api.dll', 'Build succeeded in 5.2s'] },
      { c: 'dotnet test --filter "FullyQualifiedName~LoanTests&Category!=Slow"', w: 'Run a subset of tests by name, trait or category.', o: ['Passed!  - Failed: 0, Passed: 42, Skipped: 0, Total: 42, Duration: 1 s'] },
      { c: 'dotnet list package --vulnerable --include-transitive', w: 'Find packages with known vulnerabilities, including ones pulled in indirectly.', o: ["Project 'Loans.Api' has the following vulnerable packages", '   [net8.0]:', '   Transitive Package        Resolved   Severity', '   > System.Text.Json        8.0.0      High'] },
      { c: 'dotnet list package --outdated', w: 'Show packages with newer versions. Run separately from --vulnerable; the two flags can\u2019t be combined.', o: ['   Top-level Package                          Requested   Resolved   Latest', '   > Microsoft.EntityFrameworkCore.SqlServer  8.0.4       8.0.4      8.0.11'] },
      { c: 'dotnet format --verify-no-changes', w: 'Check formatting against .editorconfig without changing files. Fails CI when code needs formatting.', o: ['src\\Services\\LoanService.cs(14,1): error WHITESPACE: Fix whitespace formatting.', '(non-zero exit code: the CI step fails)'] },
      { c: 'dotnet user-secrets set "RateService:ApiKey" "<value>"', w: 'Keep dev secrets out of appsettings.json and source control. Run dotnet user-secrets init once per project.', o: ['Successfully saved RateService:ApiKey to the secret store.'] },
      { c: 'dotnet publish -c Release -r win-x64 --self-contained -p:PublishSingleFile=true', w: 'One .exe that runs without .NET installed on the target machine.', o: ['  Loans.Api -> bin\\Release\\net8.0\\win-x64\\publish\\'] },
      { c: 'dotnet nuget locals all --clear', w: 'Clear NuGet caches when restore keeps picking up a stale or broken package.', o: ['Clearing NuGet HTTP cache: …', 'Clearing NuGet global packages folder: …', 'Local resources cleared.'] },
      { c: 'dotnet run app.cs', w: '.NET 10: run a single .cs file with no project. Add #:package lines at the top to pull in NuGet packages.', o: ['Hello from a single file'] }
    ],
    diag: [
      { c: 'dotnet tool install -g dotnet-counters', w: 'Install once. Same for dotnet-trace, dotnet-dump and dotnet-gcdump. On a .NET 10+ SDK, dnx dotnet-counters runs it without installing.', o: ["Tool 'dotnet-counters' was successfully installed."] },
      { c: 'dotnet-counters ps', w: 'List running .NET processes and their PIDs.', o: ['  12345  Loans.Api   C:\\apps\\Loans.Api\\Loans.Api.exe', '  20480  dotnet      C:\\Program Files\\dotnet\\dotnet.exe'] },
      { c: 'dotnet-counters monitor -p 12345', w: 'Live CPU, GC, thread pool and exception rate. First stop for "the app is slow".', live: true },
      { c: 'dotnet-trace collect -p 12345', w: 'Record a CPU trace. Open the .nettrace in Visual Studio or PerfView, or convert it for speedscope.', o: ['Provider Name                           Keywords  Level', 'Microsoft-DotNETCore-SampleProfiler     0x0       Informational', 'Output File    : trace.nettrace', '[00:00:00:12]  Recording trace 4.2 MB', 'Press <Enter> or <Ctrl+C> to exit...'] },
      { c: 'dotnet-dump collect -p 12345', w: 'Full memory dump of a live process. Analyse with dotnet-dump analyze.', o: ['Writing full to C:\\dumps\\dump_20261130_091502.dmp', 'Complete'] },
      { c: 'dotnet-dump analyze dump.dmp', w: 'Then: dumpheap -stat to see what fills the heap, gcroot <addr> to see what keeps an object alive.', o: ['> dumpheap -stat', '          MT    Count    TotalSize Class Name', '  7ffa1c2b…   12,003    1,152,288 Loans.Core.Loan', '  7ffa1b04…   48,210    2,314,080 System.String', '> gcroot 0x000001f3a2c4e8b0'] },
      { c: 'dotnet-gcdump collect -p 12345', w: 'Lightweight heap snapshot for leak hunting. Open in Visual Studio and compare two snapshots.', o: ['Writing gcdump to C:\\dumps\\20261130_091530_12345.gcdump', '\tFinished writing 5.1 MB gcdump.'] }
    ]
  };
  const WHY = {
    'dotnet watch run': 'You skip the stop, build, restart loop on every small change.',
    'dotnet build -bl': 'The console output hides most of the detail. The binlog records every target, property and timing, so you can see exactly what MSBuild did.',
    'dotnet test --filter "FullyQualifiedName~LoanTests&Category!=Slow"': 'Running only the tests you are working on gives you feedback in seconds instead of minutes.',
    'dotnet list package --vulnerable --include-transitive': 'Most vulnerable code arrives through dependencies of your dependencies, which you never chose directly.',
    'dotnet list package --outdated': 'Small, regular upgrades are far easier than one big jump years later.',
    'dotnet format --verify-no-changes': 'A CI check settles style arguments before code review and keeps diffs free of whitespace noise.',
    'dotnet user-secrets set "RateService:ApiKey" "<value>"': 'Secrets in appsettings.json end up in source control, where everyone with a clone can read them.',
    'dotnet publish -c Release -r win-x64 --self-contained -p:PublishSingleFile=true': 'The server does not need the right .NET runtime installed, and one exe (plus its config files) is easy to copy and roll back.',
    'dotnet nuget locals all --clear': 'A broken or stale package in the cache comes back on every restore until you clear it.',
    'dotnet run app.cs': 'Quick scripts and experiments without the ceremony of creating a project.',
    'dotnet tool install -g dotnet-counters': 'No Visual Studio needed. Global tools need the .NET SDK; for servers with only the runtime, download the standalone single-file build of each tool.',
    'dotnet-counters ps': 'The other diagnostic tools need the process ID.',
    'dotnet-counters monitor -p 12345': 'It tells you whether the problem is CPU, memory, thread starvation or exceptions before you dig deeper, and it costs almost nothing to run.',
    'dotnet-trace collect -p 12345': 'It shows which methods actually use the CPU time, so you fix the real hot spot instead of guessing.',
    'dotnet-dump collect -p 12345': 'It captures the exact state of a stuck or bloated process, so you can restart the app and still investigate afterwards.',
    'dotnet-dump analyze dump.dmp': 'It answers the two memory questions: what is using the memory, and why is it not being freed.',
    'dotnet-gcdump collect -p 12345': 'Much smaller than a full dump, and comparing two snapshots shows what keeps growing. It forces a full garbage collection, so expect a pause on a big heap.'
  };
  const list = $('#cmds'), out = $('#term-out'), what = $('#term-what'), copyBtn = $('#term-copy');
  let group = 'day', cur = null, run = 0, liveTimer = 0;
  const shellHl = c => esc(c).replace(/^(\S+)/, '<span class="t-cmd">$1</span>').replace(/(\s)(--?[\w:-]+)/g, '$1<span class="t-flag">$2</span>');
  function liveLines() {
    const r = (a, b, d = 0) => (a + Math.random() * (b - a)).toFixed(d);
    return ['[System.Runtime]', `    CPU Usage (%)                         ${r(8, 22)}`, `    GC Heap Size (MB)                     ${r(80, 96, 1)}`, `    Gen 0 GC Count (Count / 1 sec)        ${r(0, 3)}`, `    ThreadPool Queue Length               ${r(0, 2)}`, `    ThreadPool Thread Count               ${r(9, 12)}`, `    Exception Count (Count / 1 sec)       ${r(0, 1)}`, '', 'Press p to pause, r to resume, q to quit.'];
  }
  async function show(item) {
    const id = ++run; cur = item; clearInterval(liveTimer);
    what.innerHTML = esc(item.w) + (WHY[item.c] ? `<span class="wy"><b>Why</b>${esc(WHY[item.c])}</span>` : '');
    out.innerHTML = '<div class="ln"><span class="ps">PS&gt; </span><span id="typed"></span><span class="caret"></span></div>';
    const typed = $('#typed', out);
    if (RM) typed.innerHTML = shellHl(item.c);
    else for (let i = 1; i <= item.c.length; i++) { if (id !== run) return; typed.textContent = item.c.slice(0, i); await new Promise(r => setTimeout(r, 14)); }
    typed.innerHTML = shellHl(item.c); $('.caret', out).remove();
    await sleep(220); if (id !== run) return;
    const lines = item.live ? liveLines() : item.o;
    const box = document.createElement('div'); out.appendChild(box);
    for (const l of lines) { if (id !== run) return; const d = document.createElement('div'); d.className = 'ln'; d.textContent = l; box.appendChild(d); await sleep(70); }
    if (item.live && !RM) liveTimer = setInterval(() => { if (id !== run) return clearInterval(liveTimer); [...box.children].forEach((d, i) => { d.textContent = liveLines()[i]; }); }, 1000);
    const note = document.createElement('div'); note.className = 'note'; note.textContent = 'Sample output.'; out.appendChild(note);
  }
  function renderList() {
    list.innerHTML = '';
    DATA[group].forEach((item, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.innerHTML = `<span>${esc(item.c)}</span><small>${esc(item.w.split('. ')[0].replace(/\.$/, ''))}</small>`;
      b.addEventListener('click', () => { $$('button', list).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false')); show(item); });
      list.appendChild(b);
    });
    show(DATA[group][0]);
  }
  copyBtn.addEventListener('click', () => cur && copyText(cur.c, copyBtn, $('#typed', out)));
  group = seg($('#v-term'), 'g', g => { group = g; renderList(); });
  renderList();
})();

/* ---------- watch window ---------- */
(() => {
  const ROWS = [['loans[0]', '1042 · Home · 650000'], ['loans[1]', '1043 · Commercial · 1250000'], ['loans[2]', '1044 · Personal · 35000']];
  const body = $('#watch-body');
  function render(m) {
    body.innerHTML = ROWS.map(([n, v]) => `<tr><td>${n}</td><td class="v${m === 'on' ? ' nice' : ''}">${m === 'on' ? v : '{Loans.Core.Loan}'}</td><td>Loans.Core.Loan</td></tr>`).join('');
  }
  render(seg($('#v-watch'), 'm', render));
})();

/* ---------- double vs decimal ---------- */
(() => {
  const n = $('#fl-n'), step = $('#fl-step'), no = $('#fl-n-out');
  const dOut = $('#fl-d'), mOut = $('#fl-m'), dEq = $('#fl-deq'), mEq = $('#fl-meq');
  function render() {
    const N = +n.value, k = +step.value;           // k = step in tenths
    no.textContent = N;
    let d = 0;
    for (let i = 0; i < N; i++) d += k / 10;      // real IEEE 754 double, like C#
    const tenths = N * k;
    const exact = Math.trunc(tenths / 10) + '.' + (tenths % 10);
    dOut.textContent = String(d);
    mOut.textContent = exact;
    const ok = d === tenths / 10;
    dEq.textContent = (ok ? '== ' : '!= ') + exact;
    dEq.className = 'pill ' + (ok ? 'good' : 'bad');
    mEq.textContent = '== ' + exact;
    mEq.className = 'pill good';
  }
  n.addEventListener('input', render); step.addEventListener('change', render); render();
})();

/* ---------- rounding modes (exact, BigInt) ---------- */
(() => {
  const input = $('#rd-in'), dp = $('#rd-dp'), body = $('#rd-body');
  const MODES = [
    ['Math.Round(x, n)', 'even', 'C# default: ToEven (banker’s)'],
    ['MidpointRounding.AwayFromZero', 'away', 'halves away from zero'],
    ['SQL Server ROUND(x, n)', 'away', 'halves away from zero'],
    ['MidpointRounding.ToZero', 'zero', 'cuts off extra digits'],
    ['MidpointRounding.ToNegativeInfinity', 'floor', 'always rounds down'],
    ['MidpointRounding.ToPositiveInfinity', 'ceil', 'always rounds up']
  ];
  function roundDec(str, places, mode) {
    const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(str.trim());
    if (!m) return null;
    const neg = m[1] === '-', frac = m[3] || '';
    if (frac.length <= places) {
      const f = frac.padEnd(places, '0');
      return fmt(neg, BigInt(m[2] + f), places);
    }
    const drop = frac.length - places;
    const N = BigInt(m[2] + frac), D = 10n ** BigInt(drop);
    let q = N / D; const r = N % D, twice = r * 2n;
    const up = {
      zero: false,
      away: twice >= D,
      even: twice > D || (twice === D && q % 2n === 1n),
      floor: neg && r > 0n,
      ceil: !neg && r > 0n
    }[mode];
    if (up) q += 1n;
    return fmt(neg, q, places);
  }
  function fmt(neg, q, places) {
    let s = q.toString().padStart(places + 1, '0');
    if (places) s = s.slice(0, -places) + '.' + s.slice(-places);
    return (neg && q !== 0n ? '-' : '') + s;
  }
  function render() {
    const v = input.value, places = +dp.value;
    const base = roundDec(v, places, 'even');
    if (base === null) { body.innerHTML = '<tr><td colspan="3">Type a number such as 12.345</td></tr>'; return; }
    body.innerHTML = MODES.map(([call, mode, note]) => {
      const r = roundDec(v, places, mode);
      return `<tr class="${r !== base ? 'diff' : ''}"><td>${esc(call)}</td><td>${r}</td><td>${esc(note)}</td></tr>`;
    }).join('');
  }
  input.addEventListener('input', render); dp.addEventListener('change', render);
  $$('#rd-pre button').forEach(b => b.addEventListener('click', () => { input.value = b.dataset.v; dp.value = b.dataset.dp; render(); }));
  render();
})();

/* ---------- time zones ---------- */
(() => {
  const ZONES = [['Auckland', 12], ['Sydney', 10], ['Perth', 8], ['London', 1], ['UTC', 0]];
  const stored = $('#tz-stored'), rows = $('#tz-rows');
  function render(m) {
    if (m === 'dt') {
      stored.innerHTML = 'Stored: <b>1990-05-01T14:00:00Z</b> (Sydney midnight turned into a UTC instant)';
      rows.innerHTML = ZONES.map(([z, off], i) => {
        const h = 14 + off, day = h >= 24 ? 2 : 1, hh = String(h % 24).padStart(2, '0');
        const ok = day === 2;
        return `<div class="tz-row pop" style="animation-delay:${i * 0.06}s"><span class="tz-l">${z} (UTC+${off})</span><span>${day} May 1990 ${hh}:00</span><span class="pill ${ok ? 'good' : 'bad'}">${ok ? 'right day' : 'one day early'}</span></div>`;
      }).join('');
    } else {
      stored.innerHTML = 'Stored: <b>1990-05-02</b> (a calendar day; SQL <code>date</code>)';
      rows.innerHTML = ZONES.map(([z, off], i) => `<div class="tz-row pop" style="animation-delay:${i * 0.06}s"><span class="tz-l">${z} (UTC+${off})</span><span>2 May 1990</span><span class="pill good">right day</span></div>`).join('');
    }
  }
  render(seg($('#v-tz'), 'm', render));
})();

/* ---------- SQL injection ---------- */
(() => {
  const q = $('#inj-q'), sql = $('#inj-sql'), res = $('#inj-res'), why = $('#inj-why');
  let mode = 'cat';
  // where the user's quote ends the SQL string literal ('' is an escaped quote), or -1
  function closeAt(v) {
    for (let i = 0; i < v.length; i++) {
      if (v[i] !== "'") continue;
      if (v[i + 1] === "'") { i++; continue; }
      return i;
    }
    return -1;
  }
  function analyse(v) {
    if (mode === 'par') return ['good', 'Safe', v.includes("'") ? 'The quote is just a character in the value. Only matching surnames come back.' : 'The value is compared as data.'];
    const c = closeAt(v);
    if (c < 0) return ['warn', 'Works, this time', v.includes("'")
      ? 'Every quote here is doubled, which SQL reads as one quote, so the query stays valid. That only works because someone escaped it by hand.'
      : 'No quote in the input, so the SQL stays valid. The next O\u2019Brien will break it.'];
    const rest = v.slice(c + 1) + "'";
    const balanced = (rest.match(/'/g) || []).length % 2 === 0;
    if (!balanced && !/--/.test(rest)) return ['bad', 'Syntax error', 'The quote ends the string early, so the rest of the input is read as SQL and the query fails.'];
    if (/^\s*;/.test(rest)) return ['bad', 'Second statement runs', 'The quote closes the string, the semicolon ends the query, and whatever follows runs with the app\u2019s permissions.'];
    if (/^\s*or\s+'([^']*)'\s*=\s*'\1'/i.test(rest) || /^\s*or\s+(\d+)\s*=\s*\1\b/i.test(rest)) return ['bad', 'Every row returned', 'The quote closes the string, and the OR condition is always true, so the WHERE clause matches everything.'];
    return ['bad', 'Query rewritten', 'The quote closes the string and the rest is read as SQL, so the input now decides what the query does.'];
  }
  function render() {
    const v = q.value;
    if (mode === 'cat') {
      sql.innerHTML = `SELECT Id FROM Applicants WHERE Surname = '<span class="usr">${esc(v)}</span>'`;
    } else {
      sql.innerHTML = `SELECT Id FROM Applicants WHERE Surname = @Surname\n\n<span class="cm">-- sent separately, as data:</span>\n@Surname nvarchar(50) = <span class="val">${esc(v)}</span>`;
    }
    const [cls, label, text] = analyse(v);
    res.className = 'pill ' + cls; res.textContent = label; why.textContent = text;
  }
  mode = seg($('#v-inj'), 'm', m => { mode = m; render(); });
  q.addEventListener('input', render);
  $$('#inj-pre button').forEach(b => b.addEventListener('click', () => { q.value = b.textContent; render(); }));
  render();
})();

/* ---------- plan cache ---------- */
(() => {
  const NAMES = ['Lee', 'Cruz', 'Park', 'Smith', 'Nguyen', "O'Brien"];
  const box = $('#plans'), count = $('#plan-n'), chips = $('#plan-q');
  chips.innerHTML = NAMES.map(n => `<span>${esc(n)}</span>`).join('');
  let mode = 'awv', run = 0;
  function decl(name) { return mode === 'awv' ? `nvarchar(${name.length})` : 'nvarchar(50)'; }
  async function play(instant) {
    const id = ++run, plans = new Map();
    box.innerHTML = ''; count.textContent = '0';
    for (const name of NAMES) {
      if (id !== run) return;
      const k = decl(name);
      plans.set(k, (plans.get(k) || 0) + 1);
      box.innerHTML = [...plans].map(([d, uses]) => `<div class="plan${d === k && !instant ? ' pop' : ''}"><code>(@Surname ${d}) SELECT Id FROM Applicants WHERE Surname = @Surname</code><span class="pill">${uses} use${uses > 1 ? 's' : ''}</span></div>`).join('');
      count.textContent = plans.size;
      if (!instant) await sleep(380);
    }
  }
  mode = seg($('#v-plan'), 'm', m => { mode = m; play(false); });
  $('#plan-run').addEventListener('click', () => play(false));
  play(true);
})();

/* ---------- retry timeline ---------- */
(() => {
  const MAX = 12, CLIENTS = 6, rt = $('#rt'), peakEl = $('#rt-peak');
  let mode = 'fixed';
  function schedule() {
    return Array.from({ length: CLIENTS }, () => {
      const times = [0]; let t = 0;
      for (let i = 0; i < 3; i++) {
        const delay = mode === 'fixed' ? 1 : Math.pow(2, i) * (0.5 + Math.random());
        t += delay; times.push(t);
      }
      return times;
    });
  }
  function peak(all) {
    const r = all.flatMap(ts => ts.slice(1)).sort((a, b) => a - b);
    let best = 0;
    for (let i = 0; i < r.length; i++) { let j = i; while (j < r.length && r[j] - r[i] < 0.25) j++; best = Math.max(best, j - i); }
    return best;
  }
  function render() {
    const all = schedule();
    rt.innerHTML = all.map((ts, c) => `<div class="rt-name">client ${c + 1}</div><div class="rt-track">${ts.map((t, i) => `<i class="rt-dot${i === 0 ? ' first' : ''} pop" style="left:${Math.min(t, MAX) / MAX * 100}%;animation-delay:${(t * 0.12).toFixed(2)}s" title="${t.toFixed(2)} s"></i>`).join('')}</div>`).join('') +
      `<div></div><div class="rt-axis">${[0, 2, 4, 6, 8, 10, 12].map(v => `<span style="left:${v / MAX * 100}%">${v} s</span>`).join('')}</div>`;
    peakEl.textContent = peak(all);
  }
  mode = seg($('#v-retry'), 'm', m => { mode = m; render(); });
  $('#retry-new').addEventListener('click', render);
  render();
})();

/* ---------- circuit breaker ---------- */
(() => {
  const logEl = $('#br-log'), callsEl = $('#br-calls'), fastEl = $('#br-fast'), btn = $('#br-play');
  const pills = $$('#br-states .pill');
  let up = true, state = 'closed', fails = 0, t = 0, openUntil = 0, calls = 10, fast = 0, timer = 0, userPaused = false;
  const log = Array(10).fill('ok');
  function draw() {
    logEl.innerHTML = log.map(c => `<i class="${c}"></i>`).join('');
    pills.forEach(p => p.classList.toggle('on', p.dataset.s === state));
    callsEl.textContent = calls; fastEl.textContent = fast;
  }
  function push(c) { log.push(c); if (log.length > 64) log.shift(); }
  function step() {
    t += 0.5;
    if (state === 'open' && t >= openUntil) state = 'half';
    if (state === 'open') { push('fast'); fast++; }
    else if (state === 'half') {
      calls++; push('trial');
      if (up) { state = 'closed'; fails = 0; } else { state = 'open'; openUntil = t + 3; }
    } else {
      calls++;
      if (up) { push('ok'); fails = 0; }
      else { push('fail'); if (++fails >= 3) { state = 'open'; openUntil = t + 3; } }
    }
    draw();
  }
  function setPlaying(on) {
    if (on === !!timer) return;
    if (on) timer = setInterval(step, 500); else { clearInterval(timer); timer = 0; }
    btn.textContent = on ? 'Pause' : 'Play';
  }
  seg($('#v-br'), 'm', m => { up = m === 'up'; });
  btn.addEventListener('click', () => { userPaused = !!timer; setPlaying(!timer); });
  motion.addEventListener('change', () => { if (RM) setPlaying(false); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { if (!RM && !userPaused) setPlaying(e.isIntersecting); }), { threshold: 0.3 }).observe($('#v-br'));
  }
  draw();
})();

/* ---------- LINQ pipeline (deferred execution) ---------- */
(() => {
  const LOANS = [[1, 120], [2, 650], [3, 90], [4, 480], [5, 1200], [6, 300], [7, 75], [8, 820]];
  const src = $('#pl-src'), res = $('#pl-res'), wc = $('#pl-where'), note = $('#pl-note');
  const amt = k => k >= 1000 ? '$' + k / 1000 + 'm' : '$' + k + 'k';
  src.innerHTML = LOANS.map(([id, a]) => `<span class="pchip" data-id="${id}">#${id} · ${amt(a)}</span>`).join('');
  let mode = 'lazy', run = 0;
  function events() {
    const ev = [];
    if (mode === 'lazy') {
      let taken = 0;
      for (const [id, a] of LOANS) {
        const pass = a > 250; ev.push(['where', id, pass]);
        if (pass) { ev.push(['yield', id]); if (++taken === 2) break; }
      }
    } else {
      const kept = [];
      for (const [id, a] of LOANS) { const pass = a > 250; ev.push(['where', id, pass]); if (pass) kept.push(id); }
      ev.push(['list', kept]);
      kept.slice(0, 2).forEach(id => ev.push(['yield', id]));
    }
    return ev;
  }
  async function play(instant) {
    const id = ++run; let checked = 0;
    $$('.pchip', src).forEach(c => { c.className = 'pchip'; });
    res.innerHTML = ''; note.textContent = ''; wc.textContent = '0';
    for (const [t, a, b] of events()) {
      if (id !== run) return;
      if (t === 'where') {
        $$('.pchip.cur', src).forEach(x => x.classList.remove('cur'));
        const c = $(`.pchip[data-id="${a}"]`, src);
        c.classList.add(b ? 'pass' : 'fail'); if (!instant) c.classList.add('cur');
        wc.textContent = ++checked;
      } else if (t === 'list') {
        note.textContent = `ToList() built a List<Loan> of ${a.length} items before Select or Take saw any of them`;
      } else {
        res.insertAdjacentHTML('beforeend', `<span class="pchip pass${instant ? '' : ' pop'}">Id ${a}</span>`);
      }
      if (!instant) await sleep(t === 'yield' ? 300 : 420);
    }
    $$('.pchip.cur', src).forEach(x => x.classList.remove('cur'));
  }
  mode = seg($('#v-pipe'), 'm', m => { mode = m; play(false); });
  $('#pl-play').addEventListener('click', () => play(false));
  play(true);
})();

/* ---------- IQueryable vs IEnumerable ---------- */
(() => {
  const TOTAL = 48000, MATCH = 12;
  const sql = $('#iq-sql'), rows = $('#iq-rows'), bar = $('#iq-bar'), note = $('#iq-note');
  const BASE = 'SELECT [l].[Id], [l].[Amount], [l].[Status], …\nFROM [Loans] AS [l]';
  const M = {
    q: [BASE + "\nWHERE [l].[Status] = N'Open'", MATCH, 'SQL Server does the filtering, so only the 12 open loans travel.'],
    enum: [BASE, TOTAL, 'Every row is downloaded and turned into an object, one at a time; C# then throws away the 47,988 that aren’t open.'],
    list: [BASE, TOTAL, 'Every row is downloaded, and all 48,000 objects sit in memory at once before the filter even starts.']
  };
  function render(m) {
    const [s, n, t] = M[m];
    sql.innerHTML = hlSql(s);
    rows.textContent = n.toLocaleString('en-AU');
    bar.style.width = Math.max(1, n / TOTAL * 100) + '%';
    bar.className = n === MATCH ? 'ok' : '';
    note.textContent = t;
  }
  render(seg($('#v-iq'), 'm', render));
})();

/* ---------- Select vs SelectMany ---------- */
(() => {
  const DATA = [[1042, ['Ana', 'Ben']], [1043, ['Cy']], [1044, ['Dee', 'Eli', 'Fay']]];
  const box = $('#sm'), type = $('#sm-type');
  function render(m) {
    let k = 0;
    const chip = (n, i) => `<i class="chip c${i + 1} pop" style="animation-delay:${(k++) * 0.06}s">${n}</i>`;
    if (m === 'sel') {
      box.innerHTML = DATA.map(([id, names], i) => `<span class="sm-box"><small class="mono">${id}</small>${names.map(n => chip(n, i)).join('')}</span>`).join('');
      type.innerHTML = 'Result: <b>3</b> lists · <code>IEnumerable&lt;List&lt;Applicant&gt;&gt;</code>';
    } else {
      box.innerHTML = DATA.flatMap(([, names], i) => names.map(n => chip(n, i))).join('');
      type.innerHTML = 'Result: <b>6</b> applicants · <code>IEnumerable&lt;Applicant&gt;</code>';
    }
  }
  render(seg($('#v-sm'), 'm', render));
})();

/* ---------- First / Single ---------- */
(() => {
  const body = $('#first-body');
  const R = {
    0: [['First', 'throws InvalidOperationException', 'end of list'], ['FirstOrDefault', 'null', 'end of list'], ['Single', 'throws InvalidOperationException', 'end of list'], ['SingleOrDefault', 'null', 'end of list']],
    1: [['First', 'loan 1042', 'the match'], ['FirstOrDefault', 'loan 1042', 'the match'], ['Single', 'loan 1042', 'end of list (looks for a second)'], ['SingleOrDefault', 'loan 1042', 'end of list (looks for a second)']],
    2: [['First', 'the first 1042', 'first match'], ['FirstOrDefault', 'the first 1042', 'first match'], ['Single', 'throws: more than one match', 'second match'], ['SingleOrDefault', 'throws: more than one match', 'second match']]
  };
  function render(m) {
    body.innerHTML = R[m].map(([meth, r, s], i) => `<tr class="pop" style="animation-delay:${i * 0.05}s"><td><code>${meth}</code></td><td><span class="pill ${r.startsWith('throws') ? 'bad' : r === 'null' ? 'warn' : 'good'}">${r}</span></td><td>${s}</td></tr>`).join('');
  }
  render(seg($('#v-first'), 'm', render));
})();

/* ---------- nested loop vs lookup ---------- */
(() => {
  const n = $('#nest-n'), o = $('#nest-out'), box = $('#nest'), x = $('#nest-x');
  const f = v => v.toLocaleString('en-AU');
  function render() {
    const loans = +n.value, apps = loans * 3, nested = loans * apps, look = loans + apps;
    o.textContent = f(loans);
    box.innerHTML = `<span>nested Where</span><div class="bar"><i class="bad" style="width:100%"></i></div><span>${f(nested)} comparisons</span>
      <span>ToLookup</span><div class="bar"><i class="good" style="width:${Math.max(0.6, look / nested * 100)}%"></i></div><span>${f(look)} steps</span>`;
    x.innerHTML = `Lookup does <b>${f(Math.round(nested / look))}×</b> less work at ${f(loans)} loans and ${f(apps)} applicants`;
  }
  n.addEventListener('input', render); render();
})();

/* ---------- exceptions: throw; vs throw ex; ---------- */
(() => {
  const root = $('#v-ex-stack');
  if (!root) return;
  const framesEl = $('#ex-frames'), traceEl = $('#ex-trace'), verdict = $('#ex-verdict'), note = $('#ex-note'), btn = $('#ex-play');
  const CATCH = {
    re: 'catch (SqlException ex)\n{\n    _log.LogWarning(ex, "Loading loan {LoanId} failed", id);\n    throw;\n}',
    ex: 'catch (SqlException ex)\n{\n    _log.LogWarning(ex, "Loading loan {LoanId} failed", id);\n    throw ex;\n}',
    wrap: 'catch (SqlException ex)\n{\n    _log.LogWarning(ex, "Loading loan {LoanId} failed", id);\n    throw new LoanLoadException($"Could not load loan {id}", ex);\n}',
    eat: 'catch (SqlException)\n{\n    return null;\n}'
  };
  const FRAMES = [
    { k: 'ctl', name: 'LoansController.Get', code: () => 'var loan = _service.Get(id);\nreturn Ok(loan.Amount);' },
    { k: 'svc', name: 'LoanService.Get', code: m => 'try { return _repo.Get(id); }\n' + CATCH[m] },
    { k: 'repo', name: 'LoanRepository.Get', code: () => 'using var reader = cmd.ExecuteReader();   // SQL timeout thrown here' }
  ];
  const AT = {
    repo: '   at Lending.Data.LoanRepository.Get(Int32 id)',
    svc: '   at Lending.Services.LoanService.Get(Int32 id)',
    ctl: '   at Lending.Api.LoansController.Get(Int32 id)'
  };
  const SQL = 'Microsoft.Data.SqlClient.SqlException (0x80131904): Execution Timeout Expired.';
  // [line, kind]: kind h = header, r = the real cause, s = separator
  const TRACE = {
    re: [[SQL, 'h'], [AT.repo, 'r'], [AT.svc], [AT.ctl]],
    ex: [[SQL, 'h'], [AT.svc], [AT.ctl]],
    wrap: [['Lending.Services.LoanLoadException: Could not load loan 42', 'h'], [' ---> ' + SQL, 'h'], [AT.repo, 'r'], [AT.svc], ['   --- End of inner exception stack trace ---', 's'], [AT.svc], [AT.ctl]],
    eat: [['System.NullReferenceException: Object reference not set to an instance of an object.', 'h'], [AT.ctl]]
  };
  // frame state in the logged trace: in / out / wrong
  const STATE = {
    re: { ctl: 'in', svc: 'in', repo: 'in' },
    ex: { ctl: 'in', svc: 'in', repo: 'out' },
    wrap: { ctl: 'in', svc: 'in', repo: 'in' },
    eat: { ctl: 'wrong', svc: 'out', repo: 'out' }
  };
  const VERDICT = {
    re: ['good', 'Root cause visible', 'The trace still reaches the repository line that timed out.'],
    ex: ['bad', 'Root cause lost', 'The trace now starts at LoanService’s catch block. The repository frame, where the timeout happened, is gone.'],
    wrap: ['good', 'Root cause + context', 'The outer exception says which loan failed. The inner exception keeps the original trace.'],
    eat: ['bad', 'Wrong error logged', 'The timeout was swallowed and nothing logged it. The controller then hits a null, so the log points at the wrong place.']
  };
  const TAG = { in: ['good', 'in trace'], out: ['', 'missing'], wrong: ['warn', 'blamed'] };
  let mode = 're', run = 0;

  function frameHtml(f, cls, tag) {
    return `<div class="box ex-frame ${cls}" data-k="${f.k}"><div class="ex-fh"><b>${f.name}</b><span class="pill ${tag[0]}">${tag[1]}</span></div><div class="ex-code">${hl(f.code(mode))}</div></div>`;
  }
  function drawFrames(final) {
    framesEl.innerHTML = FRAMES.map(f => {
      if (!final) return frameHtml(f, '', ['', 'running']);
      const s = STATE[mode][f.k];
      return frameHtml(f, s === 'in' ? 'recv' : s === 'out' ? 'off' : 'ping', TAG[s]);
    }).join('');
  }
  function traceHtml(animate) {
    const lines = [['fail: Unhandled exception on GET /loans/42', 's']].concat(TRACE[mode]);
    return lines.map(([t, k], i) => {
      const cls = k === 'h' ? 'ex-h' : k === 'r' ? 'ex-r' : k === 's' ? 'ex-s' : '';
      return `<span class="ex-line ${cls}${animate ? ' pop' : ''}"${animate ? ` style="animation-delay:${i * 0.07}s"` : ''}>${esc(t)}</span>`;
    }).join('\n');
  }
  function drawResult(animate) {
    traceEl.innerHTML = traceHtml(animate);
    const [c, label, text] = VERDICT[mode];
    verdict.className = 'pill ' + c; verdict.textContent = label; note.textContent = text;
  }
  function render() { run++; drawFrames(true); drawResult(false); }

  async function play() {
    const id = ++run;
    drawFrames(false);
    traceEl.innerHTML = '<span class="ex-s">waiting for the exception…</span>';
    verdict.className = 'pill'; verdict.textContent = 'Throwing'; note.textContent = '';
    const box = k => $(`.ex-frame[data-k="${k}"]`, framesEl);
    // the exception travels up from the repository
    for (const k of ['repo', 'svc', 'ctl']) {
      box(k).classList.add('ping');
      await sleep(420);
      if (id !== run) return;
      box(k).classList.remove('ping');
    }
    drawFrames(true);
    drawResult(true);
  }

  mode = seg(root, 'm', m => { mode = m; render(); });
  btn.addEventListener('click', play);
  render();
})();

/* ---------- GC generations ---------- */
(() => {
  const root = $('#v-gc-gens');
  if (!root) return;
  const gensEl = $('#gc-gens'), logEl = $('#gc-log'), playBtn = $('#gc-play');
  const n0El = $('#gc-n0'), n1El = $('#gc-n1'), n2El = $('#gc-n2'), freedEl = $('#gc-freed');
  const GEN0_MAX = 16, GEN2_MAX = 24, GEN1_EVERY = 4;
  let objs, req, n0, n1, n2, freed, log, timer = 0, playing = false, visible = true;

  function reset() {
    objs = []; req = 0; n0 = 0; n1 = 0; n2 = 0; freed = 0; log = [];
    for (let i = 0; i < 5; i++) request(false);
    draw();
  }
  function note(t) { log.push(t); if (log.length > 4) log.shift(); }
  function sweep(gen) {
    const before = objs.length;
    objs = objs.filter(o => !(o.gen === gen && o.dead));
    const n = before - objs.length; freed += n; return n;
  }
  function promote(gen) {
    let n = 0;
    objs.forEach(o => { if (o.gen === gen) { o.gen = gen + 1; n++; } });
    return n;
  }
  function collect() {
    n0++;
    const full1 = n0 % GEN1_EVERY === 0;
    let msg;
    if (full1) {
      n1++;
      const f1 = sweep(1), p1 = promote(1), f0 = sweep(0), p0 = promote(0);
      msg = `Gen 1 GC: freed ${f0 + f1}, promoted ${p1} to gen 2 and ${p0} to gen 1`;
    } else {
      const f0 = sweep(0), p0 = promote(0);
      msg = `Gen 0 GC: freed ${f0}, promoted ${p0} to gen 1`;
    }
    note(msg);
    if (objs.filter(o => o.gen === 2).length > GEN2_MAX) {
      n2++;
      const f2 = sweep(2);
      note(`Gen 2 GC (slow): freed ${f2}, ${objs.filter(o => o.gen === 2).length} still alive in gen 2`);
    }
  }
  function request(fresh) {
    req++;
    objs.forEach(o => { o.fresh = false; });
    const add = (k, life) => objs.push({ k, life, gen: 0, dead: false, fresh });
    for (let i = 0; i < 4; i++) add('t', 1);
    add('m', 4);
    if (req % 3 === 0) add('c', Infinity);
    // the request ends: everything ages, request-scoped objects die
    objs.forEach(o => { if (!o.dead && --o.life <= 0) o.dead = true; });
    note(`Request ${req}: allocated ${req % 3 === 0 ? 6 : 5} objects, its 4 short-lived objects died when it ended`);
    if (objs.filter(o => o.gen === 0).length > GEN0_MAX) collect();
  }
  function draw() {
    gensEl.innerHTML = [0, 1, 2].map(g => {
      const list = objs.filter(o => o.gen === g);
      const dead = list.filter(o => o.dead).length;
      const cells = list.map(o => `<i class="gc-o ${o.dead ? 'gc-dead' : 'gc-' + o.k}${o.fresh ? ' pop' : ''}"></i>`).join('');
      return `<div class="gc-lane"><div class="gc-name">Gen ${g}<small>${list.length} objects, ${dead} dead</small></div><div class="gc-cells">${cells}</div></div>`;
    }).join('');
    n0El.textContent = n0; n1El.textContent = n1; n2El.textContent = n2; freedEl.textContent = freed;
    logEl.innerHTML = log.map((t, i) => `<div${i === log.length - 1 ? ' class="in"' : ''}>${esc(t)}</div>`).join('');
  }
  function sync() {
    const on = playing && visible;
    if (on === !!timer) return;
    if (on) timer = setInterval(() => { request(true); draw(); }, 700);
    else { clearInterval(timer); timer = 0; }
  }
  $('#gc-req').addEventListener('click', () => { request(true); draw(); });
  $('#gc-reset').addEventListener('click', () => { playing = false; playBtn.textContent = 'Play'; sync(); reset(); });
  playBtn.addEventListener('click', () => { playing = !playing; playBtn.textContent = playing ? 'Pause' : 'Play'; sync(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; sync(); }), { threshold: 0.2 }).observe(root);
  }
  reset();
})();

/* ---------- event-handler leak ---------- */
(() => {
  const root = $('#v-gc-leak');
  if (!root) return;
  const pubEl = $('#gc-pub'), pagesEl = $('#gc-pages'), aliveEl = $('#gc-alive'), callsEl = $('#gc-calls'), mbEl = $('#gc-mb');
  let mode = 'leak', pages, next, calls, collected;

  function openClose() {
    // Dispose runs on close; only the fixed version removes the handler
    pages.push({ n: next++, open: false, sub: mode === 'leak', fresh: true });
  }
  function gc() {
    const before = pages.length;
    pages = pages.filter(p => p.open || p.sub);
    collected += before - pages.length;
  }
  function reset() {
    pages = [{ n: 1, open: true, sub: true }]; next = 2; collected = 0;
    for (let i = 0; i < 3; i++) openClose();
    gc();
    pages.forEach(p => { p.fresh = false; });
    calls = pages.filter(p => p.sub).length;
    draw();
  }
  function state(p) { return p.open ? 'open' : p.sub ? 'leak' : 'wait'; }
  const LABEL = { open: 'open', leak: 'closed, still referenced', wait: 'closed, waiting for GC' };
  function draw(hit) {
    const subs = pages.filter(p => p.sub);
    pubEl.innerHTML = `<b>RateFeed (singleton)</b>RatesChanged handlers: ${subs.length ? subs.map(p => `<span class="chip ${p.open ? 'c3' : 'c2'}">Page ${p.n}</span>`).join(' ') : '<span class="gc-none">none</span>'}`;
    pagesEl.innerHTML = pages.map(p => {
      const s = state(p);
      return `<div class="gc-page gc-${s}${p.fresh ? ' pop' : ''}${hit && p.sub ? ' gc-hit' : ''}"><b>Page ${p.n}</b>${LABEL[s]}</div>`;
    }).join('') + (collected ? `<div class="gc-page gc-gone"><b>${collected} collected</b>memory freed</div>` : '');
    aliveEl.textContent = pages.length; callsEl.textContent = calls; mbEl.textContent = pages.length * 2;
  }
  $('#gc-open').addEventListener('click', () => { pages.forEach(p => { p.fresh = false; }); openClose(); draw(); });
  $('#gc-run').addEventListener('click', () => { pages.forEach(p => { p.fresh = false; }); gc(); draw(); });
  $('#gc-rate').addEventListener('click', () => {
    pages.forEach(p => { p.fresh = false; });
    calls = pages.filter(p => p.sub).length;
    draw(true);
  });
  mode = seg(root, 'm', m => { mode = m; reset(); });
  reset();
})();

/* ---------- xUnit theory rows ---------- */
(() => {
  const root = $('#v-ts-theory');
  if (!root) return;
  const implEl = $('#ts-impl'), body = $('#ts-body'), failEl = $('#ts-fail'), factEl = $('#ts-fact'), btn = $('#ts-run');
  const ROWS = [
    [100000, 'below the minimum'],
    [400000, 'exactly the minimum'],
    [1000000, 'plain case'],
    [1000040, '125.005: half a cent'],
    [12000000, 'exactly the cap'],
    [20000000, 'above the cap']
  ];
  const FACT = 1000000;
  // fee in cents, exact integer maths
  function fee(cents, m) {
    const n = cents * 125, q = Math.floor(n / 10000), r = n % 10000;
    let f = m === 'even'
      ? (r * 2 > 10000 ? q + 1 : r * 2 === 10000 ? q + (q % 2) : q)
      : (r * 2 >= 10000 ? q + 1 : q);
    if (m !== 'nomin') f = Math.max(f, 5000);
    if (m !== 'nocap') f = Math.min(f, 150000);
    return f;
  }
  const money = c => (Math.floor(c / 100)).toLocaleString('en-AU') + '.' + String(c % 100).padStart(2, '0');
  const ROUND_OK = '    var fee = Math.Round(amount * 0.0125m, 2, MidpointRounding.AwayFromZero);';
  const CODE = {
    ok: [ROUND_OK, '    return Math.Clamp(fee, 50m, 1_500m);', -1],
    even: ['    var fee = Math.Round(amount * 0.0125m, 2);          // ToEven by default', '    return Math.Clamp(fee, 50m, 1_500m);', 0],
    nomin: [ROUND_OK, '    return Math.Min(fee, 1_500m);', 1],
    nocap: [ROUND_OK, '    return Math.Max(fee, 50m);', 1]
  };
  let mode = 'ok', run = 0;

  function drawImpl() {
    const [a, b, bug] = CODE[mode];
    const line = (s, i) => i === bug ? `<span class="ts-bug">${hl(s)}</span>` : hl(s);
    implEl.innerHTML = [hl('public static decimal Establishment(decimal amount)'), '{', line(a, 0), line(b, 1), '}'].join('\n');
  }
  function rowHtml(i, done) {
    const [c, label] = ROWS[i];
    const exp = fee(c, 'ok'), act = fee(c, mode), pass = exp === act;
    const res = done ? `<span class="pill ${pass ? 'good' : 'bad'}">${pass ? 'Pass' : 'Fail'}</span>` : '<span class="pill">…</span>';
    return `<tr class="${done && !pass ? 'ts-failrow' : ''}"><td><span class="ts-num">${money(c)}</span><span class="ts-note">${label}</span></td><td class="ts-num">${money(exp)}</td><td class="ts-num">${done ? money(act) : ''}</td><td>${res}</td></tr>`;
  }
  function stats() {
    failEl.textContent = ROWS.filter(([c]) => fee(c, 'ok') !== fee(c, mode)).length;
    const ok = fee(FACT, 'ok') === fee(FACT, mode);
    factEl.textContent = ok ? 'passes' : 'fails';
  }
  function render() {
    run++;
    drawImpl();
    body.innerHTML = ROWS.map((_, i) => rowHtml(i, true)).join('');
    stats();
  }
  async function play() {
    const id = ++run;
    drawImpl();
    body.innerHTML = ROWS.map((_, i) => rowHtml(i, false)).join('');
    failEl.textContent = '…'; factEl.textContent = '…';
    for (let i = 0; i < ROWS.length; i++) {
      await sleep(220);
      if (id !== run) return;
      body.rows[i].outerHTML = rowHtml(i, true);
    }
    stats();
  }
  mode = seg(root, 'm', m => { mode = m; render(); });
  btn.addEventListener('click', play);
  render();
})();

/* ---------- middleware order ---------- */
(() => {
  const root = $('#v-mw-order');
  if (!root) return;
  const NAMES = {
    exc: 'UseExceptionHandler()', https: 'UseHttpsRedirection()', files: 'UseStaticFiles()', route: 'UseRouting()',
    cors: 'UseCors()', authn: 'UseAuthentication()', authz: 'UseAuthorization()', audit: 'UseMiddleware<LoanAuditMiddleware>()',
    end: 'MapGet("/api/loans/{id}")  endpoint'
  };
  const GOOD = ['exc', 'https', 'files', 'route', 'cors', 'authn', 'authz', 'audit'];
  const PRESETS = {
    good: GOOD,
    authz: ['exc', 'https', 'files', 'route', 'cors', 'authz', 'authn', 'audit'],
    exc: ['https', 'files', 'route', 'cors', 'authn', 'authz', 'audit', 'exc'],
    cors: ['exc', 'https', 'files', 'route', 'authn', 'authz', 'cors', 'audit']
  };
  const REQS = {
    ok: { label: 'GET /api/loans/1042 from the broker portal, valid token', token: 'valid' },
    expired: { label: 'GET /api/loans/1042 from the broker portal, expired token', token: 'expired' },
    dbdown: { label: 'GET /api/loans/1042, valid token, audit database down', token: 'valid', dbdown: true },
    file: { label: 'GET /img/logo.png, no token', token: null, file: true }
  };
  const list = $('#mw-list'), statusEl = $('#mw-status'), verdictEl = $('#mw-verdict'), whyEl = $('#mw-why'), reqEl = $('#mw-req');
  let order = GOOD.slice(), req = 'ok', run = 0;

  function simulate() {
    const rq = REQS[req], api = !rq.file;
    const st = { guard: false, routed: false, endpoint: false, cors: false, user: null, authn: false, authzEarly: false, auditAnon: false };
    let out = null;
    const LAYER = {
      exc: () => { st.guard = true; return ['pass', 'Wraps every layer below it in a try/catch.']; },
      https: () => ['pass', 'Already HTTPS, so it passes the request on.'],
      files: () => {
        if (!rq.file) return ['pass', 'No file at this path, so it passes the request on.'];
        out = { code: 200, file: true };
        return ['stop', 'Finds wwwroot/img/logo.png, writes it and short-circuits.'];
      },
      route: () => {
        st.routed = true; st.endpoint = api;
        return ['pass', api ? 'Matches the endpoint GET /api/loans/{id}.' : 'No endpoint matches this path.'];
      },
      cors: () => { st.cors = true; return ['pass', 'Will add Access-Control-Allow-Origin to whatever response comes back.']; },
      authn: () => {
        st.authn = true;
        if (rq.token === 'valid') { st.user = 'broker-17'; return ['pass', 'Reads the bearer token and sets HttpContext.User to broker-17.']; }
        return ['pass', rq.token === 'expired'
          ? 'The token has expired, so the user stays anonymous. Authentication never rejects a request by itself.'
          : 'No token, so the user stays anonymous.'];
      },
      authz: () => {
        if (!st.routed) { st.authzEarly = true; return ['pass', 'Routing hasn’t run, so there is no endpoint and nothing to check.']; }
        if (!st.endpoint) return ['pass', 'No endpoint, so there is no policy to check.'];
        if (!st.user) {
          out = { code: 401 };
          return ['deny', st.authn ? 'The endpoint needs a signed-in user and this one is anonymous: 401.' : 'Authentication hasn’t run yet, so the user looks anonymous: 401.'];
        }
        return ['pass', 'broker-17 meets the endpoint’s policy.'];
      },
      audit: () => {
        if (!api) return ['pass', 'Not an /api path, so there is nothing to record.'];
        if (rq.dbdown) { out = { code: 500, thrown: 'audit' }; return ['throw', 'The audit insert fails and throws a SqlException.']; }
        if (!st.user && rq.token === 'valid') st.auditAnon = true;
        return ['pass', `Records ${st.user || 'anonymous'} reading loan 1042.`];
      }
    };
    const steps = [];
    for (const k of order) {
      if (out) { steps.push({ k, kind: 'skip', note: 'Not reached.' }); continue; }
      const [kind, note] = LAYER[k]();
      steps.push({ k, kind, note });
    }
    if (out) steps.push({ k: 'end', kind: 'skip', note: 'Not reached.' });
    else if (st.authzEarly) {
      out = { code: 500, thrown: 'endpoint' };
      steps.push({ k: 'end', kind: 'throw', note: 'Refuses to run: it has [Authorize] metadata, but authorization ran before routing had chosen it.' });
    } else {
      out = { code: 200 };
      steps.push({ k: 'end', kind: 'stop', note: 'Loads loan 1042 and writes it as JSON.' });
    }
    return Object.assign({ steps }, verdict(rq, st, out));
  }

  function verdict(rq, st, out) {
    if (out.thrown) {
      if (!st.guard) return { status: '500 · empty body', cls: 'bad', label: 'Not caught', why: 'The exception was thrown in a layer above the exception handler, so the handler never saw it. The server logs it and sends a bare 500: no problem details body for the portal, and none of your error handling runs.' };
      if (out.thrown === 'endpoint') return { status: '500 · problem details', cls: 'bad', label: 'Broken', why: 'UseAuthorization ran before UseRouting, so it had no endpoint to check. Rather than run a protected endpoint unchecked, ASP.NET Core throws, and every API call fails.' };
      return { status: '500 · problem details', cls: 'good', label: 'As intended', why: 'The exception handler sits above the audit middleware, so it catches the exception, logs it and returns a clean problem details response.' };
    }
    if (out.code === 401) {
      if (rq.token === 'valid') return { status: '401 Unauthorized', cls: 'bad', label: 'Broken', why: 'The token is valid, but authorization checked the user before authentication had read the token. Every signed-in broker is turned away.' };
      if (!st.cors) return { status: '401 · no CORS headers', cls: 'bad', label: 'Broken', why: 'Authorization rejected the request before CORS had added its headers. The browser hides the 401 and reports a CORS error, so the portal can’t tell the broker to sign in again.' };
      return { status: '401 · with CORS headers', cls: 'good', label: 'As intended', why: 'The 401 carries the CORS headers, so the portal can read it and send the broker to the sign-in page.' };
    }
    if (out.file) {
      if (st.authn) return { status: '200 · logo.png', cls: 'warn', label: 'Works, wasted effort', why: 'The image was served, but only after authentication and other layers ran for a public file. Put UseStaticFiles early so it short-circuits before them.' };
      return { status: '200 · logo.png', cls: 'good', label: 'As intended', why: 'Static files answered early and short-circuited. Authentication, authorization and the endpoint never ran for a public image.' };
    }
    if (st.auditAnon) return { status: '200 OK', cls: 'bad', label: 'Wrong audit row', why: 'The loan came back, but the audit row says anonymous: the custom middleware ran before authentication had set the user.' };
    return { status: '200 OK', cls: 'good', label: 'As intended', why: 'Loan 1042 comes back as JSON, and the audit row records broker-17.' };
  }

  function draw(res, upto, now) {
    const n = order.length;
    list.innerHTML = res.steps.map((s, i) => {
      const end = s.k === 'end', shown = i < upto;
      const cls = i === now ? 'mw-now' : shown ? 'mw-' + s.kind : 'mw-wait';
      const mv = end ? '' : `<span class="mw-mv"><button type="button" data-k="${s.k}" data-d="-1" aria-label="Move ${esc(NAMES[s.k])} up"${i === 0 ? ' disabled' : ''}>↑</button><button type="button" data-k="${s.k}" data-d="1" aria-label="Move ${esc(NAMES[s.k])} down"${i === n - 1 ? ' disabled' : ''}>↓</button></span>`;
      return `<li class="mw-row ${cls}${end ? ' mw-end' : ''}" style="--d:${i}"><span class="mw-name">${esc(NAMES[s.k])}</span>${mv}<span class="mw-note">${shown || i === now ? esc(s.note) : ' '}</span></li>`;
    }).join('');
  }
  function result(res) {
    reqEl.textContent = 'Request: ' + REQS[req].label;
    if (!res) {
      statusEl.className = 'pill'; statusEl.textContent = '…';
      verdictEl.className = 'pill'; verdictEl.textContent = 'walking the pipeline';
      whyEl.textContent = ' ';
      return;
    }
    statusEl.className = 'pill ' + res.cls; statusEl.textContent = res.status;
    verdictEl.className = 'pill ' + res.cls; verdictEl.textContent = res.label;
    whyEl.textContent = res.why;
  }
  function update() {
    ++run;
    const res = simulate();
    draw(res, Infinity, -1); result(res);
  }
  async function send() {
    const id = ++run, res = simulate();
    result(null);
    const reached = res.steps.filter(s => s.kind !== 'skip').length;
    for (let i = 0; i < reached; i++) {
      draw(res, i, i);
      await sleep(340);
      if (id !== run) return;
    }
    draw(res, Infinity, -1); result(res);
  }

  list.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]');
    if (!b) return;
    const k = b.dataset.k, d = +b.dataset.d, i = order.indexOf(k), j = i + d;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    update();
    const same = $(`button[data-k="${k}"][data-d="${d}"]`, list);
    const target = same && !same.disabled ? same : $(`button[data-k="${k}"]:not(:disabled)`, list);
    if (target) target.focus();
  });
  $$('#mw-pre button').forEach(b => b.addEventListener('click', () => { order = PRESETS[b.dataset.p].slice(); update(); }));
  $('#mw-send').addEventListener('click', send);
  req = seg(root, 'm', m => { req = m; update(); }) || 'ok';
  update();
})();

/* ---------- cache stampede ---------- */
(() => {
  const root = $('#v-ca-stampede');
  if (!root) return;
  const N = 50, BASE = 200, PER = 40;   // illustrative: ms for one query alone, extra ms per query running alongside
  const grid = $('#ca-grid'), calls = $('#ca-calls'), slow = $('#ca-slow'), load = $('#ca-load'), sum = $('#ca-sum');
  grid.innerHTML = Array.from({ length: N }, () => '<i class="ca-dot"></i>').join('');
  const dots = $$('.ca-dot', grid);
  let mode = 'naive', run = 0;
  const fmt = ms => ms >= 1000 ? (ms / 1000).toFixed(1) + ' s' : ms + ' ms';
  const paint = cls => dots.forEach(d => { d.className = 'ca-dot' + (cls ? ' ' + cls : ''); });

  function done() {
    paint('d');
    if (mode === 'naive') {
      calls.textContent = N; slow.textContent = fmt(BASE + PER * (N - 1));
      load.className = ''; load.style.width = '100%';
      sum.textContent = '50 misses, so 50 identical queries for the same rate sheet. They all run at once, so each one is slower than a single query would be.';
    } else {
      calls.textContent = 1; slow.textContent = fmt(BASE);
      load.className = 'ok'; load.style.width = (100 / N) + '%';
      sum.textContent = 'One request runs the query. The other 49 wait for it and share its result, so the database sees a single call.';
    }
  }
  async function play() {
    const id = ++run;
    paint(''); calls.textContent = '0'; slow.textContent = '…';
    load.className = mode === 'naive' ? '' : 'ok'; load.style.width = '0%';
    sum.textContent = 'The key has expired. Requests are arriving…';
    if (mode === 'naive') {
      for (let i = 0; i < N; i++) {
        dots[i].className = 'ca-dot q'; calls.textContent = i + 1; load.style.width = ((i + 1) / N * 100) + '%';
        await sleep(18);
        if (id !== run) return;
      }
      await sleep(800);
      for (let i = 0; i < N; i++) {
        if (id !== run) return;
        dots[i].className = 'ca-dot d';
        await sleep(12);
      }
    } else {
      dots[0].className = 'ca-dot q'; calls.textContent = '1'; load.style.width = (100 / N) + '%';
      for (let i = 1; i < N; i++) {
        if (id !== run) return;
        dots[i].className = 'ca-dot w';
        await sleep(18);
      }
      await sleep(450);
    }
    if (id !== run) return;
    done();
  }
  mode = seg(root, 'm', m => { mode = m; play(); }) || 'naive';
  $('#ca-run').addEventListener('click', play);
  done();
})();

/* ---------- configuration layers ---------- */
(() => {
  const root = $('#v-cf-layers');
  if (!root) return;
  const KEYS = ['ConnectionStrings:Los', 'Logging:LogLevel:Default', 'RateService:BaseUrl', 'RateService:TimeoutSeconds', 'Features:NewServiceability', 'Valuation:ApiKey'];
  const LAYERS = [
    { id: 'json', name: () => 'appsettings.json', ents: () => [
      ['ConnectionStrings:Los', 'Server=.;Database=Los;Integrated Security=true'],
      ['Logging:LogLevel:Default', 'Information'],
      ['RateService:BaseUrl', 'https://rates.example.com/'],
      ['RateService:TimeoutSeconds', '15'],
      ['Features:NewServiceability', 'false'],
      ['Valuation:ApiKey', '']
    ] },
    { id: 'envjson', name: e => `appsettings.${e}.json`, ents: e => e === 'Development'
      ? [['Logging:LogLevel:Default', 'Debug'], ['RateService:BaseUrl', 'https://rates-test.example.com/'], ['Features:NewServiceability', 'true']]
      : [['Logging:LogLevel:Default', 'Warning']] },
    { id: 'secrets', name: () => 'User secrets', dev: true, ents: () => [
      ['ConnectionStrings:Los', 'Server=(localdb)\\mssqllocaldb;Database=Los;Trusted_Connection=true'],
      ['Valuation:ApiKey', 'dev-3f9c-local']
    ] },
    { id: 'env', name: () => 'Environment variables', ents: e => e === 'Development'
      ? [['RateService__TimeoutSeconds', '20']]
      : [['ConnectionStrings__Los', 'Server=tcp:los-sql-prod;Database=Los;Authentication=Active Directory Managed Identity'],
         ['Valuation__ApiKey', '•••••• (App Service setting)'],
         ['RateService__TimeoutSeconds', '20']] },
    { id: 'cmd', name: () => 'Command-line arguments', ents: () => [['--RateService:TimeoutSeconds', '30']] }
  ];
  const stack = $('#cf-stack'), body = $('#cf-body');
  const on = { json: true, envjson: true, secrets: true, env: true, cmd: true };
  let env = 'Development';
  const keyOf = raw => raw.replace(/^--/, '').replace(/__/g, ':');
  const blocked = L => !!L.dev && env !== 'Development';
  const active = L => on[L.id] && !blocked(L);
  const show = v => v === '' ? '""' : v;

  function compute() {
    const res = Object.fromEntries(KEYS.map(k => [k, []]));
    LAYERS.forEach(L => { if (active(L)) L.ents(env).forEach(([raw, val]) => res[keyOf(raw)].push({ L, val })); });
    return res;
  }
  function render(focusId) {
    const res = compute();
    stack.innerHTML = '<div class="cf-edge">Read last · wins</div>' + LAYERS.map((L, i) => [L, i]).reverse().map(([L, i]) => {
      const act = active(L), bl = blocked(L);
      const state = bl ? `not loaded in ${env}` : act ? 'on' : 'off';
      const ents = L.ents(env).map(([raw, val]) => {
        const key = keyOf(raw), trail = res[key];
        const cls = !act ? '' : trail[trail.length - 1].L === L ? 'cf-win' : 'cf-lost';
        const text = L.id === 'env' ? `${raw}=${val}` : L.id === 'cmd' ? `${raw}=${val}` : `${raw} = ${show(val)}`;
        const map = L.id === 'env' ? ` <span class="cf-map">→ ${esc(key)}</span>` : '';
        return `<div><span class="${cls}">${esc(text)}</span>${map}</div>`;
      }).join('') || '<div class="cf-none">(nothing set)</div>';
      return `<div class="cf-layer${act ? '' : ' cf-off'}"><button type="button" class="cf-tog" data-id="${L.id}" aria-pressed="${act}"${bl ? ' disabled' : ''}><span class="cf-n">${i + 1}</span><span>${esc(L.name(env))}</span><span class="pill cf-sw${act ? ' good' : ''}">${state}</span></button><div class="cf-ents">${ents}</div></div>`;
    }).join('') + '<div class="cf-edge">Read first</div>';
    body.innerHTML = KEYS.map(k => {
      const trail = res[k], last = trail[trail.length - 1];
      const missing = !last || last.val === '';
      const val = !last ? '(not set)' : show(last.val);
      const old = trail.slice(0, -1).map(t => `<s>${esc(show(t.val))}</s>`).join('');
      return `<tr><td><code>${esc(k)}</code></td><td><span class="cf-val">${esc(val)}</span>${missing ? ' <span class="pill bad">missing</span>' : ''}${old ? `<span class="cf-trail">${old}</span>` : ''}</td><td>${last ? esc(last.L.name(env)) : '—'}</td></tr>`;
    }).join('');
    if (focusId) { const b = $(`.cf-tog[data-id="${focusId}"]`, stack); if (b) b.focus(); }
  }
  stack.addEventListener('click', e => {
    const b = e.target.closest('.cf-tog');
    if (!b || b.disabled) return;
    on[b.dataset.id] = !on[b.dataset.id];
    render(b.dataset.id);
  });
  env = seg(root, 'm', m => { env = m; render(); }) || 'Development';
  render();
})();

/* ---------- trace waterfall ---------- */
(() => {
  const fig = $('#v-ob-trace'), wf = $('#ob-wf'), detail = $('#ob-detail');
  const totalEl = $('#ob-total'), spansEl = $('#ob-spans'), verdict = $('#ob-verdict');
  const TRACE = '7d3e1c0a9b2f48e6a1c5d4f3b2a19087';
  const SID = { root: 'a3f1c9e27b5d0846', loan: '5c2e8d14f09b3a67', liab: 'e81b4f0a6d273c95', lenders: '0c7a3e91d2b64f58', val: '9d04b7e3a15f6c28', cc: '2b6fa8d0c4e19357', bureau: 'f47c1e9b08a2d653', save: '6e93d2a5b7f0418c' };
  const KIND = { server: 'Server (incoming request)', sql: 'Client (SQL Server)', http: 'Client (HTTP)', int: 'Internal (custom ActivitySource)' };
  const fmt = v => Math.round(v).toLocaleString('en-AU') + ' ms';
  let mode = 'ok', sel = 'val', rows = [], total = 0, run = 0;

  function build(m) {
    const out = [];
    let t = 6;
    const step = (key, name, kind, depth, dur, more) => { out.push(Object.assign({ key, name, kind, depth, start: t, dur }, more)); t += dur + 4; };
    step('loan', 'SQL dbo.usp_GetLoanForSubmit', 'sql', 1, 24);
    if (m === 'n1') {
      step('liab', 'SQL SELECT … FROM Liabilities', 'sql', 1, 12);
      const s = t, parts = [];
      for (let i = 0; i < 30; i++) { parts.push([t, 6]); t += 8; }
      out.push({ key: 'lenders', name: '30 × SQL SELECT … FROM Lenders', kind: 'sql', depth: 1, start: s, dur: t - s - 2, parts, many: 30 });
      t += 2;
    } else {
      step('liab', 'SQL dbo.usp_GetLiabilities', 'sql', 1, 18);
    }
    step('val', 'HTTP POST valuation provider', 'http', 1, m === 'slow' ? 2400 : 240);
    const cc = { key: 'cc', name: 'CreditCheck', kind: 'int', depth: 1, start: t, dur: 100 };
    out.push(cc, { key: 'bureau', name: 'HTTP POST credit bureau', kind: 'http', depth: 2, start: t + 5, dur: 90, parent: cc });
    t += 104;
    step('save', 'SQL dbo.usp_SaveSubmission', 'sql', 1, 20);
    const root = { key: 'root', name: 'POST /api/loans/{id}/submit', kind: 'server', depth: 0, start: 0, dur: t - 4 + 6 };
    out.forEach(r => { if (!r.parent) r.parent = root; });
    out.unshift(root);
    return out;
  }

  function showDetail() {
    const r = rows.find(x => x.key === sel) || rows[0];
    const share = Math.round(r.dur / total * 100);
    const lines = [];
    if (r.many) {
      lines.push(`spans      ${r.many}, one per liability, about 6 ms each`);
      lines.push(`trace id   ${TRACE}`);
      lines.push(`parent id  ${SID.root}  (${r.parent.name})`);
      lines.push(`together   ${fmt(r.dur)}  (${share}% of the request)`);
      lines.push('');
      lines.push('<span class="ob-cm">-- one query per row: load the lenders in the first query (JOIN) instead</span>');
    } else {
      lines.push(`span       ${esc(r.name)}`);
      lines.push(`kind       ${KIND[r.kind]}`);
      lines.push(`trace id   ${TRACE}`);
      lines.push(`span id    ${SID[r.key]}`);
      lines.push(r.parent ? `parent id  ${SID[r.parent.key]}  (${esc(r.parent.name)})` : 'parent id  none: this is the root span of the trace');
      lines.push(`duration   ${fmt(r.dur)}${r.parent ? `  (${share}% of the request)` : ''}`);
      if (r.kind === 'http') {
        lines.push('');
        lines.push('<span class="ob-cm">-- header added to the outgoing request:</span>');
        lines.push(`traceparent: 00-<span class="ob-tr">${TRACE}</span>-<span class="ob-sp">${SID[r.key]}</span>-01`);
      }
    }
    detail.innerHTML = lines.join('\n');
  }

  function render(anim) {
    const id = ++run;
    rows = build(mode);
    total = rows[0].dur;
    if (!rows.some(r => r.key === sel)) sel = 'val';
    const pct = v => (v / total * 100).toFixed(3) + '%';
    const delay = s => anim ? ` ob-grow" style="animation-delay:${(s / total * 0.6).toFixed(2)}s;` : '" style="';
    const bar = (kind, s, d) => `<i class="ob-bar ob-k-${kind}${delay(s)}left:${pct(s)};width:${pct(d)}"></i>`;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map(p => `<span style="left:${p * 100}%">${fmt(Math.round(total * p / 10) * 10)}</span>`).join('');
    wf.innerHTML = rows.map(r => {
      const bars = r.parts ? r.parts.map(([s, d]) => bar(r.kind, s, d)).join('') : bar(r.kind, r.start, r.dur);
      return `<button type="button" class="ob-row${r.key === sel ? ' on' : ''}" data-k="${r.key}" aria-pressed="${r.key === sel}"><span class="ob-name" style="padding-left:${r.depth * 0.9}em" title="${esc(r.name)}">${esc(r.name)}</span><span class="ob-track">${bars}</span><span class="ob-ms">${fmt(r.dur)}</span></button>`;
    }).join('') + `<div class="ob-axis-row" aria-hidden="true"><span></span><span class="ob-axis">${ticks}</span><span></span></div>`;
    totalEl.textContent = fmt(total);
    spansEl.textContent = rows.reduce((n, r) => n + (r.many || 1), 0);
    const focus = rows.find(r => r.key === (mode === 'n1' ? 'lenders' : 'val'));
    const share = Math.round(focus.dur / total * 100);
    if (mode === 'n1') { verdict.className = 'pill bad'; verdict.textContent = `Same query 30 times · ${share}% of the request`; }
    else if (mode === 'slow') { verdict.className = 'pill bad'; verdict.textContent = `Valuation call · ${share}% of the request`; }
    else { verdict.className = 'pill good'; verdict.textContent = `Largest span: valuation call · ${share}%`; }
    if (id === run) showDetail();
  }

  wf.addEventListener('click', e => {
    const b = e.target.closest('.ob-row'); if (!b) return;
    sel = b.dataset.k;
    $$('.ob-row', wf).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    showDetail();
  });
  mode = seg(fig, 'm', m => { mode = m; render(true); });
  render(false);
})();

/* ---------- trace sampling ---------- */
(() => {
  const fig = $('#v-ob-sample'), grid = $('#ob-grid'), keptEl = $('#ob-kept'), errsEl = $('#ob-errs');
  const N = 1000, E = 20, RATE = 0.1;
  let mode = 'head', seed = 20261257, data = [];
  const cells = [];
  for (let i = 0; i < N; i++) { const c = document.createElement('i'); cells.push(c); }
  grid.append(...cells);

  // small seeded generator so the grid is the same on every load until "New traffic"
  function rng(a) {
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function traffic() {
    const r = rng(seed);
    data = Array.from({ length: N }, () => ({ err: false, pick: r() < RATE }));
    let placed = 0;
    while (placed < E) { const i = Math.floor(r() * N); if (!data[i].err) { data[i].err = true; placed++; } }
  }
  function render() {
    let kept = 0, errKept = 0;
    data.forEach((d, i) => {
      const keep = mode === 'all' || d.pick || (mode === 'tail' && d.err);
      if (keep) kept++;
      if (keep && d.err) errKept++;
      cells[i].className = d.err ? (keep ? 'ob-s-err' : 'ob-s-lost') : (keep ? 'ob-s-keep' : 'ob-s-drop');
    });
    keptEl.textContent = kept.toLocaleString('en-AU');
    errsEl.textContent = `${errKept} / ${E}`;
  }
  mode = seg(fig, 'm', m => { mode = m; render(); });
  $('#ob-reroll').addEventListener('click', () => { seed = (seed * 1103515245 + 12345) >>> 0; traffic(); render(); });
  traffic();
  render();
})();

/* ---------- migration map ---------- */
(() => {
  const root = $('#v-mg-map');
  if (!root) return;
  const from = $('#mg-from'), to = $('#mg-to'), meter = $('#mg-meter'), level = $('#mg-level'), steps = $('#mg-steps'), watch = $('#mg-watch');
  const LEVELS = ['', 'Small', 'Moderate', 'Medium', 'Large', 'Rewrite'];
  const PILL = ['', 'good', 'good', 'warn', 'bad', 'bad'];
  const MAP = {
    vblib: {
      from: 'VB.NET class library on .NET Framework 4.8',
      to: '.NET Standard 2.0, or multi-targeted net48;net10.0. It stays in VB.',
      e: 1,
      steps: ['Convert the project file to SDK-style', 'Set TargetFrameworks to net48;net10.0', 'Update packages that have no modern build', 'Run the tests against both targets'],
      watch: 'Any use of System.Web or HttpContext.Current has to move out of the library first.'
    },
    webforms: {
      from: 'Web Forms page (.aspx) with VB code-behind',
      to: 'A new Razor Page, MVC view or Blazor component, written in C#',
      e: 5,
      steps: ['Move business logic out of the code-behind into a shared library', 'Put an ASP.NET Core app with YARP in front of the old site', 'Rebuild the page in Razor', 'Switch that one route to the new app'],
      watch: 'ViewState, postbacks and server controls have no equivalent. The page is rebuilt, not converted.'
    },
    wcfsvc: {
      from: 'WCF service hosted by your app (other systems call it with SOAP)',
      to: 'CoreWCF (community port), or a new HTTP API or gRPC service',
      e: 4,
      steps: ['List the bindings and behaviours the service uses', 'Check CoreWCF supports them, or plan a new API', 'Keep the same contracts so callers don’t change', 'Run old and new side by side until callers move'],
      watch: 'Callers outside your control may need SOAP for years. Breaking the contract breaks them.'
    },
    wcfcli: {
      from: 'WCF client calling a third party’s SOAP service',
      to: 'Modern .NET with the System.ServiceModel client packages',
      e: 2,
      steps: ['Regenerate the proxy with dotnet-svcutil', 'Move binding settings from app.config into code', 'Test against the third party’s test endpoint'],
      watch: 'The system.serviceModel section of app.config is not read any more. Settings left there are ignored.'
    },
    winsvc: {
      from: 'VB.NET Windows service that sends XML to third parties',
      to: 'Worker Service: BackgroundService hosted with AddWindowsService',
      e: 2,
      steps: ['Move the OnStart timer loop into ExecuteAsync', 'Move app.config settings to appsettings.json', 'Load each XSLT once and reuse it', 'Install with sc.exe create, as before'],
      watch: 'XSLT files with msxsl:script blocks stop working. Move those functions into an extension object.'
    },
    asp: {
      from: 'Classic ASP page (.asp, VBScript)',
      to: 'A rewrite in Razor Pages. Classic ASP is not .NET, so nothing ports.',
      e: 5,
      steps: ['Leave it running on IIS behind the same proxy', 'Rewrite one page at a time', 'Share data through the database and stored procedures'],
      watch: 'Classic ASP session state is separate from ASP.NET session. Don’t count on passing values between them through session.'
    },
    winforms: {
      from: 'VB.NET WinForms desktop app',
      to: 'net10.0-windows. VB is supported for WinForms.',
      e: 2,
      steps: ['Convert to an SDK-style project with UseWindowsForms', 'Check each third-party control has a modern build', 'Open every form in the designer and test it'],
      watch: 'Runs on Windows only. Old control libraries with no modern build are the usual blocker.'
    }
  };
  function render(m, animate) {
    const d = MAP[m];
    from.textContent = d.from; to.textContent = d.to;
    meter.className = 'mg-meter l' + d.e;
    level.className = 'pill ' + PILL[d.e]; level.textContent = LEVELS[d.e];
    steps.innerHTML = d.steps.map((s, i) => `<li${animate ? ` class="pop" style="animation-delay:${i * 60}ms"` : ''}>${esc(s)}</li>`).join('');
    watch.textContent = d.watch;
  }
  const first = seg(root, 'm', m => render(m, true));
  render(first || 'vblib', false);
})();

/* ---------- JSON binding under different options ---------- */
(() => {
  const root = $('#v-sz-bind');
  if (!root) return;
  const jsonEl = $('#sz-json'), optsEl = $('#sz-opts'), body = $('#sz-body'), res = $('#sz-res'), why = $('#sz-why');
  const presets = $$('#sz-pre button');
  const PAYLOADS = {
    camel: [['loanId', '1042'], ['amount', '"650000.00"'], ['status', '"Approved"'], ['settlementDate', '"2026-12-15"']],
    pascal: [['LoanId', '1042'], ['Amount', '650000.00'], ['Status', '2'], ['SettlementDate', '"2026-12-15"']],
    snake: [['loan_id', '1042'], ['amount', '650000.00'], ['status', '"Approved"'], ['settlement_date', '"15/12/2026"']]
  };
  const OPTS = {
    def: { ci: false, pol: null, num: false, en: false, code: 'var options = new JsonSerializerOptions();\n// case-sensitive, exact C# names,\n// numbers must not be quoted' },
    ci: { ci: true, pol: null, num: false, en: false, code: 'var options = new JsonSerializerOptions\n{\n    PropertyNameCaseInsensitive = true\n};' },
    web: { ci: true, pol: 'camel', num: true, en: false, code: 'var options = JsonSerializerOptions.Web;\n// camelCase, case-insensitive,\n// numbers in quotes allowed' },
    webenum: { ci: true, pol: 'camel', num: true, en: true, code: 'var options = new JsonSerializerOptions(JsonSerializerDefaults.Web)\n{\n    Converters = { new JsonStringEnumConverter() }\n};' },
    snake: { ci: false, pol: 'snake', num: false, en: true, code: 'var options = new JsonSerializerOptions\n{\n    PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,\n    Converters = { new JsonStringEnumConverter() }\n};' }
  };
  const PROPS = [
    { name: 'LoanId', type: 'int', clr: 'System.Int32', def: '0' },
    { name: 'Amount', type: 'decimal', clr: 'System.Decimal', def: '0' },
    { name: 'Status', type: 'enum', clr: 'LoanStatus', def: 'Draft' },
    { name: 'SettlementDate', type: 'date', clr: 'System.DateOnly', def: '0001-01-01' }
  ];
  const STATUS = ['Draft', 'Submitted', 'Approved', 'Settled'];
  const policy = (p, n) => p === 'camel' ? n[0].toLowerCase() + n.slice(1)
    : p === 'snake' ? n.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase() : n;
  // returns [ok, shownValue]
  function read(prop, raw, o) {
    const isStr = raw[0] === '"', text = isStr ? raw.slice(1, -1) : raw;
    if (raw === 'null') return [false];
    if (prop.type === 'int') {
      if (!/^-?\d+$/.test(text) || (isStr && !o.num)) return [false];
      return [true, text];
    }
    if (prop.type === 'decimal') {
      if (!/^-?\d+(\.\d+)?$/.test(text) || (isStr && !o.num)) return [false];
      return [true, text];
    }
    if (prop.type === 'enum') {
      if (!isStr) return /^\d+$/.test(text) ? [true, STATUS[+text] || text] : [false];
      return o.en && STATUS.includes(text) ? [true, text] : [false];
    }
    return isStr && /^\d{4}-\d{2}-\d{2}$/.test(text) ? [true, text] : [false];
  }
  let mode = 'def', pay = 'camel';
  function render() {
    const o = OPTS[mode], data = PAYLOADS[pay];
    const rows = PROPS.map(p => {
      const want = policy(o.pol, p.name);
      const hit = data.find(([k]) => k === want || (o.ci && k.toLowerCase() === want.toLowerCase()));
      return { p, want, hit };
    });
    let fail = -1;
    // the reader stops at the first value it can't convert (payload order matches property order here)
    rows.forEach((r, i) => {
      if (fail >= 0) { r.state = 'skip'; return; }
      if (!r.hit) { r.state = 'default'; return; }
      const [ok, v] = read(r.p, r.hit[1], o);
      r.value = v;
      if (ok) r.state = 'bound'; else { fail = i; r.state = 'throw'; }
    });
    const used = new Set(rows.filter(r => r.hit).map(r => r.hit[0]));
    jsonEl.innerHTML = '{\n' + data.map(([k, v], i) =>
      `  <span class="${used.has(k) ? 'val' : 'usr'}">"${esc(k)}"</span>: ${esc(v)}${i < data.length - 1 ? ',' : ''}`).join('\n') + '\n}';
    optsEl.innerHTML = hl(o.code);
    body.innerHTML = rows.map(r => {
      const key = r.hit ? `<span class="sz-key">"${esc(r.hit[0])}"</span>` : `<span class="sz-key sz-dim">none matches "${esc(r.want)}"</span>`;
      let val, pill;
      if (fail >= 0) {
        val = '<span class="sz-dim">no object returned</span>';
        pill = r.state === 'throw' ? '<span class="pill bad">Throws</span>' : r.state === 'skip' ? '<span class="pill">Not reached</span>'
          : r.state === 'bound' ? '<span class="pill">Read, then lost</span>' : '<span class="pill">No match</span>';
      } else if (r.state === 'bound') {
        val = `<span class="sz-val">${esc(r.value)}</span>`; pill = '<span class="pill good">Bound</span>';
      } else {
        val = `<span class="sz-val">${esc(r.p.def)}</span>`; pill = '<span class="pill warn">Default, silently</span>';
      }
      return `<tr><td><code>${r.p.type === 'date' ? 'DateOnly' : r.p.type === 'enum' ? 'LoanStatus' : r.p.type} ${r.p.name}</code></td><td>${key}</td><td>${val}</td><td>${pill}</td></tr>`;
    }).join('');
    if (fail >= 0) {
      const r = rows[fail];
      res.className = 'pill bad'; res.textContent = 'JsonException';
      why.textContent = `The JSON value could not be converted to ${r.p.clr}. Path: $.${r.hit[0]}`;
    } else {
      const miss = rows.filter(r => r.state === 'default').length;
      if (miss) {
        res.className = 'pill warn'; res.textContent = `No error, ${miss} of 4 left at default`;
        why.textContent = miss === 4 ? 'Nothing matched, and Deserialize still returned an object. This is the silent failure.' : 'The call succeeded, so nothing tells you some values are missing.';
      } else {
        res.className = 'pill good'; res.textContent = 'All 4 bound';
        why.textContent = 'Every property found its key and every value had a form these options accept.';
      }
    }
  }
  mode = seg(root, 'm', m => { mode = m; render(); }) || mode;
  presets.forEach(b => b.addEventListener('click', () => {
    pay = b.dataset.p;
    presets.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    render();
  }));
  render();
})();

/* ---------- regex backtracking growth ---------- */
(() => {
  const root = $('#v-rx-bt');
  if (!root) return;
  const range = $('#rx-n'), out = $('#rx-n-out'), input = $('#rx-in'), cost = $('#rx-cost'), svg = $('#rx-svg'), res = $('#rx-res');
  const RATE = 1e8, LIMIT = 0.2 * RATE, MAXN = 40, TOP = 13;   // illustrative: 100M steps/s, 200 ms timeout
  let mode = 'bt';
  // steps for a naive backtracking engine rejecting n a's followed by "!"
  const nested = n => mode === 'nb' ? n + 2 : Math.pow(2, n + 1) - 1;
  const safe = n => mode === 'nb' ? n + 2 : 2 * n + 1;
  function fmtSteps(v) { return v >= 1e6 ? Math.round(v).toLocaleString('en-AU') : String(Math.round(v)); }
  function fmtTime(steps) {
    const s = steps / RATE;
    if (s < 0.001) return '< 1 ms';
    if (s < 1) return Math.round(s * 1000) + ' ms';
    if (s < 120) return s.toFixed(1) + ' s';
    if (s < 7200) return Math.round(s / 60) + ' min';
    if (s < 172800) return (s / 3600).toFixed(1) + ' h';
    if (s < 3.15e7) return Math.round(s / 86400) + ' days';
    return (s / 3.15e7).toFixed(1) + ' years';
  }
  const x = n => 44 + (n - 1) / (MAXN - 1) * 540;
  const y = v => 192 - Math.log10(Math.max(1, v)) / TOP * 180;
  const path = f => Array.from({ length: MAXN }, (_, i) => `${i ? 'L' : 'M'}${x(i + 1).toFixed(1)},${y(f(i + 1)).toFixed(1)}`).join('');
  function draw(n) {
    const grid = [[1, '1'], [1e3, '1k'], [1e6, '1M'], [1e9, '1G'], [1e12, '1T']].map(([v, l]) =>
      `<line class="rx-grid" x1="44" x2="584" y1="${y(v)}" y2="${y(v)}"/><text class="rx-lbl" x="38" y="${y(v) + 4}" text-anchor="end">${l}</text>`).join('');
    const xs = [1, 10, 20, 30, 40].map(v => `<text class="rx-lbl" x="${x(v)}" y="212" text-anchor="middle">${v}</text>`).join('');
    svg.innerHTML = grid + xs +
      `<line class="rx-to" x1="44" x2="584" y1="${y(LIMIT)}" y2="${y(LIMIT)}"/><text class="rx-to-lbl" x="50" y="${y(LIMIT) - 6}">200 ms timeout</text>` +
      `<line class="rx-cur" x1="${x(n)}" x2="${x(n)}" y1="10" y2="192"/>` +
      `<path class="rx-bad" d="${path(nested)}"/><path class="rx-good" d="${path(safe)}"/>` +
      `<circle class="rx-dot-bad" cx="${x(n)}" cy="${y(nested(n))}" r="4.5"/><circle class="rx-dot-good" cx="${x(n)}" cy="${y(safe(n))}" r="4.5"/>`;
  }
  function render() {
    const n = +range.value;
    out.textContent = n;
    input.textContent = 'Input: "' + 'a'.repeat(n) + '!"   (' + (n + 1) + ' characters)';
    const rows = [['^(a+)+$', nested(n), 'bad'], ['^a+$', safe(n), 'good']];
    const maxLog = Math.log10(Math.pow(2, MAXN + 1));
    cost.innerHTML = rows.map(([p, v, c]) =>
      `<span>${esc(p)}</span><span class="bar"><i class="${c}" style="width:${Math.max(2, Math.log10(v + 1) / maxLog * 100).toFixed(1)}%"></i></span><span>${fmtSteps(v)} steps · ${esc(fmtTime(v))}</span>`).join('');
    const slow = nested(n) > LIMIT;
    res.className = 'pill ' + (slow ? 'bad' : 'good');
    res.textContent = slow ? 'RegexMatchTimeoutException at 200 ms' : 'Rejected in ' + fmtTime(nested(n));
    draw(n);
  }
  mode = seg(root, 'm', m => { mode = m; render(); }) || mode;
  range.addEventListener('input', render);
  render();
})();

/* ---------- lost update: count++ vs Interlocked vs lock ---------- */
(() => {
  const EXPECTED = 4;
  const lanes = {
    A: { box: $('#cc-a'), op: $('#cc-a-op'), reg: $('#cc-a-reg') },
    B: { box: $('#cc-b'), op: $('#cc-b-op'), reg: $('#cc-b-reg') }
  };
  const mem = $('#cc-mem'), memVal = $('#cc-mem-val'), logEl = $('#cc-log');
  const countEl = $('#cc-final'), pill = $('#cc-lost'), code = $('#cc-code');
  const CODE = {
    plus: '_count++;   // read, add, write: three separate steps',
    inter: 'Interlocked.Increment(ref _count);   // one atomic step',
    lock: 'lock (_sync)\n{\n    _count++;   // same three steps, one thread at a time\n}'
  };
  function round(first, second) {
    return [[first, 'enter'], [second, 'wait'], [first, 'read'], [first, 'add'], [first, 'write'], [first, 'exit'],
      [second, 'enter'], [second, 'read'], [second, 'add'], [second, 'write'], [second, 'exit']];
  }
  // one fixed interleaving per mode; each thread increments twice
  const SCRIPT = {
    plus: [['A', 'read'], ['B', 'read'], ['A', 'add'], ['B', 'add'], ['A', 'write'], ['B', 'write'],
      ['A', 'read'], ['A', 'add'], ['A', 'write'], ['B', 'read'], ['B', 'add'], ['B', 'write']],
    inter: [['A', 'inc'], ['B', 'inc'], ['B', 'inc'], ['A', 'inc']],
    lock: [...round('A', 'B'), ...round('B', 'A')]
  };
  function simulate(mode) {
    let m = 0, lost = 0, waiting = null;
    const reg = { A: null, B: null }, seen = { A: 0, B: 0 };
    return SCRIPT[mode].map(([t, op]) => {
      const o = t === 'A' ? 'B' : 'A';
      let log, short, kind = '', memKind = '';
      if (op === 'read') { reg[t] = m; seen[t] = m; short = `read ${m}`; log = `reads count = ${m} into its copy`; }
      else if (op === 'add') { reg[t] += 1; short = 'copy + 1'; log = `adds 1 to its copy: ${reg[t]}`; }
      else if (op === 'write') {
        if (m !== seen[t]) { lost++; kind = 'cc-bad'; memKind = 'cc-lost'; log = `writes ${reg[t]}, wiping out ${o}’s increment`; }
        else { memKind = 'recv'; log = `writes ${reg[t]}`; }
        m = reg[t]; short = `write ${m}`;
      } else if (op === 'inc') { m += 1; memKind = 'recv'; kind = 'cc-ok'; short = `Increment → ${m}`; log = `Interlocked.Increment: count = ${m} in one step`; }
      else if (op === 'enter') { if (waiting === t) waiting = null; short = 'holds lock'; log = 'takes the lock'; }
      else if (op === 'wait') { waiting = t; kind = 'in'; short = `waiting for ${o}`; log = `tries the lock, waits for ${o}`; }
      else { reg[t] = null; short = 'released'; log = 'releases the lock'; }
      return { t, op, short, log, kind, memKind, m, lost, waiting, reg: { ...reg } };
    });
  }
  function reset() {
    ['A', 'B'].forEach(n => { const L = lanes[n]; L.box.classList.remove('ping', 'off'); L.op.textContent = 'ready'; L.reg.textContent = '–'; });
    mem.classList.remove('recv', 'cc-lost'); memVal.textContent = '0'; countEl.textContent = '0';
    logEl.innerHTML = ''; pill.className = 'pill'; pill.textContent = 'running';
  }
  function apply(f, i, total, instant) {
    ['A', 'B'].forEach(n => {
      const L = lanes[n];
      L.box.classList.toggle('ping', !instant && f.t === n && f.waiting !== n);
      L.box.classList.toggle('off', f.waiting === n);
      L.reg.textContent = f.reg[n] === null ? '–' : f.reg[n];
    });
    lanes[f.t].op.textContent = f.short;
    mem.classList.remove('recv', 'cc-lost');
    if (f.memKind && !instant) mem.classList.add(f.memKind);
    memVal.textContent = f.m; countEl.textContent = f.m;
    const line = document.createElement('div');
    if (f.kind) line.className = f.kind;
    line.textContent = `${String(i + 1).padStart(2, '0')}  ${f.t}  ${f.log}`;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
    if (!instant) pill.textContent = `step ${i + 1} of ${total}`;
  }
  function finish(last) {
    ['A', 'B'].forEach(n => lanes[n].box.classList.remove('ping', 'off'));
    mem.classList.remove('recv');
    mem.classList.toggle('cc-lost', last.m !== EXPECTED);
    const ok = last.lost === 0;
    pill.className = 'pill ' + (ok ? 'good' : 'bad');
    pill.textContent = ok ? 'no increments lost' : `${last.lost} increment${last.lost > 1 ? 's' : ''} lost`;
  }
  let mode = 'plus', run = 0;
  async function play(instant) {
    const id = ++run, frames = simulate(mode);
    code.innerHTML = hl(CODE[mode]);
    reset();
    for (let i = 0; i < frames.length; i++) {
      if (id !== run) return;
      apply(frames[i], i, frames.length, instant);
      if (!instant) await sleep(frames[i].op === 'wait' ? 560 : 440);
    }
    if (id !== run) return;
    finish(frames[frames.length - 1]);
  }
  mode = seg($('#v-cc-race'), 'm', m => { mode = m; play(false); });
  $('#cc-play').addEventListener('click', () => play(false));
  play(true);
})();

/* ---------- isolation levels: what session B sees ---------- */
(() => {
  const fig = $('#v-da-iso'), list = $('#da-steps');
  const com = $('#da-com'), unc = $('#da-unc'), lock = $('#da-lock'), uncCell = $('#da-uncc'), lockCell = $('#da-lockc');
  const saw = $('#da-saw'), waited = $('#da-wait'), verdict = $('#da-verdict');
  // row state: [committed value, uncommitted change, lock]
  const R0 = ['Pending', 'none', 'none'], R1 = ['Pending', "Status = 'Approved'", 'held by A'];
  const READ = {
    nolock: 'SELECT Status FROM dbo.Loans WITH (NOLOCK) WHERE Id = 42;',
    rc: 'SELECT Status FROM dbo.Loans WHERE Id = 42;',
    rcsi: 'SELECT Status FROM dbo.Loans WHERE Id = 42;   -- READ_COMMITTED_SNAPSHOT ON'
  };
  const OUT = {
    nolock: ['Approved', '0 s', 'bad', 'Dirty read'],
    rc: ['Pending', '3 s', 'warn', 'Correct, but blocked'],
    rcsi: ['Pending', '0 s', 'good', 'Correct, no wait']
  };
  function steps(m) {
    const read = {
      nolock: ["Returns 'Approved' at once. It ignored A’s lock and read the uncommitted change.", 'bad', 'Approved'],
      rc: ["Waits. A’s lock blocks the read until A commits or rolls back.", 'warn', 'waiting…'],
      rcsi: ["Returns 'Pending' at once, from the last committed version of the row.", 'good', 'Pending']
    }[m];
    const end = {
      nolock: ['', "B has already shown 'Approved' on screen. That value was never committed.", 'bad', 'Approved'],
      rc: ['-- the waiting SELECT now completes', "The lock is gone, so the read runs and returns 'Pending'.", 'good', 'Pending'],
      rcsi: ['', 'Nothing to correct. B saw committed data and never waited.', 'good', 'Pending']
    }[m];
    return [
      { who: 'A', sql: 'BEGIN TRAN;', note: 'Transaction opened.', row: R0 },
      { who: 'A', sql: "UPDATE dbo.Loans SET Status = 'Approved' WHERE Id = 42;", note: 'Loan 42 is changed but not committed. A now holds an exclusive lock on the row.', row: R1 },
      { who: 'B', sql: READ[m], note: read[0], cls: read[1], saw: read[2], row: R1 },
      { who: 'A', sql: '-- about 3 s of other work in the same transaction', note: 'The transaction is still open, so the lock is still held.', row: R1, slow: true },
      { who: 'A', sql: 'ROLLBACK;', note: 'The change is undone and the lock released.', row: R0 },
      { who: 'B', sql: end[0], note: end[1], cls: end[2], saw: end[3], row: R0 }
    ];
  }
  function stepHtml(s) {
    const chip = `<span class="chip ${s.who === 'A' ? 'c1' : 'c4'}">${s.who}</span>`;
    const code = s.sql ? `<code>${esc(s.sql)}</code>` : '';
    return `<li class="da-step${s.cls ? ' da-' + s.cls : ''}">${chip}<div class="da-body">${code}<p class="da-res">${esc(s.note)}</p></div></li>`;
  }
  function setRow(r) {
    com.textContent = r[0]; unc.textContent = r[1]; lock.textContent = r[2];
    uncCell.classList.toggle('da-hot', r[1] !== 'none');
    lockCell.classList.toggle('da-hot', r[2] !== 'none');
  }
  function setOut(o) {
    saw.textContent = o[0]; waited.textContent = o[1];
    verdict.className = 'pill ' + o[2]; verdict.textContent = o[3];
  }
  let mode = 'nolock', run = 0;
  async function play(animate) {
    const id = ++run, S = steps(mode);
    list.innerHTML = S.map(stepHtml).join('');
    if (!animate || RM) { setRow(S[S.length - 1].row); setOut(OUT[mode]); return; }
    const li = $$('.da-step', list);
    setOut(['–', '0 s', '', 'running']);
    for (let i = 0; i < S.length; i++) {
      if (id !== run) return;
      const s = S[i];
      li.forEach((x, j) => { x.classList.toggle('da-todo', j > i); x.classList.toggle('da-now', j === i); });
      setRow(s.row);
      if (s.saw) saw.textContent = s.saw;
      if (mode === 'rc' && i >= 2 && i < S.length - 1) waited.textContent = 'waiting…';
      await sleep(s.slow ? 1400 : 750);
    }
    if (id !== run) return;
    li.forEach(x => x.classList.remove('da-now'));
    setOut(OUT[mode]);
  }
  mode = seg(fig, 'm', m => { mode = m; play(true); });
  $('#da-play').addEventListener('click', () => play(true));
  play(false);
})();

/* ---------- rowversion: lost update vs optimistic check ---------- */
(() => {
  const fig = $('#v-da-rv'), list = $('#da-rv-steps');
  const amt = $('#da-rv-amt'), amtCell = $('#da-rv-amtc'), pur = $('#da-rv-pur'), ver = $('#da-rv-ver'), verdict = $('#da-rv-verdict');
  const V1 = '0x…07D1', V2 = '0x…0A3F', V3 = '0x…0B12';
  function render(m) {
    const rv = m === 'rv';
    const where = rv ? `WHERE Id = 1001 AND RowVersion = ${V1}` : 'WHERE Id = 1001';
    const S = [
      ['O1', 'c1', 'Opens application 1001', '', `Sees $500,000 · Purchase · RowVersion ${V1}`, ''],
      ['O2', 'c4', 'Opens application 1001', '', `Sees $500,000 · Purchase · RowVersion ${V1}`, ''],
      ['O1', 'c1', 'Raises the amount and saves', `UPDATE dbo.Applications SET Amount = 520000, Purpose = 'Purchase'\n${where};`, `1 row updated. RowVersion is now ${V2}.`, 'good'],
      ['O2', 'c4', 'Changes the purpose and saves (screen still shows $500,000)', `UPDATE dbo.Applications SET Amount = 500000, Purpose = 'Refinance'\n${where};`,
        rv ? '0 rows updated: the RowVersion no longer matches. O2 is told to reload.' : '1 row updated. O1’s new amount is overwritten with $500,000.', rv ? 'good' : 'bad']
    ];
    list.innerHTML = S.map(([who, c, title, sql, res, cls], i) =>
      `<li class="da-step pop${cls ? ' da-' + cls : ''}" style="animation-delay:${i * 0.08}s"><span class="chip ${c}">${who}</span><div class="da-body"><p class="da-t">${esc(title)}</p>${sql ? `<code>${esc(sql)}</code>` : ''}<p class="da-res">${esc(res)}</p></div></li>`).join('');
    amt.textContent = rv ? '$520,000' : '$500,000';
    pur.textContent = rv ? 'Purchase' : 'Refinance';
    ver.textContent = rv ? V2 : V3;
    amtCell.classList.toggle('da-ok', rv);
    amtCell.classList.toggle('da-lost', !rv);
    verdict.className = 'pill ' + (rv ? 'good' : 'bad');
    verdict.textContent = rv ? 'Conflict caught: no change lost' : 'Lost update: O1’s amount is gone';
  }
  render(seg(fig, 'm', render));
})();

/* ---------- CSRF forged post (security) ---------- */
(() => {
  const root = $('#v-sc-csrf');
  if (!root) return;
  const req = $('#sc-req'), steps = $('#sc-steps'), res = $('#sc-res'), why = $('#sc-why'), btn = $('#sc-play');
  const bx = { evil: $('#sc-b-evil'), browser: $('#sc-b-browser'), app: $('#sc-b-app') };
  let af = 'off', ss = 'none', run = 0;

  // steps: [box, tone, text]; out: [pill class, label, explanation]
  function scenario() {
    const cookie = ss === 'none';
    const s = [
      ['browser', '', 'The broker signs in to app.lender.example. The browser stores the sign-in cookie.'],
      ['evil', '', 'In another tab, the broker opens win-a-prize.example. A hidden form there posts itself to the lending app.'],
      cookie
        ? ['browser', 'bad', 'The browser attaches the sign-in cookie, because it is marked SameSite=None.']
        : ['browser', 'good', 'The browser leaves the sign-in cookie off: SameSite=Lax holds it back on a cross-site POST.']
    ];
    let out;
    if (!cookie) {
      s.push(['app', 'good', 'The app sees no signed-in user and sends the request to the sign-in page.']);
      out = af === 'on'
        ? ['good', '302 · to sign-in', 'Stopped by the browser. If the cookie ever does get through, the token check is still waiting.']
        : ['warn', '302 · to sign-in', 'The browser saved you this time. A sibling subdomain, an old browser, or a GET that changes data would get the cookie through.'];
    } else if (af === 'off') {
      s.push(['app', 'bad', 'The cookie is valid and nothing else is checked, so the app runs the action as the broker.']);
      out = ['bad', '200 · Disbursement approved', '$250,000 sent to the attacker’s payee. Nothing in the request showed it came from another site.'];
    } else {
      s.push(['app', 'good', 'The cookie is valid, but the form has no __RequestVerificationToken. The attacker’s page had no way to read one.']);
      out = ['good', '400 · Bad Request', 'Rejected before the handler ran. No money moved.'];
    }
    return { cookie, s, out };
  }

  function renderReq(sc) {
    const lines = [
      esc('POST /loans/1042/disburse HTTP/1.1'),
      esc('Host: app.lender.example'),
      esc('Origin: https://win-a-prize.example'),
      esc('Content-Type: application/x-www-form-urlencoded'),
      sc.cookie
        ? `<span class="sc-hit">${esc('Cookie: .AspNetCore.Cookies=CfDJ8Nq4…')}</span>  <span class="cm">${esc('<- rides along')}</span>`
        : `<span class="cm">${esc('(no Cookie header: SameSite=Lax kept it at home)')}</span>`,
      '',
      esc('amount=250000&payee=attacker'),
      af === 'on'
        ? `<span class="sc-miss">${esc('(no __RequestVerificationToken field: the other site cannot read it)')}</span>`
        : `<span class="cm">${esc('(antiforgery off: nothing looks for a token)')}</span>`
    ];
    req.innerHTML = lines.join('\n');
  }

  const li = (st, anim) => `<li class="${st[1] ? 'sc-' + st[1] : ''}${anim ? ' pop' : ''}">${esc(st[2])}</li>`;

  function clearBoxes() { Object.values(bx).forEach(b => b.classList.remove('ping', 'recv', 'sc-hurt')); }

  function setOut(out) {
    res.className = 'pill ' + out[0]; res.textContent = out[1]; why.textContent = out[2];
    bx.app.classList.add(out[0] === 'bad' ? 'sc-hurt' : 'recv');
  }

  async function play(animate) {
    const id = ++run, sc = scenario();
    renderReq(sc);
    clearBoxes();
    if (!animate) { steps.innerHTML = sc.s.map(st => li(st, false)).join(''); setOut(sc.out); return; }
    steps.innerHTML = '';
    res.className = 'pill'; res.textContent = 'Sending…'; why.textContent = '';
    for (const st of sc.s) {
      if (id !== run) return;
      clearBoxes();
      bx[st[0]].classList.add('ping');
      steps.insertAdjacentHTML('beforeend', li(st, true));
      await sleep(750);
    }
    if (id !== run) return;
    clearBoxes();
    setOut(sc.out);
  }

  af = seg(root, 'm', v => { af = v; play(false); });
  ss = seg(root, 's', v => { ss = v; play(false); });
  btn.addEventListener('click', () => play(true));
  play(false);
})();

/* ---------- offset vs keyset paging (apidesign) ---------- */
(() => {
  const root = $('#v-ap-page');
  if (!root) return;
  const SIZE = 4, START = [120, 119, 118, 117, 116, 115, 114, 113, 112, 111], ADDED = [122, 121], REMOVED = [119, 118];
  const p1El = $('#ap-p1'), evEl = $('#ap-ev'), p2El = $('#ap-p2'), listEl = $('#ap-list'), sqlEl = $('#ap-sql'), res = $('#ap-res'), note = $('#ap-note'), btn = $('#ap-play');
  let mode = 'offset', ev = 'add', run = 0;

  function compute() {
    const page1 = START.slice(0, SIZE), last = page1[SIZE - 1];
    const added = ev === 'add' ? ADDED : [], removed = ev === 'del' ? REMOVED : [];
    const now = [...added, ...START.filter(id => !removed.includes(id))];
    const page2 = mode === 'offset' ? now.slice(SIZE, SIZE * 2) : now.filter(id => id < last).slice(0, SIZE);
    const dups = page2.filter(id => page1.includes(id));
    const expected = now.filter(id => id < last).slice(0, SIZE);
    const low = Math.min(...page2);
    const skipped = expected.filter(id => !page2.includes(id) && id > low);
    return { page1, last, added, removed, page2, dups, skipped };
  }

  const chip = (id, cls, anim, i) => `<span class="chip ${cls}${anim ? ' pop' : ''}"${anim ? ` style="animation-delay:${(i * 0.09).toFixed(2)}s"` : ''}>#${id}</span>`;
  const wait = t => `<span class="ap-wait">${esc(t)}</span>`;

  function sqlText(c) {
    return mode === 'offset'
      ? `-- page 2: skip the first ${SIZE} rows of the list as it is now\nSELECT Id, Applicant FROM dbo.Applications\nORDER BY Id DESC\nOFFSET ${SIZE} ROWS FETCH NEXT ${SIZE} ROWS ONLY;`
      : `-- page 2: the ${SIZE} rows after the last Id the client saw\nSELECT TOP (${SIZE}) Id, Applicant FROM dbo.Applications\nWHERE Id < @LastId          -- @LastId = ${c.last}, from the continuation token\nORDER BY Id DESC;`;
  }

  // stage 0: page 1 read; 1: rows change; 2: page 2 read
  function draw(stage, anim) {
    const c = compute();
    p1El.innerHTML = c.page1.map((id, i) => chip(id, 'c1', anim && stage === 0, i)).join('');

    if (stage < 1) evEl.innerHTML = wait('waiting…');
    else if (ev === 'add') evEl.innerHTML = c.added.map((id, i) => chip(id, 'c4', anim && stage === 1, i)).join('') + wait('submitted');
    else evEl.innerHTML = c.removed.map((id, i) => chip(id, 'ap-gone', anim && stage === 1, i)).join('') + wait('withdrawn, deleted');

    const all = stage >= 1 ? [...c.added, ...START] : START;
    listEl.innerHTML = all.map(id => {
      let cls = 'ap-plain';
      if (stage >= 1 && c.removed.includes(id)) cls = 'ap-gone';
      else if (stage >= 2 && c.dups.includes(id)) cls = 'ap-dup';
      else if (stage >= 2 && c.skipped.includes(id)) cls = 'ap-skip';
      else if (stage >= 2 && c.page2.includes(id)) cls = 'c2';
      else if (c.page1.includes(id)) cls = 'c1';
      else if (c.added.includes(id)) cls = 'c4';
      return chip(id, cls, anim && stage === 1 && c.added.includes(id), 0);
    }).join('');

    if (stage < 2) {
      p2El.innerHTML = wait('not read yet');
      res.className = 'pill'; res.textContent = 'Reading…'; note.textContent = '';
    } else {
      p2El.innerHTML = c.page2.map((id, i) => chip(id, c.dups.includes(id) ? 'ap-dup' : 'c2', anim, i)).join('');
      if (c.dups.length) { res.className = 'pill bad'; res.textContent = c.dups.length + ' rows shown twice'; note.textContent = 'Shown on both pages: ' + c.dups.map(id => '#' + id).join(', '); }
      else if (c.skipped.length) { res.className = 'pill bad'; res.textContent = c.skipped.length + ' rows never shown'; note.textContent = 'Skipped between the pages: ' + c.skipped.map(id => '#' + id).join(', '); }
      else { res.className = 'pill good'; res.textContent = 'The right next ' + SIZE + ' rows'; note.textContent = 'Nothing repeated, nothing missed.'; }
    }
    sqlEl.innerHTML = hlSql(sqlText(c));
  }

  async function play() {
    const id = ++run;
    for (let stage = 0; stage <= 2; stage++) {
      if (id !== run) return;
      draw(stage, true);
      if (stage < 2) await sleep(900);
    }
  }
  function still() { ++run; draw(2, false); }

  mode = seg(root, 'm', v => { mode = v; still(); });
  ev = seg(root, 'e', v => { ev = v; still(); });
  btn.addEventListener('click', play);
  still();
})();

/* ---------- Web Forms page lifecycle + ViewState meter ---------- */
(() => {
  const fig = $('#v-wf-life');
  if (!fig) return;
  const list = $('#wf-stages'), note = $('#wf-note'), btn = $('#wf-play');
  const dbEl = $('#wf-db'), fromEl = $('#wf-from');
  const VS_ON = 52800, VS_OFF = 1240, GRID_HTML = 64000, SCALE = 64000;   // illustrative bytes
  const B = n => n.toLocaleString('en-AU') + ' B';
  const STAGES = [
    { k: 'preinit', name: 'PreInit', runs: () => true,
      note: () => 'Set the master page or theme here. Nothing from the form or ViewState is available yet.' },
    { k: 'init', name: 'Init', runs: () => true,
      note: () => 'Controls from the markup exist with their markup values. Create dynamic controls here, on every request.' },
    { k: 'loadvs', name: 'LoadViewState', runs: m => m === 'post',
      note: (m, v) => m === 'get' ? 'Skipped: a first load has no __VIEWSTATE to read.'
        : v === 'on' ? 'Reads __VIEWSTATE: the grid rebuilds its 200 rows without touching the database. Posted form values load straight after.'
        : 'Reads __VIEWSTATE, but the grid saved nothing, so it is empty until you bind it. Posted form values load straight after.' },
    { k: 'load', name: 'Load', runs: () => true,
      note: (m, v) => m === 'get' ? 'IsPostBack is False: load the loans (1 database call) and bind the grid.'
        : v === 'on' ? 'IsPostBack is True: skip binding. The grid already has its rows from ViewState.'
        : 'The grid is empty, so bind it again on every request (1 database call), before the click handlers run.' },
    { k: 'events', name: 'Postback events', runs: m => m === 'post',
      note: m => m === 'get' ? 'Skipped: nothing was clicked.'
        : 'btnApprove_Click or gvLoans_RowCommand runs now, after Load, so it sees the values the user posted.' },
    { k: 'prerender', name: 'PreRender', runs: () => true,
      note: () => 'Last chance to change what the page shows, after every click handler. Tasks from RegisterAsyncTask run straight after this stage.' },
    { k: 'savevs', name: 'SaveViewState', runs: () => true,
      note: (m, v) => v === 'on' ? 'Writes the grid rows and other changed values into __VIEWSTATE: ' + B(VS_ON) + '.'
        : 'The grid is left out, so __VIEWSTATE holds only the other controls: ' + B(VS_OFF) + '.' },
    { k: 'render', name: 'Render', runs: () => true,
      note: () => 'Writes the HTML: ' + B(GRID_HTML) + ' for the grid, plus the hidden __VIEWSTATE field.' }
  ];
  list.innerHTML = STAGES.map(s => `<li class="wf-st" data-k="${s.k}"><button type="button" data-k="${s.k}" aria-pressed="false"><b>${s.name}</b><small></small></button></li>`).join('');
  const items = $$('.wf-st', list);
  let run = 0, sel = 'load', cur = null;
  let mode = seg(fig, 'm', m => { mode = m; ++run; cur = null; update(); });
  let vs = seg(fig, 'v', v => { vs = v; ++run; cur = null; update(); });

  function setBar(id, bytes, cls) {
    const i = $('#' + id);
    i.style.width = Math.min(100, bytes / SCALE * 100) + '%';
    if (cls) i.className = cls;
    $('#' + id + '-v').textContent = B(bytes);
  }
  function update() {
    items.forEach((li, idx) => {
      const s = STAGES[idx], runs = s.runs(mode);
      li.classList.toggle('wf-skip', !runs);
      li.classList.toggle('wf-sel', s.k === sel);
      li.classList.toggle('wf-cur', s.k === cur);
      $('button', li).setAttribute('aria-pressed', s.k === sel ? 'true' : 'false');
      $('small', li).textContent = runs ? 'runs' : 'skipped';
    });
    const s = STAGES.find(x => x.k === sel);
    note.innerHTML = `<b>${esc(s.name)}</b> ${esc(s.note(mode, vs))}`;
    const size = vs === 'on' ? VS_ON : VS_OFF, sizeCls = vs === 'on' ? 'bad' : 'good';
    setBar('wf-down', size, sizeCls);
    setBar('wf-up', mode === 'post' ? size : 0, sizeCls);
    setBar('wf-html', GRID_HTML);
    const fromVs = mode === 'post' && vs === 'on';
    dbEl.textContent = fromVs ? '0' : '1';
    fromEl.textContent = fromVs ? 'ViewState' : 'database';
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]');
    if (!b) return;
    ++run; cur = null; sel = b.dataset.k; update();
  });
  btn.addEventListener('click', async () => {
    const id = ++run;
    for (const s of STAGES) {
      sel = cur = s.k; update();
      await sleep(s.runs(mode) ? 1100 : 500);
      if (id !== run) return;
    }
    cur = null; update();
  });
  update();
})();

/* ---------- COM objects: release vs leave to the GC ---------- */
(() => {
  const fig = $('#v-ci-rcw');
  if (!fig) return;
  const chart = $('#ci-chart'), btn = $('#ci-play');
  const reqEl = $('#ci-req'), liveEl = $('#ci-live'), peakEl = $('#ci-peak'), verdict = $('#ci-verdict');
  const N = 60, GC_AT = 40, PER = 3, MAX = 120;   // GC runs after request 40 (illustrative)
  const LEAK = { release: 0, dots: 1, gc: 3 };
  const VERDICT = {
    release: ['good', 'Flat: every object released when the request ends'],
    dots: ['warn', 'Climbs by 1 per request: the hidden schedule wrapper'],
    gc: ['bad', 'Climbs by 3 per request until a GC happens to run']
  };
  chart.innerHTML = Array.from({ length: N }, (_, k) =>
    `<span class="ci-col${k === GC_AT ? ' ci-gc' : ''}"><i class="ci-fly"></i><i class="ci-leak"></i></span>`).join('');
  const cols = $$('.ci-col', chart);
  let mode = 'release', shown = N, playing = false, visible = true, timer = 0;

  // leaked objects still alive when request i (1-based) starts
  const leakedBefore = i => LEAK[mode] * (i <= GC_AT ? i - 1 : i - 1 - GC_AT);

  function draw() {
    let peak = 0;
    cols.forEach((c, k) => {
      const i = k + 1, on = i <= shown, leak = on ? leakedBefore(i) : 0;
      c.classList.toggle('ci-future', !on);
      c.children[0].style.height = (on ? PER / MAX * 100 : 0) + '%';
      c.children[1].style.height = leak / MAX * 100 + '%';
      if (on) peak = Math.max(peak, leak + PER);
    });
    reqEl.textContent = shown;
    liveEl.textContent = shown ? leakedBefore(shown + 1) : 0;
    peakEl.textContent = peak;
    const [cls, text] = VERDICT[mode];
    verdict.className = 'pill ' + cls;
    verdict.textContent = text;
    btn.textContent = playing ? 'Pause' : 'Play';
  }
  function step() {
    shown++;
    if (shown >= N) { shown = N; playing = false; sync(); }
    draw();
  }
  function sync() {
    const want = playing && visible;
    if (want && !timer) timer = setInterval(step, 120);
    else if (!want && timer) { clearInterval(timer); timer = 0; }
  }
  mode = seg(fig, 'm', m => { mode = m; playing = false; shown = N; sync(); draw(); }) || mode;
  btn.addEventListener('click', () => {
    if (playing) { playing = false; sync(); draw(); return; }
    if (shown >= N) shown = 0;
    if (RM) { shown = N; draw(); return; }
    playing = true; sync(); draw();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; sync(); }), { threshold: 0.2 }).observe(fig);
  }
  draw();
})();

/* ---------- generics: reflection cost bars ---------- */
(() => {
  const root = $('#v-gn-cost');
  if (!root) return;
  const box = $('#gn-bars', root), done = $('#gn-done', root), btn = $('#gn-play', root);
  // illustrative relative cost per call, direct = 1
  const ROWS = [
    { name: 'direct call', note: 'plain C#', x: 1 },
    { name: 'GetProperty + GetValue', note: 'name lookup, type checks, boxing: every call', x: 150 },
    { name: 'cached PropertyInfo', note: 'type checks and boxing: every call', x: 30 },
    { name: 'typed delegate', note: 'reflection once, then a normal call', x: 2 },
    { name: 'source-generated', note: 'plain C# written at build time', x: 1 }
  ];
  const MAX = Math.max(...ROWS.map(r => r.x));
  const pct = v => Math.max(1, v / MAX * 100);
  box.innerHTML = ROWS.map((r, i) => `<span class="gn-lbl">${esc(r.name)}<small>${esc(r.note)}</small></span>`
    + `<div class="bar"><i class="${r.x > 10 ? 'bad' : 'good'}" data-i="${i}"></i></div>`
    + `<span class="gn-x" data-i="${i}"></span>`).join('');
  const bars = $$('.bar i', box), vals = $$('.gn-x', box);
  function show(t) {   // t = elapsed time, in units of one direct call's million calls
    let n = 0;
    ROWS.forEach((r, i) => {
      const fin = t >= r.x;
      bars[i].style.width = pct(Math.min(t, r.x)) + '%';
      vals[i].textContent = fin ? r.x + '×' : 'running…';
      if (fin) n++;
    });
    done.textContent = n + ' of ' + ROWS.length;
  }
  let run = 0;
  async function play() {
    const id = ++run;
    btn.disabled = true;
    const steps = 60;
    for (let s = 0; s <= steps; s++) {
      if (id !== run) return;
      show(MAX * s / steps);
      await sleep(45);
    }
    if (id === run) btn.disabled = false;
  }
  btn.addEventListener('click', play);
  show(MAX);
})();

/* ---------- strings: += vs StringBuilder ---------- */
(() => {
  const root = $('#v-tx-concat');
  if (!root) return;
  const range = $('#tx-n'), out = $('#tx-n-out'), cost = $('#tx-cost'), body = $('#tx-body'), svg = $('#tx-svg'), ratio = $('#tx-ratio');
  const STEPS = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
  const L = 20, LOH = 85000, MAXN = 10000;   // characters per part, LOH threshold in bytes
  const fmtN = v => v.toLocaleString('en-AU');
  function fmtB(b) {
    if (b >= 1e9) return (b / 1e9).toFixed(2) + ' GB';
    if (b >= 1e6) return (b / 1e6).toFixed(1) + ' MB';
    if (b >= 1e3) return (b / 1e3).toFixed(1) + ' KB';
    return Math.round(b) + ' B';
  }
  // += : pass i builds a new string of L*i chars and copies all of it
  function plus(n) {
    const firstBig = Math.ceil(LOH / (2 * L));
    return { copied: 2 * L * n * (n + 1) / 2, allocs: n, loh: Math.max(0, n - firstBig + 1) };
  }
  // StringBuilder: chunks grow up to 8,000 chars; each char copied in once, then once more by ToString()
  function builder(n) {
    const total = L * n;
    let cap = 16, chunks = 1;
    while (cap < total) { cap += Math.max(16, Math.min(cap, 8000)); chunks++; }
    return { copied: 4 * total, allocs: chunks + 1, loh: 2 * total >= LOH ? 1 : 0 };
  }
  const x = n => 60 + n / MAXN * 520;
  const YMAX = plus(MAXN).copied;
  const y = v => 190 - v / YMAX * 176;
  const path = f => Array.from({ length: 51 }, (_, i) => {
    const n = i * MAXN / 50;
    return `${i ? 'L' : 'M'}${x(n).toFixed(1)},${y(f(n).copied).toFixed(1)}`;
  }).join('');
  const staticSvg = (() => {
    const grid = [0, 0.5e9, 1e9, 1.5e9, 2e9].map(v =>
      `<line class="tx-grid" x1="60" x2="580" y1="${y(v)}" y2="${y(v)}"/><text class="tx-lbl" x="54" y="${y(v) + 4}" text-anchor="end">${v ? (v / 1e9) + ' GB' : '0'}</text>`).join('');
    const xs = [0, 2500, 5000, 7500, 10000].map(v => `<text class="tx-lbl" x="${x(v)}" y="210" text-anchor="middle">${fmtN(v)}</text>`).join('');
    return grid + xs + `<text class="tx-lbl" x="580" y="${y(2e9) - 2}" text-anchor="end">bytes copied</text>` +
      `<path class="tx-bad" d="${path(plus)}"/><path class="tx-good" d="${path(builder)}"/>`;
  })();
  function render() {
    const n = STEPS[+range.value];
    out.textContent = fmtN(n);
    const p = plus(n), b = builder(n);
    const max = Math.max(p.copied, b.copied);
    const rows = [['+=', p, 'bad'], ['StringBuilder', b, 'good']];
    cost.innerHTML = rows.map(([name, r, c]) =>
      `<span>${esc(name)}</span><span class="bar"><i class="${c}" style="width:${Math.max(1, r.copied / max * 100).toFixed(1)}%"></i></span><span>${fmtB(r.copied)}</span>`).join('');
    body.innerHTML = rows.map(([name, r]) =>
      `<tr><td><code>${esc(name)}</code></td><td class="tx-num">${fmtN(Math.round(r.copied))} B</td><td class="tx-num">${fmtN(r.allocs)}</td><td class="tx-num">${fmtN(r.loh)}</td></tr>`).join('');
    const k = p.copied / b.copied;
    ratio.className = 'pill ' + (k >= 10 ? 'bad' : k >= 2 ? 'warn' : 'good');
    ratio.textContent = `+= copies ${k >= 10 ? fmtN(Math.round(k)) : k.toFixed(1)}× more bytes`;
    svg.innerHTML = staticSvg +
      `<line class="tx-cur" x1="${x(n)}" x2="${x(n)}" y1="14" y2="190"/>` +
      `<circle class="tx-dot-bad" cx="${x(n)}" cy="${y(p.copied)}" r="4.5"/><circle class="tx-dot-good" cx="${x(n)}" cy="${y(b.copied)}" r="4.5"/>`;
  }
  $$('#tx-pre button').forEach(btn => btn.addEventListener('click', () => {
    range.value = STEPS.indexOf(+btn.dataset.n);
    render();
  }));
  range.addEventListener('input', render);
  render();
})();

/* ---------- streams: memory while reading a big file ---------- */
(() => {
  const root = $('#v-io-mem');
  if (!root) return;
  const svg = $('#io-svg'), btn = $('#io-play'), prog = $('#io-prog'), nowEl = $('#io-now'), peakEl = $('#io-peak'), note = $('#io-note');
  const sizes = $$('#io-pre button');
  let mode = 'all', size = 100, run = 0;
  // illustrative memory (MB) at progress p (0..1) for a file of s MB
  const memAll = (p, s) =>
    p < 0.3 ? 2 * s * p / 0.3 :                                // reading into one string, 2 bytes per char
    p < 0.45 ? 2 * s + 2.2 * s * (p - 0.3) / 0.15 :            // Split: every line copied again, plus the array
    p < 0.95 ? 4.2 * s :                                        // processing: all of it stays alive
    4.2 * s * (1 - (p - 0.95) / 0.05);                          // method returns, the GC frees it
  const memLines = p => p >= 0.98 ? 0 : 0.2 + 0.25 * ((p * 40) % 1);   // buffer + current line, gen 0 saw-tooth
  const mem = (m, p) => m === 'all' ? memAll(p, size) : memLines(p);
  function fmtMB(v) {
    if (v >= 1000) return (v / 1000).toFixed(1) + ' GB';
    if (v >= 1) return Math.round(v) + ' MB';
    if (v > 0) return Math.round(v * 1000) + ' KB';
    return '0 MB';
  }
  const x = p => 60 + p * 520;
  const yMax = () => 4.6 * size;
  const y = v => 190 - v / yMax() * 176;
  const path = (m, upTo) => {
    const pts = [];
    for (let i = 0; i <= 200; i++) { const p = i / 200; if (p > upTo + 1e-9) break; pts.push(`${pts.length ? 'L' : 'M'}${x(p).toFixed(1)},${y(mem(m, p)).toFixed(1)}`); }
    return pts.join('');
  };
  function draw(p) {
    const grid = [0, 1, 2, 3, 4].map(f => {
      const v = size * f;
      return `<line class="io-grid" x1="60" x2="580" y1="${y(v)}" y2="${y(v)}"/><text class="io-lbl" x="54" y="${y(v) + 4}" text-anchor="end">${fmtMB(v)}</text>`;
    }).join('');
    const xs = `<text class="io-lbl" x="60" y="210">start</text><text class="io-lbl" x="580" y="210" text-anchor="end">done</text>` +
      `<text class="io-lbl" x="${x(0.15)}" y="210" text-anchor="middle">read</text><text class="io-lbl" x="${x(0.375)}" y="210" text-anchor="middle">split</text><text class="io-lbl" x="${x(0.7)}" y="210" text-anchor="middle">process</text>`;
    const other = mode === 'all' ? 'lines' : 'all';
    const cls = mode === 'all' ? 'io-bad' : 'io-good';
    const v = mem(mode, p);
    svg.innerHTML = grid + xs +
      `<path class="io-ghost" d="${path(other, 1)}"/>` +
      `<path class="${cls}" d="${path(mode, p)}"/>` +
      `<circle class="${cls}-dot" cx="${x(p)}" cy="${y(v)}" r="4.5"/>`;
    let peak = 0;
    for (let i = 0; i <= 200 && i / 200 <= p + 1e-9; i++) peak = Math.max(peak, mem(mode, i / 200));
    prog.textContent = Math.round(p * 100) + '%';
    nowEl.textContent = fmtMB(v);
    peakEl.textContent = fmtMB(peak);
    note.className = 'pill ' + (mode === 'all' ? 'bad' : 'good');
    note.textContent = mode === 'all' ? `One ${fmtMB(2 * size)} string on the Large Object Heap` : 'Small, short-lived line strings';
  }
  function reset() { ++run; btn.textContent = 'Play'; draw(1); }
  async function play() {
    const id = ++run;
    btn.textContent = 'Replay';
    for (let i = 0; i <= 100; i++) {
      draw(i / 100);
      await sleep(40);
      if (id !== run) return;
    }
  }
  mode = seg(root, 'm', m => { mode = m; reset(); }) || mode;
  sizes.forEach(b => b.addEventListener('click', () => {
    sizes.forEach(o => o.setAttribute('aria-pressed', o === b ? 'true' : 'false'));
    size = +b.dataset.mb;
    reset();
  }));
  const on = sizes.find(b => b.getAttribute('aria-pressed') === 'true');
  if (on) size = +on.dataset.mb;
  btn.addEventListener('click', play);
  draw(1);
})();

/* ---------- background jobs: app restarts during a queue of six (v-bj-crash) ---------- */
(() => {
  const fig = $('#v-bj-crash');
  if (!fig) return;
  const stage = $('.viz-stage', fig), list = $('#bj-jobs'), appEl = $('#bj-app'), storeEl = $('#bj-store'), logEl = $('#bj-log');
  const doneEl = $('#bj-done'), lostEl = $('#bj-lost'), twiceEl = $('#bj-twice'), verdict = $('#bj-verdict'), btn = $('#bj-play');
  const JOBS = [
    ['Poll settlement status', 1041], ['Send valuation request', 1042], ['Generate loan documents', 1043],
    ['Email broker: approved', 1044], ['Send valuation request', 1045], ['Poll settlement status', 1046]
  ];
  const STORE = { mem: 'Jobs kept in process memory', db: 'Jobs kept in dbo.Jobs on SQL Server' };
  const PILL = { queued: ['', 'queued'], running: ['warn', 'running'], done: ['good', 'done'], lost: ['bad', 'lost'] };
  const fresh = () => ({ jobs: JOBS.map(() => ({ st: 'queued', att: 0 })), app: 'up', log: [] });

  // each step: wait ms, then change the state
  function steps(mode) {
    const S = [];
    const add = (ms, fn) => S.push({ ms, fn });
    const start = i => add(450, s => {
      const j = s.jobs[i];
      j.st = 'running'; j.att++;
      s.log.push(['', mode === 'mem' ? `job ${i + 1} started`
        : j.att > 1 ? `job ${i + 1} lease expired, claimed again (attempt ${j.att})` : `job ${i + 1} claimed (attempt 1)`]);
    });
    const finish = i => add(650, s => { s.jobs[i].st = 'done'; s.log.push(['bj-ok', `job ${i + 1} done`]); });
    for (let i = 0; i < 3; i++) { start(i); finish(i); }
    start(3);
    add(700, s => { s.app = 'down'; s.log.push(['bj-bad', '!! app restarts (deploy) while job 4 is running']); });
    if (mode === 'mem') {
      add(1000, s => {
        for (let i = 3; i < 6; i++) s.jobs[i].st = 'lost';
        s.app = 'up';
        s.log.push(['bj-bad', 'new process, empty queue: jobs 4, 5 and 6 are gone']);
        s.log.push(['', 'nothing failed, so nothing was logged']);
      });
    } else {
      add(1000, s => {
        s.app = 'up';
        s.log.push(['', 'new process: dbo.Jobs still holds jobs 4, 5 and 6']);
        s.log.push(['', 'job 4 is still marked Running until its lease expires']);
      });
      start(3); finish(3);
      for (let i = 4; i < 6; i++) { start(i); finish(i); }
    }
    return S;
  }

  function draw(s, mode, final) {
    list.innerHTML = s.jobs.map((j, i) => {
      const twice = j.st === 'done' && j.att > 1;
      const cls = twice ? 'bj-two' : { running: 'bj-run', done: 'bj-ok', lost: 'bj-lost', queued: '' }[j.st];
      const [pc, pt] = twice ? ['warn', 'done, ran twice'] : PILL[j.st];
      return `<li class="bj-job ${cls}"><div class="bj-h"><span class="chip c1">${i + 1}</span><span class="bj-loan">loan ${JOBS[i][1]}</span></div><span class="bj-t">${esc(JOBS[i][0])}</span><span class="pill ${pc}">${pt}</span></li>`;
    }).join('');
    const up = s.app === 'up';
    appEl.className = 'pill ' + (up ? 'good' : 'bad');
    appEl.textContent = up ? 'App running' : 'App restarting';
    stage.classList.toggle('bj-stage-down', !up);
    storeEl.textContent = STORE[mode];
    logEl.innerHTML = s.log.map(([c, t]) => `<div${c ? ` class="${c}"` : ''}>${esc(t)}</div>`).join('');
    logEl.scrollTop = logEl.scrollHeight;
    const done = s.jobs.filter(j => j.st === 'done').length;
    const lost = s.jobs.filter(j => j.st === 'lost').length;
    const twice = s.jobs.filter(j => j.st === 'done' && j.att > 1).length;
    doneEl.textContent = done; lostEl.textContent = lost; twiceEl.textContent = twice;
    if (!final) { verdict.className = 'pill'; verdict.textContent = 'running'; return; }
    verdict.className = 'pill ' + (lost ? 'bad' : 'warn');
    verdict.textContent = lost ? `${lost} jobs lost, no error logged` : 'All 6 done, but job 4 ran twice';
  }

  let mode = 'mem', run = 0;
  async function play(animate) {
    const id = ++run, S = steps(mode), s = fresh();
    if (!animate || RM) { S.forEach(x => x.fn(s)); draw(s, mode, true); return; }
    draw(s, mode, false);
    for (const x of S) {
      await sleep(x.ms);
      if (id !== run) return;
      x.fn(s);
      draw(s, mode, false);
    }
    await sleep(300);
    if (id !== run) return;
    draw(s, mode, true);
  }
  mode = seg(fig, 'm', m => { mode = m; play(false); }) || mode;
  btn.addEventListener('click', () => play(true));
  play(false);
})();

/* ---------- messaging: two writes vs transactional outbox (v-mq-outbox) ---------- */
(() => {
  const fig = $('#v-mq-outbox');
  if (!fig) return;
  const list = $('#mq-steps'), verdict = $('#mq-verdict'), btn = $('#mq-play');
  const F = { loan: $('#mq-loan'), out: $('#mq-out'), q: $('#mq-q'), pubn: $('#mq-pubn'), docs: $('#mq-docs'), inbox: $('#mq-inbox') };
  const BOX = { db: $('#mq-db'), bus: $('#mq-bus'), con: $('#mq-con') };
  const B0 = { loan: 'Pending', out: 'not used', q: 'empty', pubn: '0', docs: 'no documents', inbox: 'not used' };
  // step: [who, chip class, code, note, tone, state change, box to highlight, is the crash]
  const SC = {
    save: {
      verdict: ['bad', 'Row saved, message lost'], marks: { db: 'ok', con: 'bad' },
      steps: [
        ['API', 'c1', "BEGIN TRAN;\nUPDATE dbo.Loans SET Status = 'Approved' WHERE Id = 1042;\nCOMMIT;", 'Committed. Loan 1042 is Approved.', 'good', { loan: 'Approved' }, 'db'],
        ['Crash', 'mq-x', '// the process stops before this line runs:\nawait sender.SendMessageAsync(loanApproved, ct);', 'The publish never happens.', 'bad', {}, 'bus', true],
        ['API', 'c1', '-- the app restarts', 'Nothing records that a LoanApproved message was due, so nothing sends it.', 'bad', {}, 'bus'],
        ['Docs', 'c4', '', 'Nothing arrives. Loan 1042 is approved, but its documents are never generated.', 'bad', {}, 'con']
      ]
    },
    pub: {
      verdict: ['bad', 'Message sent, row rolled back'], marks: { db: 'bad', con: 'bad' },
      steps: [
        ['API', 'c1', "BEGIN TRAN;\nUPDATE dbo.Loans SET Status = 'Approved' WHERE Id = 1042;", 'Changed, but not committed yet.', '', { loan: 'Approved (uncommitted)' }, 'db'],
        ['API', 'c1', 'await sender.SendMessageAsync(loanApproved, ct);', 'LoanApproved for 1042 is on the queue.', '', { q: 'LoanApproved 1042', pubn: '1' }, 'bus'],
        ['Crash', 'mq-x', '-- the process stops before COMMIT', 'SQL Server rolls back the open transaction. Loan 1042 is Pending again.', 'bad', { loan: 'Pending' }, 'db', true],
        ['Docs', 'c4', 'receive LoanApproved 1042', 'Generates and sends documents for a loan that was never approved.', 'bad', { q: 'empty', docs: 'sent for a Pending loan' }, 'con']
      ]
    },
    outbox: {
      verdict: ['good', 'Approved once, documents generated once'], marks: { db: 'ok', bus: 'ok', con: 'ok' },
      steps: [
        ['API', 'c1', "BEGIN TRAN;\nUPDATE dbo.Loans SET Status = 'Approved' WHERE Id = 1042;\nINSERT dbo.Outbox (MessageId, Type, Payload)\nVALUES ('7f3a…', 'LoanApproved.v1', '{\"loanId\":1042}');\nCOMMIT;", 'The loan and the message commit together, or neither does.', 'good', { loan: 'Approved', out: '7f3a… unsent', inbox: 'empty' }, 'db'],
        ['Crash', 'mq-x', '-- the process stops before the relay runs', 'Nothing is lost. The message waits in the Outbox table.', 'warn', {}, 'db', true],
        ['Relay', 'c2', '-- after the restart: publish unsent row 7f3a…\n-- marking it sent fails, so the next pass publishes it again', 'Published twice. The second pass marks the row as sent.', 'warn', { out: '7f3a… sent', q: '7f3a… ×2', pubn: '2' }, 'bus'],
        ['Docs', 'c4', "INSERT dbo.Inbox (MessageId) VALUES ('7f3a…');\n-- generate documents, then COMMIT", 'First copy: documents generated, id recorded in the same transaction.', 'good', { q: '7f3a… ×1', docs: 'generated once', inbox: '7f3a…' }, 'con'],
        ['Docs', 'c4', "INSERT dbo.Inbox (MessageId) VALUES ('7f3a…');\n-- error 2627: duplicate key", 'Second copy: the id is already in the inbox, so it is completed and skipped.', 'good', { q: 'empty' }, 'con']
      ]
    }
  };
  function stepHtml(s) {
    const [who, c, code, note, tone, , , crash] = s;
    return `<li class="mq-step${tone ? ' mq-s-' + tone : ''}${crash ? ' mq-crash' : ''}"><span class="chip ${c}">${who}</span><div class="mq-body">${code ? `<code>${esc(code)}</code>` : ''}<p>${esc(note)}</p></div></li>`;
  }
  function setState(st, hot, marks) {
    Object.keys(F).forEach(k => { F[k].textContent = st[k]; });
    Object.keys(BOX).forEach(k => {
      const b = BOX[k];
      b.classList.toggle('mq-hot', hot === k);
      b.classList.toggle('mq-ok', !hot && marks[k] === 'ok');
      b.classList.toggle('mq-bad', !hot && marks[k] === 'bad');
    });
  }
  // the full state after each step
  function states(sc) { let st = { ...B0 }; return sc.steps.map(s => (st = { ...st, ...s[5] })); }

  let mode = 'save', run = 0;
  async function play(animate) {
    const id = ++run, sc = SC[mode], S = states(sc);
    list.innerHTML = sc.steps.map(stepHtml).join('');
    const fin = () => {
      setState(S[S.length - 1], null, sc.marks);
      verdict.className = 'pill ' + sc.verdict[0];
      verdict.textContent = sc.verdict[1];
    };
    if (!animate || RM) { fin(); return; }
    const li = $$('.mq-step', list);
    li.forEach(x => x.classList.add('mq-todo'));
    setState(B0, null, {});
    verdict.className = 'pill'; verdict.textContent = 'running';
    for (let i = 0; i < li.length; i++) {
      await sleep(i ? 1000 : 350);
      if (id !== run) return;
      li.forEach((x, j) => { x.classList.toggle('mq-todo', j > i); x.classList.toggle('mq-now', j === i); });
      setState(S[i], sc.steps[i][6], {});
    }
    await sleep(1000);
    if (id !== run) return;
    li.forEach(x => x.classList.remove('mq-now'));
    fin();
  }
  mode = seg(fig, 'm', m => { mode = m; play(false); }) || mode;
  btn.addEventListener('click', () => play(true));
  play(false);
})();

/* ---------- validation round trips (validation) ---------- */
(() => {
  const root = $('#v-vl-rules');
  if (!root) return;
  const APPROVED = '2026-03-03';
  const KEYS = ['amount', 'termMonths', 'settlementDate', 'email'];
  const inputs = Object.fromEntries(KEYS.map(k => [k, $('#vl-' + k)]));
  const msgs = Object.fromEntries(KEYS.map(k => [k, $('#vl-m-' + k)]));
  const logEl = $('#vl-log'), errsEl = $('#vl-errs'), tripsEl = $('#vl-trips'), res = $('#vl-res'), btn = $('#vl-play');
  const PRESETS = {
    several: ['45O000', '400', '2026-02-28', 'jo.citizen@example'],
    blank: ['', '', '', ''],
    early: ['450000', '360', '2026-03-01', 'jo.citizen@example.com'],
    email: ['450,000', '300', '2026-03-20', 'jo.citizen.example.com'],
    ok: ['$450,000', '360', '2026-03-20', 'jo.citizen@example.com']
  };
  let mode = 'first', run = 0;

  function realDate(v) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m) return false;
    const y = +m[1], mo = +m[2], d = +m[3], dt = new Date(Date.UTC(y, mo - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
  }
  // one message per field: within a field the first failed rule wins
  function check(k, raw) {
    const v = raw.trim();
    if (k === 'amount') {
      if (!v) return 'Amount is required.';
      const s = v.replace(/[$,\s]/g, '');
      if (!/^\d+(\.\d{1,2})?$/.test(s)) return 'Amount must be a number, such as 450000.';
      if (+s < 10000 || +s > 5000000) return 'Amount must be $10,000 to $5,000,000.';
    } else if (k === 'termMonths') {
      if (!v) return 'Term is required.';
      if (!/^\d+$/.test(v)) return 'Term must be a whole number of months.';
      if (+v < 12 || +v > 360) return 'Term must be 12 to 360 months.';
    } else if (k === 'settlementDate') {
      if (!v) return 'Settlement date is required.';
      if (!realDate(v)) return 'Settlement date must be a real date, as YYYY-MM-DD.';
      if (v <= APPROVED) return 'Settlement date must be after the approval date, ' + APPROVED + '.';
    } else if (k === 'email') {
      if (!v) return 'Email is required.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Email must look like name@example.com.';
    }
    return null;
  }
  function errors() {
    return KEYS.map(k => ({ k, msg: check(k, inputs[k].value) })).filter(e => e.msg);
  }
  // log lines: [css class, text]
  function trips(errs) {
    const out = [];
    let n = 0;
    if (mode === 'all' && errs.length) {
      out.push(['vl-bad', `#${++n}  POST /api/applications  →  400  ${errs.length} error${errs.length > 1 ? 's' : ''}`]);
      errs.forEach(e => out.push(['vl-bad', `      ${e.k}: ${e.msg}`]));
      out.push(['in', `      user fixes ${errs.length} field${errs.length > 1 ? 's' : ''} in one go`]);
    } else {
      errs.forEach(e => {
        out.push(['vl-bad', `#${++n}  POST /api/applications  →  400  ${e.k}: ${e.msg}`]);
        out.push(['in', `      user fixes ${e.k}, submits again`]);
      });
    }
    out.push(['vl-ok', `#${++n}  POST /api/applications  →  201 Created`]);
    return { lines: out, count: n };
  }
  function paintFields(errs) {
    const firstIdx = errs.length ? KEYS.indexOf(errs[0].k) : KEYS.length;
    KEYS.forEach((k, i) => {
      const el = msgs[k], j = errs.findIndex(e => e.k === k);
      let cls = 'vl-ok', text = 'OK';
      if (mode === 'all' || i < firstIdx) {
        if (j >= 0) { cls = 'vl-bad'; text = errs[j].msg; }
      } else if (i === firstIdx) {
        cls = 'vl-bad'; text = errs[0].msg;
      } else if (j >= 0) {
        cls = 'vl-wait'; text = `Not checked yet. The user learns about this on round trip ${j + 1}.`;
      } else {
        cls = ''; text = 'Not checked yet.';
      }
      el.className = 'vl-msg' + (cls ? ' ' + cls : '');
      el.textContent = text;
    });
  }
  function summary(errs, count) {
    errsEl.textContent = errs.length;
    tripsEl.textContent = count;
    if (!errs.length) { res.className = 'pill good'; res.textContent = 'Accepted first time'; }
    else if (count > 2) { res.className = 'pill bad'; res.textContent = `${count - 2} extra round trip${count > 3 ? 's' : ''}`; }
    else { res.className = 'pill good'; res.textContent = 'Fixed in one go'; }
  }
  const line = ([c, t], anim) => `<div class="${c}${anim ? ' pop' : ''}">${esc(t)}</div>`;
  function render() {
    ++run;
    const errs = errors(), t = trips(errs);
    paintFields(errs);
    summary(errs, t.count);
    logEl.innerHTML = t.lines.map(l => line(l, false)).join('');
  }
  async function play() {
    const id = ++run;
    const errs = errors(), t = trips(errs);
    paintFields(errs);
    summary(errs, t.count);
    logEl.innerHTML = '';
    for (const l of t.lines) {
      if (id !== run) return;
      logEl.insertAdjacentHTML('beforeend', line(l, true));
      await sleep(l[0] === 'in' ? 320 : 520);
    }
  }

  mode = seg(root, 'm', m => { mode = m; render(); }) || mode;
  KEYS.forEach(k => inputs[k].addEventListener('input', render));
  $$('#vl-pre button').forEach(b => b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.p];
    KEYS.forEach((k, i) => { inputs[k].value = p[i]; });
    render();
  }));
  btn.addEventListener('click', play);
  render();
})();

/* ---------- analyzer severity ladder (analyzers) ---------- */
(() => {
  const root = $('#v-az-ladder');
  if (!root) return;
  const LINES = [
    { code: 'var now = DateTime.Now;', fix: 'var now = clock.GetUtcNow();', id: 'RS0030', what: 'banned API', sev: { def: 'none', team: 'warning', wae: 'error' } },
    { code: 'var loan = loadTask.Result;', fix: 'var loan = await loadTask;', id: 'CA1849', what: 'blocking wait in async code', sev: { def: 'none', team: 'warning', wae: 'error' } },
    { code: 'int order = string.Compare(a.Surname, b.Surname);', fix: 'int order = string.Compare(a.Surname, b.Surname, StringComparison.Ordinal);', id: 'CA1310', what: 'culture-based compare', sev: { def: 'none', team: 'warning', wae: 'warning' } },
    { code: 'var res = await http.GetAsync(valuationUrl);', fix: 'var res = await http.GetAsync(valuationUrl, ct);', id: 'CA2016', what: 'token not forwarded', sev: { def: 'suggestion', team: 'warning', wae: 'error' } },
    { code: 'string csv = amount.ToString("F2");', fix: 'string csv = amount.ToString("F2", CultureInfo.InvariantCulture);', id: 'CA1305', what: 'no IFormatProvider', sev: { def: 'none', team: 'warning', wae: 'warning' } },
    { code: 'catch (HttpRequestException ex) { Log(ex); throw ex; }', fix: 'catch (HttpRequestException ex) { Log(ex); throw; }', id: 'CA2200', what: 'rethrow loses stack trace', sev: { def: 'warning', team: 'warning', wae: 'error' } }
  ];
  const EDITORCONFIG = [
    '# .editorconfig',
    '[*.{cs,vb}]',
    'dotnet_diagnostic.CA1849.severity = warning',
    'dotnet_diagnostic.CA1310.severity = warning',
    'dotnet_diagnostic.CA2016.severity = warning',
    'dotnet_diagnostic.CA1305.severity = warning',
    '',
    '# BannedSymbols.txt (Microsoft.CodeAnalysis.BannedApiAnalyzers)',
    'P:System.DateTime.Now;Use TimeProvider'
  ];
  const CFG = {
    def: ['# no .editorconfig rules, no extra analyzer packages', '<AnalysisMode>Default</AnalysisMode>   <!-- what you get when it is not set -->'],
    team: EDITORCONFIG,
    wae: EDITORCONFIG.concat(['', '<!-- Directory.Build.props: chosen ids only -->', '<WarningsAsErrors>$(WarningsAsErrors);RS0030;CA1849;CA2016;CA2200</WarningsAsErrors>'])
  };
  const PILL = { none: '', suggestion: 'az-sug', warning: 'warn', error: 'bad' };
  const box = $('#az-lines'), build = $('#az-build'), errEl = $('#az-err'), warnEl = $('#az-warn'), sugEl = $('#az-sug'), cfg = $('#az-cfg');
  const fixed = LINES.map(() => false);
  let prof = 'def';

  box.innerHTML = LINES.map((l, i) => `<div class="az-row" data-i="${i}">
    <code class="az-code"></code>
    <span class="az-meta"><span class="chip az-id">${l.id}</span><span class="az-what">${esc(l.what)}</span></span>
    <span class="pill az-sev"></span>
    <button type="button" class="az-fix" aria-pressed="false">Fix</button>
  </div>`).join('');
  const rows = $$('.az-row', box);

  function render(anim) {
    let e = 0, w = 0, s = 0;
    rows.forEach((row, i) => {
      const l = LINES[i], done = fixed[i], sev = done ? 'fixed' : l.sev[prof];
      $('.az-code', row).innerHTML = hl(done ? l.fix : l.code);
      const p = $('.az-sev', row);
      p.className = 'pill az-sev ' + (done ? 'good' : PILL[sev]);
      if (anim) { void p.offsetWidth; p.classList.add('pop'); p.style.animationDelay = (i * 0.05) + 's'; }
      p.textContent = sev;
      row.classList.toggle('az-done', done);
      const b = $('.az-fix', row);
      b.setAttribute('aria-pressed', done ? 'true' : 'false');
      b.textContent = done ? 'Undo' : 'Fix';
      if (!done) { if (sev === 'error') e++; else if (sev === 'warning') w++; else if (sev === 'suggestion') s++; }
    });
    errEl.textContent = e; warnEl.textContent = w; sugEl.textContent = s;
    if (e) { build.className = 'pill bad'; build.textContent = `Build failed · ${e} error${e > 1 ? 's' : ''}`; }
    else if (w) { build.className = 'pill warn'; build.textContent = `Build succeeded · ${w} warning${w > 1 ? 's' : ''}`; }
    else { build.className = 'pill good'; build.textContent = 'Build succeeded · clean'; }
    cfg.textContent = CFG[prof].join('\n');
  }

  prof = seg(root, 'm', m => { prof = m; render(true); }) || prof;
  rows.forEach((row, i) => $('.az-fix', row).addEventListener('click', () => { fixed[i] = !fixed[i]; render(false); }));
  $('#az-reset').addEventListener('click', () => { fixed.fill(false); render(true); });
  render(false);
})();

/* ---------- feature flag rollout ---------- */
(() => {
  const root = $('#v-ff-rollout');
  if (!root) return;
  const grid = $('#ff-grid'), nEl = $('#ff-n'), stateEl = $('#ff-state'), killBtn = $('#ff-kill');
  const pct = $('#ff-pct'), pctOut = $('#ff-pct-out'), pctWrap = $('#ff-pct-wrap');
  // FNV-1a: same id always lands in the same 0-99 bucket
  const bucket = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h % 100; };
  const RIGHTS = new Set([2, 7, 11, 16, 19, 24, 30, 35, 38]);
  const users = Array.from({ length: 40 }, (_, i) => {
    const n = i + 1, id = 'broker-' + (1000 + n);
    return { n, id, b: bucket(id), right: RIGHTS.has(n), on: false };
  });
  grid.innerHTML = users.map(u =>
    `<span class="ff-t${u.right ? ' ff-r' : ''}" role="listitem"><span class="ff-id">B${String(u.n).padStart(2, '0')}</span><span class="ff-b">${u.b}</span></span>`).join('');
  const tiles = $$('.ff-t', grid);
  let mode = 'pct', killed = false, run = 0;

  function sees(u) {
    if (killed) return false;
    if (mode === 'all') return true;
    if (mode === 'right') return u.right;
    if (mode === 'pct') return u.b < +pct.value;
    return false;
  }
  function render(animate) {
    const id = ++run;
    let count = 0, k = 0;
    users.forEach((u, i) => {
      const on = sees(u), t = tiles[i];
      if (on) count++;
      t.classList.toggle('ff-on', on);
      t.classList.remove('ff-flip');
      if (animate && on !== u.on && !RM) {
        void t.offsetWidth;   // restart the animation
        t.style.animationDelay = (k++ * 12) + 'ms';
        t.classList.add('ff-flip');
      }
      u.on = on;
      t.setAttribute('aria-label', `${u.id}${u.right ? ', has the right' : ''}, bucket ${u.b}: ${on ? 'sees the feature' : 'does not see it'}`);
    });
    nEl.textContent = count;
    root.classList.toggle('ff-mode-pct', mode === 'pct' && !killed);
    pctWrap.hidden = mode !== 'pct';
    pctOut.textContent = pct.value + '%';
    killBtn.textContent = killed ? 'Undo kill switch' : 'Kill switch';
    killBtn.setAttribute('aria-pressed', String(killed));
    killBtn.classList.toggle('ghost', killed);
    const label = { off: 'mode 0 · off', right: 'mode 1 · right only', pct: `rollout ${pct.value}%`, all: 'mode 2 · everyone' }[mode];
    stateEl.className = 'pill ' + (killed ? 'bad' : count ? 'good' : 'warn');
    stateEl.textContent = killed ? 'killed by ops · no deploy' : label;
    if (animate) setTimeout(() => { if (id !== run) return; tiles.forEach(t => t.classList.remove('ff-flip')); }, 900);
  }

  mode = seg(root, 'm', m => { mode = m; render(true); }) || 'pct';
  pct.addEventListener('input', () => render(true));
  killBtn.addEventListener('click', () => { killed = !killed; render(true); });
  render(false);
})();

/* ---------- will this change break clients ---------- */
(() => {
  const root = $('#v-ac-diff');
  if (!root) return;
  // each line: first char ' ' unchanged, '-' only in before, '+' only in after
  const CASES = {
    addopt: {
      where: 'response LoanDto',
      lines: [' LoanDto:', '   required: [id, applicant, amount]', '   properties:', '     id:        { type: integer }', '     applicant: { type: string }', '     amount:    { type: number }', '+    brokerRef: { type: string }'],
      cl: ['good', 'works', 'Old clients skip a field they don\u2019t know, so nothing changes for them.'],
      ci: ['good', 'non-breaking', 'Reported as an addition. The build passes.'],
      safe: 'Already safe. Describe the new field in the document so clients know what it means before they use it.'
    },
    rename: {
      where: 'response LoanDto',
      lines: [' LoanDto:', '-  required: [id, applicant, amount]', '+  required: [id, applicantName, amount]', '   properties:', '     id:            { type: integer }', '-    applicant:     { type: string }', '+    applicantName: { type: string }', '     amount:        { type: number }'],
      cl: ['bad', 'breaks', 'The client looks for applicant, finds nothing and shows a blank name. Usually no error is thrown, so nobody notices at first.'],
      ci: ['bad', 'breaking', 'Response property applicant removed. The build fails.'],
      safe: 'Keep applicant and add applicantName beside it. Mark applicant as deprecated and remove it only in v2.'
    },
    required: {
      where: 'request CreateLoanRequest',
      lines: [' CreateLoanRequest:', '-  required: [amount, termMonths]', '+  required: [amount, termMonths, brokerRef]', '   properties:', '     amount:     { type: number }', '     termMonths: { type: integer }', '     brokerRef:  { type: string }'],
      cl: ['bad', 'breaks', 'Old clients never send brokerRef, so every create request now fails with a 400.'],
      ci: ['bad', 'breaking', 'Request property brokerRef became required. The build fails.'],
      safe: 'Keep it optional with a default, such as the broker linked to the caller\u2019s sign-in, or make it required only in v2.'
    },
    type: {
      where: 'response LoanDto',
      lines: [' LoanDto:', '   properties:', '     id:         { type: integer }', '-    termMonths: { type: integer }', '+    termMonths: { type: string }'],
      cl: ['bad', 'breaks', 'The JSON now holds "360" in quotes. System.Text.Json with default options throws a JsonException. The web defaults used by GetFromJsonAsync still read it, but a JavaScript client now gets text, and termMonths + 1 gives "3601".'],
      ci: ['bad', 'breaking', 'Response property termMonths changed type. The build fails.'],
      safe: 'Leave termMonths as it is and add a new field with the new type, or change the type in v2.'
    },
    endpoint: {
      where: 'paths',
      lines: [' paths:', '   /api/loans/{id}:', '     get: { operationId: GetLoan }', '-  /api/loans/{id}/valuation:', '-    get: { operationId: GetValuation }'],
      cl: ['bad', 'breaks', 'Calls now get a 404, which the client will most likely read as a loan that doesn’t exist.'],
      ci: ['bad', 'breaking', 'API path removed. The build fails.'],
      safe: 'Mark it deprecated, send Deprecation and Sunset headers, watch the logs until the calls stop, then remove it.'
    },
    enum: {
      where: 'response LoanDto',
      lines: [' LoanDto:', '   properties:', '     status:', '       type: string', '-      enum: [Draft, Submitted, Approved]', '+      enum: [Draft, Submitted, Approved, Settled]'],
      cl: ['warn', 'risky', 'Fine for clients that only show the text. A client that reads status into a C# enum throws on Settled, and an exhaustive switch drops into its default branch.'],
      ci: ['warn', 'warning', 'Diff tools usually report this as a warning. A check that fails only on errors lets it through.'],
      safe: 'Tell clients from day one to expect new values and map unknown ones to an Unknown member. Announce a new value before you start sending it.'
    }
  };
  const before = $('#ac-before', root), after = $('#ac-after', root), where = $('#ac-where', root);
  const clPill = $('#ac-cl-pill', root), clTxt = $('#ac-cl-txt', root);
  const ciPill = $('#ac-ci-pill', root), ciTxt = $('#ac-ci-txt', root), safe = $('#ac-safe', root);
  const cards = $$('.ac-card', root);
  let run = 0;

  function code(lines, hide) {
    return lines.filter(l => l[0] !== hide).map(l => {
      const m = l[0], cls = m === '-' ? ' ac-del' : m === '+' ? ' ac-add' : '';
      return `<span class="ac-ln${cls}">${m === ' ' ? ' ' : m === '-' ? '\u2212' : '+'} ${esc(l.slice(1))}</span>`;
    }).join('');
  }
  function pill(el, [cls, text]) { el.className = 'pill ' + cls; el.textContent = text; }
  function tone(card, cls) { card.classList.remove('ac-good', 'ac-bad', 'ac-warn'); card.classList.add('ac-' + cls); }

  async function show(k, animate) {
    const id = ++run, c = CASES[k];
    where.textContent = c.where;
    before.innerHTML = code(c.lines, '+');
    after.innerHTML = code(c.lines, '-');
    pill(clPill, c.cl); clTxt.textContent = c.cl[2]; tone(cards[0], c.cl[0]);
    safe.textContent = c.safe;
    if (animate) {
      ciPill.className = 'pill'; ciPill.textContent = 'diffing\u2026'; ciTxt.textContent = 'Comparing the released document with this build.';
      cards[1].classList.remove('ac-good', 'ac-bad', 'ac-warn');
      cards.forEach((el, i) => { el.classList.remove('pop'); void el.offsetWidth; el.style.animationDelay = (i * 0.08) + 's'; el.classList.add('pop'); });
      await sleep(450);
      if (id !== run) return;
    }
    pill(ciPill, c.ci); ciTxt.textContent = c.ci[2]; tone(cards[1], c.ci[0]);
  }

  const first = seg(root, 'm', m => show(m, true));
  show(first || 'rename', false);
})();

/* ---------- TryAdd vs Add ---------- */
(() => {
  const fig = $('#v-ta-reg'); if (!fig) return;
  const COL = { DefaultRateSource: 1, CachedRateSource: 2, FakeRateSource: 3 };
  const short = n => n.replace('RateSource', '');
  const chip = (n, pop) => `<i class="chip c${COL[n]}${pop ? ' pop' : ''}">${short(n)}</i>`;
  const S = {
    app: { steps: [['app', 'add', 'CachedRateSource'], ['library', 'try', 'DefaultRateSource']],
      cap: "App first: the library's TryAdd sees a registration for IRateSource and adds nothing. CachedRateSource is the only one, so it wins everywhere." },
    lib: { steps: [['library', 'try', 'DefaultRateSource'], ['app', 'add', 'CachedRateSource']],
      cap: 'Library first, then the app with Add: GetService returns Cached, because the last registration wins. Both are still registered, so anything that takes IEnumerable<IRateSource> gets the library default as well.' },
    late: { steps: [['library', 'try', 'DefaultRateSource'], ['app', 'try', 'CachedRateSource']],
      cap: "The app's TryAdd runs after the library's and is skipped, with no error. The library default wins. Register before the library call, or use Replace." },
    own: { steps: [], cap: 'Nothing registered yet. Click the calls above in any order and watch what each one does.' }
  };
  const WHY = {
    add: 'Add always appends. GetService takes the last registration; GetServices returns them all.',
    tryAdded: 'TryAdd added it because nothing was registered for IRateSource yet.',
    trySkipped: 'TryAdd did nothing, silently: IRateSource already has a registration, whatever its class or lifetime.',
    enumAdded: 'TryAddEnumerable added it: this exact class was not registered for IRateSource yet. A different class does not block it.',
    enumSkipped: 'TryAddEnumerable skipped it: this exact class is already registered for IRateSource.',
    replace: 'Replace removed only the first registration for IRateSource, then added the new one at the end. Call RemoveAll first when there may be several.',
    replaceEmpty: 'Replace found nothing to remove for IRateSource, so it just added the new one.',
    removeAll: 'RemoveAll removed every registration for IRateSource.'
  };
  const logEl = $('#ta-log'), listEl = $('#ta-list'), outEl = $('#ta-out'), cap = $('#ta-cap');
  const CALL = { add: 'Add', try: 'TryAdd', enum: 'TryAddEnumerable', replace: 'Replace', removeAll: 'RemoveAll' };
  let regs = [], log = [], fresh = -1, run = 0;

  function apply(who, op, impl) {
    let res = 'added', kind = 'good', why = WHY.add;
    if (op === 'try') {
      if (regs.length) { res = 'skipped'; kind = 'warn'; why = WHY.trySkipped; } else { regs.push(impl); why = WHY.tryAdded; }
    } else if (op === 'enum') {
      if (regs.includes(impl)) { res = 'skipped'; kind = 'warn'; why = WHY.enumSkipped; } else { regs.push(impl); why = WHY.enumAdded; }
    } else if (op === 'replace') {
      why = regs.length ? WHY.replace : WHY.replaceEmpty;
      if (regs.length) res = 'replaced ' + short(regs.shift());
      regs.push(impl);
    } else if (op === 'removeAll') {
      res = 'removed ' + regs.length; regs = []; why = WHY.removeAll;
    } else regs.push(impl);
    fresh = kind === 'good' && op !== 'removeAll' ? regs.length - 1 : -1;
    log.push({ who, call: CALL[op] + '(' + (impl ? short(impl) : '') + ')', res, kind });
    return why;
  }

  function render() {
    logEl.innerHTML = log.length
      ? log.slice(-8).map(l => `<div><span class="ta-who">${esc(l.who)}</span> ${esc(l.call)} <b class="ta-r ${l.kind}">${esc(l.res)}</b></div>`).join('')
      : '<div class="ta-who">no calls yet</div>';
    listEl.innerHTML = regs.length
      ? '<ol class="ta-list">' + regs.map((r, i) => `<li>${chip(r, i === fresh)}</li>`).join('') + '</ol>'
      : '<span class="pill">nothing registered</span>';
    const one = regs.length ? chip(regs[regs.length - 1]) : '<span class="pill bad">null</span>';
    const all = regs.length ? regs.map(r => chip(r)).join('') : '<span class="pill">empty</span>';
    outEl.innerHTML = `<div>GetService&lt;IRateSource&gt;()</div><div class="ta-chips">${one}</div>`
      + `<div>GetServices&lt;IRateSource&gt;()</div><div class="ta-chips">${all}</div>`;
  }

  async function play(m, instant) {
    const id = ++run, s = S[m];
    regs = []; log = []; fresh = -1; render();
    cap.textContent = s.cap;
    for (const [who, op, impl] of s.steps) {
      if (!instant) { await sleep(450); if (id !== run) return; }
      apply(who, op, impl); render();
    }
  }

  $$('#ta-ops button').forEach(b => b.addEventListener('click', () => {
    run++;
    cap.textContent = apply('you', b.dataset.op, b.dataset.impl);
    render();
  }));
  play(seg(fig, 'm', m => play(m)), true);
})();

/* ---------- rate limiting algorithms (v-rl-algo) ---------- */
(() => {
  // illustrative settings, all times in ms: 8 per second for the time-based limiters
  const LIMIT = 8, WIN = 1000, SEG = 250, REFILL = 2, CONC = 4, QMAX = 4, DUR = 300;
  const TRAFFIC = {
    burst: [800, 824, 848, 872, 896, 920, 944, 968, 1020, 1080, 1140, 1200, 1260, 1320, 1380, 1440, 1600, 2100, 2600, 2900],
    steady: Array.from({ length: 20 }, (_, i) => 50 + i * 100)
  };
  function simulate(algo, times) {
    const out = times.map((t, i) => ({ i, t, s: 'ok', start: t }));
    if (algo === 'fixed') {
      const used = {};
      for (const r of out) {
        const w = Math.floor(r.t / WIN);
        if ((used[w] || 0) < LIMIT) used[w] = (used[w] || 0) + 1; else r.s = 'rej';
      }
    } else if (algo === 'sliding') {
      const seg = {}, per = WIN / SEG;
      for (const r of out) {
        const s = Math.floor(r.t / SEG);
        let n = 0;
        for (let k = s - per + 1; k <= s; k++) n += seg[k] || 0;   // this segment and the ones still inside the window
        if (n < LIMIT) seg[s] = (seg[s] || 0) + 1; else r.s = 'rej';
      }
    } else if (algo === 'token') {
      let tokens = LIMIT, tick = 0;
      for (const r of out) {
        while ((tick + 1) * SEG <= r.t) { tick++; tokens = Math.min(LIMIT, tokens + REFILL); }
        if (tokens > 0) tokens--; else r.s = 'rej';
      }
    } else {
      const running = [], queue = [];
      const release = upTo => {
        running.sort((a, b) => a - b);
        while (running.length && running[0] <= upTo) {
          const end = running.shift();
          if (queue.length) { const q = queue.shift(); q.start = end; running.push(end + DUR); running.sort((a, b) => a - b); }
        }
      };
      for (const r of out) {
        release(r.t);
        if (running.length < CONC) running.push(r.t + DUR);
        else if (queue.length < QMAX) { r.s = 'q'; queue.push(r); }
        else r.s = 'rej';
      }
      release(Infinity);
    }
    return out;
  }
  function peak(res) {
    const st = res.filter(r => r.s !== 'rej').map(r => r.start).sort((a, b) => a - b);
    let best = 0;
    for (let i = 0; i < st.length; i++) { let j = i; while (j < st.length && st[j] - st[i] < WIN) j++; best = Math.max(best, j - i); }
    return best;
  }

  const root = $('#v-rl-algo');
  if (!root) return;
  const colsEl = $('#rl-cols'), ruleEl = $('#rl-rule'), noteEl = $('#rl-note'), verdictEl = $('#rl-verdict');
  const okEl = $('#rl-ok'), qEl = $('#rl-q'), rejEl = $('#rl-rej'), peakEl = $('#rl-peak');
  const burstBtn = $('#rl-burst'), steadyBtn = $('#rl-steady');
  const RULE = {
    fixed: '8 per 1 s window · no queue',
    sliding: '8 per 1 s · 4 segments of 0.25 s',
    token: 'bucket of 8 · +2 every 0.25 s',
    conc: '4 in flight · queue of 4 · 0.3 s each'
  };
  const NOTE = {
    fixed: {
      burst: 'The counter resets on each 1 s line. The two bursts fall either side of it, so each window only sees 8, and 16 requests get through in under 0.7 s: twice the limit. The request at 1.60 s is rejected because the second window is already full.',
      steady: 'Traffic arrives at 10 per second. In each window the first 8 pass and the last 2 get 429 until the counter resets.'
    },
    sliding: {
      burst: 'The window looks back a full second in four steps of 0.25 s. The second burst still sees the first 8, so it is rejected until those requests slide out of the window at 1.75 s.',
      steady: 'Traffic arrives at 10 per second. Once 8 are counted in the last second, later requests are rejected until the oldest segment slides out and frees its permits. With even traffic the result matches the fixed window: the difference shows in the burst.'
    },
    token: {
      burst: 'The bucket starts full, so the first burst of 8 passes. After that, 2 tokens drip in every 0.25 s, so the second burst gets 2 requests through after each refill and the rest are rejected.',
      steady: 'All 20 pass. The full bucket covers the 2 extra requests per second: over these 2 s it has its 8 tokens plus 14 refilled, and 2 are left at the end. Keep sending at 10 per second and the bucket runs dry, then only 8 per second get through.'
    },
    conc: {
      burst: 'Only 4 run at once, and up to 4 more wait in the queue (amber). Requests that arrive while the queue is full are rejected. It counts requests in flight, not requests per second.',
      steady: 'Each request finishes in 0.3 s, so only 3 are ever in flight. All 20 pass even though they arrive at 10 per second: a concurrency limiter doesn\u2019t cap the rate.'
    }
  };
  const LABEL = { ok: 'allowed', q: 'queued, then served', rej: 'rejected with 429' };
  let algo = 'fixed', traffic = 'burst', run = 0;

  const sec = ms => (ms / 1000).toFixed(2);
  function setChip(chip, r) {
    chip.className = 'chip rl-c rl-' + r.s;
    const wait = r.s === 'q' ? ` (started at ${sec(r.start)} s)` : '';
    chip.setAttribute('aria-label', `Request ${r.i + 1} at ${sec(r.t)} s: ${LABEL[r.s]}${wait}`);
    chip.title = chip.getAttribute('aria-label');
  }
  function counts(res, upTo) {
    const c = { ok: 0, q: 0, rej: 0 };
    res.slice(0, upTo).forEach(r => c[r.s]++);
    return c;
  }
  function showCounts(c) { okEl.textContent = c.ok; qEl.textContent = c.q; rejEl.textContent = c.rej; }
  function colCount(res, col, upTo) {
    const inCol = res.slice(0, upTo).filter(r => Math.floor(r.t / WIN) === col);
    return `${inCol.filter(r => r.s !== 'rej').length} of ${inCol.length} in`;
  }
  function finish(res) {
    const p = peak(res);
    showCounts(counts(res, res.length));
    peakEl.textContent = p;
    // over the rate is a bug for the window limiters, by design for the other two
    const over = p > LIMIT, planned = algo === 'token' || algo === 'conc';
    verdictEl.className = 'pill ' + (!over ? 'good' : planned ? 'warn' : 'bad');
    verdictEl.textContent = !over ? 'within 8 per second'
      : algo === 'token' ? 'burst allowed by the bucket'
      : algo === 'conc' ? 'no per-second cap' : 'over 8 per second';
    noteEl.textContent = NOTE[algo][traffic];
  }
  async function render(animate) {
    const id = ++run;
    const times = TRAFFIC[traffic], res = simulate(algo, times);
    const nCols = Math.ceil((times[times.length - 1] + 1) / WIN);
    ruleEl.textContent = RULE[algo];
    burstBtn.setAttribute('aria-pressed', String(traffic === 'burst'));
    steadyBtn.setAttribute('aria-pressed', String(traffic === 'steady'));
    burstBtn.classList.toggle('ghost', traffic !== 'burst');
    steadyBtn.classList.toggle('ghost', traffic !== 'steady');
    colsEl.style.setProperty('--rl-n', nCols);
    colsEl.innerHTML = Array.from({ length: nCols }, (_, c) =>
      `<div class="rl-col"><div class="rl-head"><span>${c}\u2013${c + 1} s</span><span class="rl-cnt" data-c="${c}"></span></div>` +
      `<div class="rl-chips">${res.filter(r => Math.floor(r.t / WIN) === c).map(r => `<span class="chip rl-c" data-i="${r.i}">${sec(r.t)}</span>`).join('')}</div></div>`).join('');
    const chips = [];
    $$('.rl-c', colsEl).forEach(ch => { chips[+ch.dataset.i] = ch; });
    const cnts = $$('.rl-cnt', colsEl);
    if (!animate) {
      res.forEach(r => setChip(chips[r.i], r));
      cnts.forEach((el, c) => { el.textContent = colCount(res, c, res.length); });
      finish(res);
      return;
    }
    chips.forEach((ch, i) => { ch.className = 'chip rl-c rl-wait'; ch.setAttribute('aria-label', `Request ${i + 1}: not sent yet`); ch.title = ''; });
    cnts.forEach(el => { el.textContent = ''; });
    showCounts({ ok: 0, q: 0, rej: 0 });
    peakEl.textContent = '\u2026';
    verdictEl.className = 'pill'; verdictEl.textContent = 'sending';
    noteEl.textContent = '';
    let prev = 0;
    for (const r of res) {
      await sleep(Math.min(400, (r.t - prev) * 0.8));
      if (id !== run) return;
      prev = r.t;
      setChip(chips[r.i], r);
      chips[r.i].classList.add('pop');
      showCounts(counts(res, r.i + 1));
      const c = Math.floor(r.t / WIN);
      cnts[c].textContent = colCount(res, c, r.i + 1);
    }
    finish(res);
  }

  algo = seg(root, 'm', m => { algo = m; render(false); }) || 'fixed';
  burstBtn.addEventListener('click', () => { traffic = 'burst'; render(true); });
  steadyBtn.addEventListener('click', () => { traffic = 'steady'; render(true); });
  render(false);
})();

/* ---------- strongly typed ids ---------- */
(() => {
  const root = $('#v-dm-ids');
  if (!root) return;
  const code = $('#dm-code'), log = $('#dm-log'), btn = $('#dm-swap');
  const buildEl = $('#dm-build'), whichEl = $('#dm-which'), res = $('#dm-res');
  const loans = { 7731: $('#dm-l7731'), 1042: $('#dm-l1042') };
  const ERRS = [
    "error CS1503: Argument 1: cannot convert from 'LoanId' to 'ApplicantId'",
    "error CS1503: Argument 2: cannot convert from 'ApplicantId' to 'LoanId'"
  ];
  let mode = 'int', swapped = false, run = 0;

  function source() {
    const head = mode === 'int'
      ? 'void Approve(int applicantId, int loanId) { ... }\n\n' +
        'int applicantId = 1042;   // Nguyen\n' +
        'int loanId = 7731;        // Nguyen\'s loan\n\n'
      : 'void Approve(ApplicantId applicantId, LoanId loanId) { ... }\n\n' +
        'var applicantId = new ApplicantId(1042);   // Nguyen\n' +
        'var loanId = new LoanId(7731);             // Nguyen\'s loan\n\n';
    const args = swapped ? ['loanId', 'applicantId'] : ['applicantId', 'loanId'];
    const a = s => swapped ? `<span class="dm-arg">${hl(s)}</span>` : hl(s);
    return hl(head) + hl('Approve(') + a(args[0]) + hl(', ') + a(args[1]) + hl(');');
  }

  function outcome() {
    if (mode === 'typed' && swapped) return { built: false, approved: 0 };
    return { built: true, approved: swapped ? 1042 : 7731 };
  }

  function logLines(o) {
    const lines = [['in', '> dotnet build']];
    if (!o.built) {
      ERRS.forEach(e => lines.push(['dm-err', e]));
      lines.push(['', 'Build FAILED. Nothing ran, so no loan changed.']);
    } else {
      lines.push(['', 'Build succeeded.'], ['in', '> POST /api/loans/approve']);
      lines.push([o.approved === 7731 ? 'dm-ok' : 'dm-err', `UPDATE Loans SET Status = 'Approved' WHERE LoanId = ${o.approved};`]);
      lines.push(['', '(1 row affected)']);
    }
    return lines;
  }

  const line = ([cls, text]) => `<div${cls ? ` class="${cls}"` : ''}>${esc(text)}</div>`;

  function setLoans(approved) {
    for (const [id, el] of Object.entries(loans)) {
      const hit = Number(id) === approved;
      el.classList.toggle('dm-good', hit && approved === 7731);
      el.classList.toggle('dm-bad', hit && approved === 1042);
      $('.pill', el).textContent = hit ? 'Approved' : 'Submitted';
    }
  }

  function setStats(o) {
    buildEl.textContent = o.built ? 'OK' : 'Failed';
    whichEl.textContent = o.approved ? '#' + o.approved : 'none';
    if (!o.built) { res.className = 'pill good'; res.textContent = 'Caught at compile time'; }
    else if (o.approved === 7731) { res.className = 'pill good'; res.textContent = 'Right loan approved'; }
    else { res.className = 'pill bad'; res.textContent = 'Wrong loan approved'; }
  }

  async function render(animate) {
    const id = ++run;
    code.innerHTML = source();
    btn.textContent = swapped ? 'Put them back' : 'Swap arguments';
    btn.setAttribute('aria-pressed', String(swapped));
    const o = outcome(), lines = logLines(o);
    if (!animate) {
      log.innerHTML = lines.map(line).join('');
      setLoans(o.approved); setStats(o);
      return;
    }
    log.innerHTML = '';
    setLoans(0);
    buildEl.textContent = '...'; whichEl.textContent = '...';
    res.className = 'pill'; res.textContent = 'Building';
    for (const l of lines) {
      await sleep(320);
      if (id !== run) return;
      log.insertAdjacentHTML('beforeend', line(l));
    }
    setLoans(o.approved); setStats(o);
  }

  mode = seg(root, 'm', m => { mode = m; render(true); }) || 'int';
  btn.addEventListener('click', () => { swapped = !swapped; render(true); });
  render(false);
})();

/* ---------- sign-in across classic ASP, Web Forms and Core ---------- */
(() => {
  const root = $('#v-ss-bridge');
  if (!root) return;
  const appsEl = $('#ss-apps', root), logEl = $('#ss-log', root);
  const APPS = [
    { id: 'asp', name: 'Classic ASP', path: '/legacy/pipeline.asp' },
    { id: 'wf', name: 'Web Forms', path: '/Loans/Details.aspx?id=42' },
    { id: 'core', name: 'ASP.NET Core', path: '/api/loans/42' }
  ];
  const PILL = {
    in: ['good', 'signed in as broker42'],
    again: ['warn', 'signed in as broker42 (second sign-in)'],
    anon: ['bad', 'anonymous']
  };
  let mode = 'none', coreLost = false, run = 0;

  // what each app sees in the current mode: state, cookie it reads, short reason
  function view(id) {
    if (id === 'asp') {
      return mode === 'full'
        ? { st: 'in', reads: 'app_bridge token → dbo.SessionBridge', note: 'Looks the token up in the bridge table.' }
        : { st: 'anon', reads: 'ASPSESSIONID…', note: 'Cannot decrypt either .NET cookie, and nothing put the user in its session.' };
    }
    if (id === 'wf') {
      return mode === 'none'
        ? { st: 'in', reads: '.ASPXAUTH (machine key)', note: 'The broker signed in on this app.' }
        : { st: 'in', reads: '.AspNet.SharedCookie (OWIN + Interop)', note: 'The broker signed in here. The cookie is written with the shared key ring.' };
    }
    if (mode === 'none') {
      return coreLost
        ? { st: 'anon', reads: '.AspNetCore.Cookies (keys in memory)', note: 'The restart made new keys, so the old cookie no longer decrypts.' }
        : { st: 'again', reads: '.AspNetCore.Cookies (keys in memory)', note: 'Cannot read .ASPXAUTH, so the broker had to sign in here too.' };
    }
    return { st: 'in', reads: '.AspNet.SharedCookie (shared key ring)', note: 'Same cookie name, scheme, application name and keys.' };
  }

  function render() {
    appsEl.innerHTML = APPS.map(a => {
      const v = view(a.id), [cls, text] = PILL[v.st];
      return `<div class="box ss-app" data-app="${a.id}">
        <b>${a.name}</b>
        <span class="ss-path">${esc(a.path)}</span>
        <span class="ss-reads">reads ${esc(v.reads)}</span>
        <span class="pill ${cls}">${text}</span>
        <span class="ss-note">${esc(v.note)}</span>
      </div>`;
    }).join('');
  }

  function log(lines) {
    logEl.innerHTML = lines.map(([t, c]) => `<div${c ? ` class="${c}"` : ''}>${esc(t)}</div>`).join('');
  }
  function addLog(t, c) {
    logEl.insertAdjacentHTML('beforeend', `<div${c ? ` class="${c}"` : ''}>${esc(t)}</div>`);
  }
  function intro() {
    const seen = APPS.filter(a => view(a.id).st !== 'anon').length;
    log([
      ['POST /Account/SignIn.aspx → 302, broker42 signed in on Web Forms', ''],
      [`${seen} of 3 apps recognise the broker. Press Visit pages to walk the site.`, 'in']
    ]);
  }

  async function visit() {
    const id = ++run;
    render();
    log([['broker42 opens three pages in a row', '']]);
    for (const a of APPS) {
      const box = $(`[data-app="${a.id}"]`, appsEl), v = view(a.id);
      box.classList.add('ping');
      await sleep(500);
      if (id !== run) return;
      box.classList.remove('ping');
      box.classList.add(v.st === 'anon' ? 'ss-miss' : 'recv');
      addLog(`GET ${a.path} → ${v.st === 'anon' ? 'anonymous, sent to sign in' : 'broker42'}`, v.st === 'anon' ? 'ss-l-bad' : 'ss-l-ok');
      await sleep(250);
      if (id !== run) return;
    }
    const seen = APPS.filter(a => view(a.id).st !== 'anon').length;
    addLog(seen === 3 ? 'Signed in on every page.' : `Signed in on ${seen} of 3 pages.`, 'in');
  }

  async function restart() {
    const id = ++run;
    if (mode === 'none') coreLost = true;
    render();
    const box = $('[data-app="core"]', appsEl);
    box.classList.add('ping');
    log(mode === 'none'
      ? [['Core server restarted. Its keys were only in memory, so it made new ones.', 'in'],
         ['The .AspNetCore.Cookies cookie no longer decrypts: broker42 is signed out of Core.', 'ss-l-bad']]
      : [['Core server restarted. It loaded the keys from the shared store.', 'in'],
         ['The shared cookie still decrypts: broker42 stays signed in.', 'ss-l-ok']]);
    await sleep(600);
    if (id !== run) return;
    box.classList.remove('ping');
  }

  mode = seg(root, 'm', m => { ++run; mode = m; coreLost = false; render(); intro(); }) || 'none';
  $('#ss-visit', root).addEventListener('click', visit);
  $('#ss-restart', root).addEventListener('click', restart);
  render();
  intro();
})();

/* ---------- refactoring: one big change vs small steps (v-rf-steps) ---------- */
(() => {
  const root = $('#v-rf-steps');
  if (!root) return;
  const list = $('#rf-steps'), end = $('#rf-end'), btn = $('#rf-run');
  const searchEl = $('#rf-search'), foundEl = $('#rf-found'), runsEl = $('#rf-runs');
  const STEPS = [
    'Rename <code>amt</code> to <code>loanAmount</code>',
    'Extract <code>GetValuationType</code> out of <code>btnSave_Click</code>',
    'Pass <code>today</code> in instead of reading <code>DateTime.Now</code>',
    'Move <code>GetValuationType</code> into a <code>ValuationRules</code> class',
    'Name the magic number: <code>SecondValuationFrom = 1000000</code>',
    'Merge two nested <code>If</code> blocks into one condition',
    'Delete an unused variable',
    'Rename <code>ValType</code> to <code>ValuationType</code>'
  ];
  const BUG = 5;   // step 6
  const NOTE_BIG = esc('>= became >, so a loan of exactly $1,000,000 skips its second valuation');
  const NOTE_SMALL = esc('$1,000,000: recorded "Second valuation", now "Standard". Undone, redone with >=');
  let mode = 'big', run = 0;

  const pill = (cls, text) => `<span class="pill ${cls}">${text}</span>`;
  function setRow(i, cls, pills, note) {
    const li = list.children[i];
    li.className = 'rf-step' + (cls ? ' ' + cls : '');
    li.innerHTML = `<span class="rf-n">${i + 1}</span><span class="rf-d">${STEPS[i]}</span><span class="rf-p">${pills.join('')}</span>` +
      (note ? `<span class="rf-note">${note}</span>` : '');
  }
  function setEnd(cls, title, text) {
    end.className = 'rf-end' + (cls ? ' ' + cls : '');
    end.innerHTML = `<b>${title}</b>${text}`;
  }
  function setStats(search, found, runs) {
    searchEl.textContent = search; foundEl.textContent = found; runsEl.textContent = runs;
  }

  function finalRow(i) {
    if (mode === 'big') {
      if (i === BUG) setRow(i, 'rf-culprit', [pill('warn', 'not tested'), pill('bad', 'the bug')], NOTE_BIG);
      else setRow(i, 'rf-suspect', [pill('warn', 'not tested')]);
    } else if (i === BUG) {
      setRow(i, 'rf-caught', [pill('bad', '1 case changed'), pill('good', 'fixed, 40/40')], NOTE_SMALL);
    } else {
      setRow(i, '', [pill('good', '40/40 pass')]);
    }
  }
  function finalEnd() {
    if (mode === 'big') {
      setEnd('rf-bad', 'Released after a quick manual check',
        'Weeks later a $1,000,000 loan settles without its second valuation. All eight edits went out as one change, so all eight had to be searched to find it.');
      setStats(8, 'in production', 0);
    } else {
      setEnd('rf-good', 'Released',
        'Every step passed the same 40 recorded cases before the next one started. The one behaviour change failed at step 6, the step that caused it, and never reached a customer.');
      setStats(1, 'at step 6', 9);
    }
  }
  function render() {
    run++;
    STEPS.forEach((_, i) => finalRow(i));
    finalEnd();
  }

  async function play() {
    const id = ++run;
    STEPS.forEach((_, i) => setRow(i, '', [pill('', 'waiting')]));
    setEnd('rf-wait', 'Not released yet', 'The refactor is in progress.');
    setStats('…', '…', 0);
    let runs = 0;
    if (mode === 'big') {
      for (let i = 0; i < STEPS.length; i++) {
        await sleep(220);
        if (id !== run) return;
        setRow(i, '', [pill('warn', 'edited')]);
      }
      await sleep(400);
      if (id !== run) return;
      setEnd('rf-wait', 'Quick manual check', 'Three loans clicked through on the page. All look fine.');
      await sleep(900);
      if (id !== run) return;
      setEnd('rf-bad', 'Production bug', 'A $1,000,000 loan settled without its second valuation. Searching all eight edits…');
      for (let i = 0; i < STEPS.length; i++) {
        await sleep(170);
        if (id !== run) return;
        setRow(i, 'rf-suspect', [pill('warn', 'not tested')]);
      }
      await sleep(300);
      if (id !== run) return;
    } else {
      for (let i = 0; i < STEPS.length; i++) {
        setRow(i, '', [pill('', 'testing…')]);
        await sleep(260);
        if (id !== run) return;
        runsEl.textContent = ++runs;
        if (i === BUG) {
          setRow(i, 'rf-caught', [pill('bad', '1 case changed')], NOTE_SMALL);
          await sleep(900);
          if (id !== run) return;
          runsEl.textContent = ++runs;
        }
        finalRow(i);
      }
      await sleep(250);
      if (id !== run) return;
    }
    STEPS.forEach((_, i) => finalRow(i));
    finalEnd();
  }

  list.innerHTML = STEPS.map(() => '<li class="rf-step"></li>').join('');
  mode = seg(root, 'm', m => { mode = m; render(); }) || 'big';
  btn.addEventListener('click', play);
  render();
})();

/* ---------- audit: what each approach can answer ---------- */
(() => {
  const fig = $('#v-au-hist');
  if (!fig) return;
  const list = $('#au-edits'), slider = $('#au-t'), tOut = $('#au-t-out'), row = $('#au-row');
  const oldPill = $('#au-old'), whoPill = $('#au-who'), note = $('#au-note'), btn = $('#au-play');

  // Sydney time (UTC+11 in March) and the UTC stamp a temporal table stores
  const EDITS = [
    { local: '28 Feb 16:20', utc: '28 Feb 05:20 UTC', who: 'o.nguyen', what: 'Created: $450,000 · 6.19% · broker 17', via: 'LoanApi · EF Core', ef: true },
    { local: '1 Mar 10:12', utc: '28 Feb 23:12 UTC', who: 'o.nguyen', what: 'Amount $450,000 → $480,000', via: 'LoanApi · EF Core', ef: true },
    { local: '3 Mar 14:40', utc: '3 Mar 03:40 UTC', who: 'p.shah', what: 'Rate 6.19% → 5.99%', via: 'LoanApi · EF Core', ef: true },
    { local: '6 Mar 09:05', utc: '5 Mar 22:05 UTC', who: 'k.lee', what: 'Broker 17 → 23', via: 'classic ASP · usp_ReassignBroker', ef: false }
  ];
  // true state of the row after each edit
  const STATE = [
    { Amount: '$450,000', Rate: '6.19%', Broker: '17' },
    { Amount: '$480,000', Rate: '6.19%', Broker: '17' },
    { Amount: '$480,000', Rate: '5.99%', Broker: '17' },
    { Amount: '$480,000', Rate: '5.99%', Broker: '23' }
  ];
  const STOPS = ['28 Feb, 5 pm', '2 Mar, 9 am', '5 Mar, 9 am', 'Now (7 Mar)'];
  const NOW = STATE.length - 1;

  const PILLS = {
    none: [['bad', 'Old values: no'], ['bad', 'Who: no']],
    temporal: [['good', 'Old values: every write'], ['bad', 'Who: no (add ModifiedBy)']],
    app: [['warn', 'Old values: EF updates only'], ['warn', 'Who: EF updates only']]
  };
  const NOTES = {
    none: 'Who moved loan 1001 to broker 23? Nobody can say, and nobody can prove it was ever anything else. Only today\u2019s row exists.',
    temporal: 'Every version is kept, whoever wrote it, so any "as of" view is right. The history shows broker 17 until 5 Mar 22:05 UTC, then 23, but not who made either change.',
    app: 'The log names o.nguyen and p.shah with old and new values. The broker change went through a stored procedure, so the interceptor never saw it, and an "as of" view rebuilt from the log shows broker 23 too early.'
  };

  function editStatus(m, e, i) {
    if (m === 'none') return ['bad', 'Not recorded'];
    if (m === 'temporal') return ['warn', `Version kept · ${e.utc} · user unknown`];
    if (!e.ef) return ['bad', 'Not logged: EF Core never saw this write'];
    if (!i) return ['warn', 'Not logged: the sample audits updates only'];
    return ['good', `Logged · ${e.who} · old and new values`];
  }

  // [value, class, sub-label] for one field at stop t
  function cell(m, t, f) {
    const truth = STATE[t][f];
    if (t === NOW) return [truth, 'au-ok', 'current row'];
    if (m === 'none') return ['?', 'au-unk', 'only today\u2019s value is stored'];
    if (m === 'temporal') return [truth, 'au-ok', 'from the history table'];
    // app log: start from today's row and undo the logged changes made after t
    if (f === 'Broker') return [STATE[NOW][f], 'au-bad', `wrong: it was ${truth}, the change was never logged`];
    return [truth, 'au-ok', 'rebuilt from the audit log'];
  }

  let mode = 'temporal', t = +slider.value, run = 0;

  function paint(fresh) {
    list.innerHTML = EDITS.map((e, i) => {
      const [tone, label] = editStatus(mode, e, i);
      const after = i > t ? ' au-later' : '';
      return `<li class="au-edit${after}${fresh ? ' pop' : ''}"${fresh ? ` style="animation-delay:${i * 0.06}s"` : ''}>` +
        `<span class="au-when">${esc(e.local)}</span>` +
        `<span class="au-what"><b>${esc(e.what)}</b><small>${esc(e.who)} · ${esc(e.via)}</small></span>` +
        `<span class="pill ${tone}">${esc(label)}</span></li>`;
    }).join('');
    tOut.textContent = STOPS[t];
    row.innerHTML = ['Amount', 'Rate', 'Broker'].map(f => {
      const [v, cls, sub] = cell(mode, t, f);
      return `<div class="au-cell ${cls}"><span>${f}</span><b>${esc(v)}</b><small>${esc(sub)}</small></div>`;
    }).join('');
    const [o, w] = PILLS[mode];
    oldPill.className = 'pill ' + o[0]; oldPill.textContent = o[1];
    whoPill.className = 'pill ' + w[0]; whoPill.textContent = w[1];
    note.textContent = NOTES[mode];
  }

  mode = seg(fig, 'm', m => { run++; mode = m; paint(true); }) || mode;
  slider.addEventListener('input', () => { run++; t = +slider.value; paint(false); });

  btn.addEventListener('click', async () => {
    const id = ++run;
    for (let i = 0; i <= NOW; i++) {
      t = i; slider.value = String(i); paint(false);
      await sleep(900);
      if (id !== run) return;
    }
  });

  paint(false);
})();

/* ---------- DI advanced: what gets created per request (v-dx-tree) ---------- */
(() => {
  const root = $('#v-dx-tree');
  if (!root) return;
  const bootEl = $('#dx-boot'), reqsEl = $('#dx-reqs'), capEl = $('#dx-cap'), btn = $('#dx-run');
  // life: r = per request (controller), c = scoped, s = singleton, x = scoped but captured by a singleton
  // t = type, used to count new vs reused objects; id = instance number in request 1 and request 2
  // pre = existed before the first request (registered instance, or the container's own scope factory)
  const S = {
    plain: {
      nodes: [
        { d: 0, t: 'LoansController', life: 'r', id: [1, 2] },
        { d: 1, t: 'LoanService', life: 'c', id: [1, 2] },
        { d: 2, t: 'SqlLoanRepository', name: 'ILoanRepository \u2192 SqlLoanRepository', life: 'c', id: [1, 2] },
        { d: 3, t: 'LoansDbContext', life: 'c', id: [1, 2] },
        { d: 1, t: 'RateCache', life: 's', id: [1, 1] },
        { d: 2, t: 'IServiceScopeFactory', life: 's', id: [1, 1], pre: true }
      ],
      cap: 'Each request gets its own LoanService, repository and LoansDbContext (#1, then #2). RateCache is a singleton and is reused. That is safe because it only holds IServiceScopeFactory and creates its own scope each time it reloads.'
    },
    decor: {
      nodes: [
        { d: 0, t: 'LoansController', life: 'r', id: [1, 2] },
        { d: 1, t: 'LoanService', life: 'c', id: [1, 2] },
        { d: 2, t: 'TimedLoanRepository', name: 'ILoanRepository \u2192 TimedLoanRepository', life: 'c', id: [1, 2] },
        { d: 3, t: 'SqlLoanRepository', life: 'c', id: [1, 2] },
        { d: 4, t: 'LoansDbContext', life: 'c', id: [1, 2] },
        { d: 3, t: 'TimeProvider', life: 's', id: [1, 1], pre: true },
        { d: 3, t: 'ILogger', name: 'ILogger&lt;TimedLoanRepository&gt;', life: 's', id: [1, 1] }
      ],
      cap: 'The factory builds TimedLoanRepository around SqlLoanRepository. Both are scoped, so each request gets a fresh pair, while the clock and logger are shared singletons. LoanService asked for ILoanRepository and never knows the wrapper is there.'
    },
    captive: {
      nodes: [
        { d: 0, t: 'LoansController', life: 'r', id: [1, 2] },
        { d: 1, t: 'LoanService', life: 'c', id: [1, 2] },
        { d: 2, t: 'LoansDbContext', life: 'c', id: [1, 3] },
        { d: 1, t: 'RateCache', life: 's', id: [1, 1] },
        { d: 2, t: 'LoansDbContext', life: 'x', id: [2, 2], note: ['captured from the root provider', 'same #2 as request 1: stale'] }
      ],
      cap: {
        prod: 'RateCache takes LoansDbContext in its constructor, and nothing checks that in Production. The context it got while serving request 1 (#2, from the root provider) is the same one in request 2 and every later request: stale tracked rows, and errors when two requests use it at once.',
        dev: 'In Development, ValidateScopes and ValidateOnBuild read every registered constructor at Build(). They find a scoped LoansDbContext inside the singleton RateCache and stop the app before any request arrives. Switch to Production to see what ships when the checks are off.'
      }
    },
    keyed: {
      heads: ['loan $2,100,000', 'loan $480,000'],
      nodes: [
        { d: 0, t: 'LoansController', life: 'r', id: [1, 2] },
        { d: 1, t: 'ValuationOrderer', life: 'c', id: [1, 2] },
        { d: 2, t: ['FullValuation', 'DesktopValuation'], name: ['key "full" \u2192 FullValuation', 'key "desktop" \u2192 DesktopValuation'], life: 'c', id: [1, 1] },
        { d: 1, t: 'RateCache', life: 's', id: [1, 1] }
      ],
      cap: 'ValuationOrderer picks the key from the loan amount. Request 1 resolves the "full" provider and request 2 the "desktop" one, each a scoped instance of its own. The loan amounts are illustrative.'
    }
  };
  const CLS = { r: 'c2', c: 'c1', s: 'c4', x: 'dx-bad' };
  let mode = 'plain', env = 'prod', run = 0;

  const pick = (v, r) => Array.isArray(v) ? v[r] : v;
  const dead = () => mode === 'captive' && env === 'dev';

  function counts(nodes) {
    const seen = new Set(nodes.filter(n => n.pre).map(n => pick(n.t, 0) + '#' + n.id[0])), out = [];
    for (let r = 0; r < 2; r++) {
      let fresh = 0, reused = 0;
      const mine = new Set();
      nodes.forEach(n => {
        const k = pick(n.t, r) + '#' + n.id[r];
        if (mine.has(k)) return;
        mine.add(k);
        if (seen.has(k)) reused++; else fresh++;
      });
      mine.forEach(k => seen.add(k));
      out.push([fresh, reused]);
    }
    return out;
  }

  function setBoot(state) {
    if (state === 'busy') {
      bootEl.className = 'dx-boot';
      bootEl.innerHTML = '<span class="pill">Build()</span><span>Building the container\u2026</span>';
    } else if (dead()) {
      bootEl.className = 'dx-boot dx-fail';
      bootEl.innerHTML = '<span class="pill bad">Build() throws</span><span>Cannot consume scoped service <code>LoansDbContext</code> from singleton <code>RateCache</code>.</span>';
    } else if (mode === 'captive') {
      bootEl.className = 'dx-boot dx-warn';
      bootEl.innerHTML = '<span class="pill warn">Build() OK</span><span>No checks run outside Development, so the mistake ships.</span>';
    } else {
      bootEl.className = 'dx-boot';
      bootEl.innerHTML = env === 'dev'
        ? '<span class="pill good">Build() OK</span><span>ValidateScopes and ValidateOnBuild checked every registered constructor.</span>'
        : '<span class="pill good">Build() OK</span><span>Checks are off outside Development; nothing here needs them.</span>';
    }
  }

  // lit: true = every node shown, false = every node dimmed (waiting)
  function drawReqs(lit) {
    const s = S[mode], cnt = counts(s.nodes), off = dead();
    reqsEl.innerHTML = [0, 1].map(r => {
      const head = `Request ${r + 1}${s.heads ? ' \u00b7 ' + s.heads[r] : ''}`;
      const tally = off ? 'never sent' : `${cnt[r][0]} new \u00b7 ${cnt[r][1]} reused`;
      const rows = s.nodes.map((n, i) => {
        const name = pick(n.name, r) || pick(n.t, r);
        const note = n.note && !off ? `<span class="dx-note">${n.note[r]}</span>` : '';
        return `<div class="dx-node${n.d ? ' dx-child' : ''}${lit && !off ? '' : ' dx-off'}" data-i="${i}" style="--d:${n.d}">` +
          `<span class="dx-name">${name}${note}</span><span class="chip ${CLS[n.life]}">#${n.id[r]}</span></div>`;
      }).join('');
      const msg = off ? '<p class="dx-msg">Never sent: the app did not start.</p>' : '';
      return `<div class="dx-req${off ? ' dx-dead' : ''}"><h5><span>${head}</span><span class="dx-cnt">${tally}</span></h5>${rows}${msg}</div>`;
    }).join('');
  }

  function render() {
    run++;
    setBoot('done');
    drawReqs(true);
    const c = S[mode].cap;
    capEl.textContent = typeof c === 'string' ? c : c[env];
  }

  async function play() {
    const id = ++run;
    setBoot('busy');
    drawReqs(false);
    if (dead()) $$('.dx-req', reqsEl).forEach(el => el.classList.remove('dx-dead'));
    await sleep(600);
    if (id !== run) return;
    setBoot('done');
    if (dead()) { drawReqs(false); return; }
    const reqs = $$('.dx-req', reqsEl);
    for (let r = 0; r < 2; r++) {
      for (const node of $$('.dx-node', reqs[r])) {
        await sleep(180);
        if (id !== run) return;
        node.classList.remove('dx-off');
        node.querySelector('.chip').classList.add('pop');
      }
      await sleep(300);
      if (id !== run) return;
    }
  }

  mode = seg(root, 'm', m => { mode = m; render(); }) || 'plain';
  env = seg(root, 'e', e => { env = e; render(); }) || 'prod';
  btn.addEventListener('click', play);
  render();
})();

/* ---------- deps: NuGet Audit tree ---------- */
(() => {
  const root = $('#v-dp-audit');
  if (!root) return;
  const treeEl = $('#dp-tree'), propsEl = $('#dp-props'), outEl = $('#dp-out');
  const nEl = $('#dp-n'), ciEl = $('#dp-ci'), lvlEl = $('#dp-level'), pinBtn = $('#dp-pin');
  const RANK = { low: 0, moderate: 1, high: 2, critical: 3 };
  const CODE = { low: 'NU1901', moderate: 'NU1902', high: 'NU1903', critical: 'NU1904' };
  // invented packages; d = depth (0 direct, 1 transitive)
  const PKGS = [
    { id: 'Lending.Pdf', v: '3.2.0', d: 0 },
    { id: 'ImageKit.Core', v: '1.4.0', d: 1, sev: 'high', fixed: '1.4.2', via: 'Lending.Pdf' },
    { id: 'Fonts.Shared', v: '2.0.0', d: 1, via: 'Lending.Pdf' },
    { id: 'QuickCsv', v: '5.1.0', d: 0, sev: 'moderate' },
    { id: 'Lending.Rates', v: '1.8.0', d: 0 },
    { id: 'Lending.Common', v: '1.3.0', d: 1, via: 'Lending.Rates' }
  ];
  let view = 'direct', mode = 'direct', pinned = false, run = 0;

  const isPinned = p => pinned && !!p.fixed;
  const verOf = p => isPinned(p) ? p.fixed : p.v;
  const vulnerable = p => !!p.sev && !isPinned(p);
  const checked = p => p.d === 0 || mode === 'all';
  const reported = p => vulnerable(p) && checked(p) && RANK[p.sev] >= RANK[lvlEl.value];
  const sevCls = p => RANK[p.sev] >= 2 ? 'bad' : 'warn';

  function drawTree(flashId) {
    const rows = ['<div class="dp-row dp-root"><span class="dp-name">Loans.Api</span><span class="dp-ver">net8.0</span></div>'];
    let hidden = 0;
    for (const p of PKGS) {
      if (p.d === 1 && view === 'direct') { hidden++; continue; }
      const cls = ['dp-row'];
      if (p.d) cls.push('dp-d1');
      if (reported(p)) cls.push('dp-' + sevCls(p));
      else if (vulnerable(p)) cls.push('dp-miss');
      if (p.id === flashId) cls.push('dp-flash');
      const kind = isPinned(p) ? '<span class="pill good">pinned</span>' : `<span class="pill">${p.d ? 'transitive' : 'direct'}</span>`;
      const adv = vulnerable(p) ? ` <span class="pill ${sevCls(p)}">${p.sev} advisory</span>` : '';
      let note = '';
      if (vulnerable(p) && !reported(p)) note = checked(p) ? 'below NuGetAuditLevel' : 'not checked';
      else if (p.via) note = 'via ' + p.via;
      rows.push(`<div class="${cls.join(' ')}"><span class="dp-name">${esc(p.id)}</span><span class="dp-ver">${verOf(p)}</span>${kind}${adv}${note ? `<span class="dp-note">${note}</span>` : ''}</div>`);
    }
    if (hidden) rows.push(`<div class="dp-row dp-d1 dp-more">+ ${hidden} transitive packages not shown</div>`);
    treeEl.innerHTML = rows.join('');
  }

  function drawProps(fresh) {
    const add = s => `<span class="val">${esc(s)}</span>`;
    const L = ['<Project>', '  <PropertyGroup>', '    <ManagePackageVersionsCentrally>true</ManagePackageVersionsCentrally>'].map(esc);
    if (pinned) L.push(add('    <CentralPackageTransitivePinningEnabled>true</CentralPackageTransitivePinningEnabled>'));
    L.push(...['  </PropertyGroup>', '  <ItemGroup>',
      '    <PackageVersion Include="Lending.Pdf" Version="3.2.0" />',
      '    <PackageVersion Include="QuickCsv" Version="5.1.0" />',
      '    <PackageVersion Include="Lending.Rates" Version="1.8.0" />'].map(esc));
    if (pinned) L.push(add('    <PackageVersion Include="ImageKit.Core" Version="1.4.2" />'));
    L.push(...['  </ItemGroup>', '</Project>'].map(esc));
    propsEl.innerHTML = L.join('\n');
    if (fresh) propsEl.scrollLeft = 0;
  }

  function drawOut() {
    const L = ['<span class="cm">&gt; dotnet restore</span>', '  Determining projects to restore...'];
    let n = 0, fail = false;
    for (const p of PKGS) {
      if (!p.sev) continue;
      if (reported(p)) {
        n++; if (RANK[p.sev] >= 2) fail = true;
        L.push(`Loans.Api.csproj : <span class="${RANK[p.sev] >= 2 ? 'dp-er' : 'dp-wn'}">warning ${CODE[p.sev]}</span>: Package '${esc(p.id)}' ${verOf(p)} has a known ${p.sev} severity vulnerability, (advisory link)`);
      } else if (vulnerable(p) && !checked(p)) {
        L.push(`<span class="cm"># not checked in audit mode direct: ${esc(p.id)} ${verOf(p)} (transitive, ${p.sev})</span>`);
      } else if (vulnerable(p)) {
        L.push(`<span class="cm"># below NuGetAuditLevel ${lvlEl.value}: ${esc(p.id)} (${p.sev})</span>`);
      }
    }
    if (!n) L.push('<span class="cm"># no audit warnings</span>');
    L.push('  Restored src/Loans.Api/Loans.Api.csproj (in 1.2 sec).');
    outEl.innerHTML = L.join('\n');
    nEl.textContent = n;
    ciEl.className = 'pill ' + (fail ? 'bad' : 'good');
    ciEl.textContent = 'Audit job, NU1903;NU1904 as errors: ' + (fail ? 'fails' : 'passes');
  }

  function drawAll() { run++; drawTree(); drawProps(); drawOut(); }

  async function togglePin() {
    const id = ++run;
    pinned = !pinned;
    pinBtn.textContent = pinned ? 'Undo pin' : 'Pin it';
    pinBtn.setAttribute('aria-pressed', String(pinned));
    if (!pinned) { drawTree(); drawProps(); drawOut(); return; }
    drawProps(true);
    outEl.innerHTML = '<span class="cm">&gt; dotnet restore</span>\n  Determining projects to restore...';
    await sleep(600); if (id !== run) return;
    drawTree('ImageKit.Core');
    await sleep(450); if (id !== run) return;
    drawOut();
  }

  view = seg(root, 'v', v => { view = v; drawAll(); }) || view;
  mode = seg(root, 'm', m => { mode = m; drawAll(); }) || mode;
  lvlEl.addEventListener('change', drawAll);
  pinBtn.addEventListener('click', togglePin);
  drawAll();
})();

/* ---------- CSV injection ---------- */
(() => {
  const root = $('#v-xp-inj');
  if (!root) return;
  const q = $('#xp-q'), raw = $('#xp-raw'), grid = $('#xp-grid'), res = $('#xp-res'), why = $('#xp-why');
  const START = '=+-@\t\r\n\uFF1D\uFF0B\uFF0D\uFF20';
  const HEAD = ['LoanId', 'Surname', 'Amount'];
  let quoting = 'rfc', escf = 'off';

  // what the export writes for the surname field
  function field(v) {
    if (!v) return '';
    const danger = START.includes(v[0]);
    if (escf === 'on' && danger) return quoting === 'rfc' ? '"\'' + v.replace(/"/g, '""') + '"' : "'" + v;
    if (quoting === 'naive') return v;
    return /[,;"\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }

  // lenient RFC 4180 reader for one line, the way a spreadsheet splits it
  function parse(line) {
    const out = [];
    let i = 0;
    for (;;) {
      let cell = '';
      if (line[i] === '"') {
        i++;
        while (i < line.length) {
          if (line[i] === '"') {
            if (line[i + 1] === '"') { cell += '"'; i += 2; continue; }
            i++; break;
          }
          cell += line[i++];
        }
      }
      while (i < line.length && line[i] !== ',') cell += line[i++];
      out.push(cell);
      if (i >= line.length) return out;
      i++;
    }
  }

  // tiny calculator: numbers, + - * / ( ) and SUM(...)
  function calc(s) {
    let p = 0;
    const ws = () => { while (s[p] === ' ') p++; };
    function prim() {
      ws();
      if (s.slice(p, p + 4).toUpperCase() === 'SUM(') { p += 4; const v = expr(); ws(); if (s[p] !== ')') throw 0; p++; return v; }
      if (s[p] === '(') { p++; const v = expr(); ws(); if (s[p] !== ')') throw 0; p++; return v; }
      if (s[p] === '-') { p++; return -prim(); }
      if (s[p] === '+') { p++; return prim(); }
      const m = /^\d+(\.\d+)?/.exec(s.slice(p));
      if (!m) throw 0;
      p += m[0].length;
      return parseFloat(m[0]);
    }
    function term() {
      let v = prim();
      for (;;) { ws(); if (s[p] === '*') { p++; v *= prim(); } else if (s[p] === '/') { p++; v /= prim(); } else return v; }
    }
    function expr() {
      let v = term();
      for (;;) { ws(); if (s[p] === '+') { p++; v += term(); } else if (s[p] === '-') { p++; v -= term(); } else return v; }
    }
    try { const v = expr(); ws(); return p === s.length && isFinite(v) ? v : null; } catch (e) { return null; }
  }

  function classify(c) {
    if (c === '') return { kind: 'empty' };
    if (c[0] === "'") return { kind: 'esc', html: `<span class="xp-ap">'</span>${esc(c.slice(1))}` };
    if (/^[+-]?\d+(\.\d+)?$/.test(c)) return { kind: 'num', html: esc(String(Number(c))), lost: /^\+|^0\d/.test(c) };
    if (START.includes(c[0])) {
      const body = c.replace(/^[=@\uFF1D\uFF20]/, '');
      const link = /^HYPERLINK\(\s*"([^"]*)"((?:\s*&\s*[A-Z]+\d+)*)\s*,\s*"([^"]*)"\s*\)$/i.exec(body);
      if (link) return { kind: 'formula', sub: 'link', html: `<span class="xp-fx">&fnof;</span><span class="xp-link">${esc(link[3])}</span>` };
      const v = calc(body);
      if (v !== null) return { kind: 'formula', sub: 'calc', value: v, html: `<span class="xp-fx">&fnof;</span>${esc(String(v))}` };
      return { kind: 'formula', sub: 'other', html: `<span class="xp-fx">&fnof;</span>${esc(c)}` };
    }
    return { kind: 'text', html: esc(c) };
  }

  function render() {
    const v = q.value, f = field(v);
    raw.innerHTML = `${HEAD.join(',')}\n10234,<span class="xp-f">${esc(f)}</span>,250000.00`;
    const cells = parse(`10234,${f},250000.00`).map(classify);
    const cols = Math.max(3, cells.length), shifted = cells.length !== 3;
    const letters = Array.from({ length: cols }, (_, i) => String.fromCharCode(65 + i));
    const cls = (c, i) => {
      const k = [];
      if (c.kind === 'num') k.push('xp-num');
      if (c.kind === 'formula' || (c.kind === 'num' && c.lost && i === 1)) k.push('xp-bad');
      else if (shifted && i >= 2) k.push('xp-warn');
      else if (c.kind === 'esc') k.push('xp-ok');
      return k.length ? ` class="${k.join(' ')}"` : '';
    };
    grid.innerHTML =
      `<tr><th scope="col"></th>${letters.map(l => `<th scope="col">${l}</th>`).join('')}</tr>` +
      `<tr><th scope="row">1</th>${letters.map((_, i) => `<td>${HEAD[i] || ''}</td>`).join('')}</tr>` +
      `<tr><th scope="row">2</th>${letters.map((_, i) => cells[i] ? `<td${cls(cells[i], i)}>${cells[i].html || ''}</td>` : '<td></td>').join('')}</tr>`;

    const formula = cells.find(c => c.kind === 'formula'), sur = cells[1];
    let tone, label, text;
    if (formula) {
      tone = 'bad'; label = 'Runs as a formula';
      text = formula.sub === 'link'
        ? 'The cell shows a link. Clicking it opens evil.test with the loan id and amount from this row in the address.'
        : formula.sub === 'calc'
          ? `The spreadsheet shows ${formula.value} instead of what the applicant typed. Any other formula would run the same way.`
          : 'The spreadsheet tries to run the text as a formula instead of showing it.';
      if (shifted) text += ' The comma also split the value into extra columns.';
      else if (f[0] === '"') text += ' Quoting did not help: the quotes are removed before the formula runs.';
    } else if (shifted) {
      tone = 'bad'; label = 'Columns shifted';
      text = 'A comma inside the surname split it into more than one cell, so the amount now sits under the wrong heading.';
    } else if (sur.kind === 'num') {
      tone = sur.lost ? 'bad' : 'warn'; label = 'Read as a number';
      text = sur.lost ? 'The spreadsheet turns the text into a number, so the plus sign is gone.' : 'The spreadsheet stores the surname as a number, not as the text typed.';
    } else if (sur.kind === 'esc') {
      tone = 'good'; label = 'Shown as text';
      text = 'The apostrophe in front makes the spreadsheet treat the cell as text, so nothing runs.';
    } else if (sur.kind === 'empty') {
      tone = 'good'; label = 'Empty cell';
      text = 'An empty field is written as nothing between the commas.';
    } else {
      tone = 'good'; label = 'Plain text';
      text = v.includes('"') && quoting === 'rfc'
        ? 'The quotes inside were doubled in a quoted field, so the spreadsheet shows them as typed.'
        : /[,;]/.test(v) ? 'The field was wrapped in quotes, so the comma stays inside one cell.' : 'Nothing special in this value, so it arrives as typed.';
    }
    res.className = 'pill ' + tone; res.textContent = label; why.textContent = text;
  }

  quoting = seg(root, 'q', m => { quoting = m; render(); }) || quoting;
  escf = seg(root, 'f', m => { escf = m; render(); }) || escf;
  q.addEventListener('input', render);
  $$('#xp-pre button').forEach(b => b.addEventListener('click', () => { q.value = b.textContent; render(); }));
  render();
})();

/* ---------- duplicate submits: no guard vs check then insert vs unique constraint ---------- */
(() => {
  const root = $('#v-ip-race');
  if (!root) return;
  const tl = $('#ip-tl'), rowsEl = $('#ip-rows'), sqlEl = $('#ip-sql'), countEl = $('#ip-count');
  const pill = { A: $('#ip-a'), B: $('#ip-b') }, verdict = $('#ip-verdict'), btn = $('#ip-play');
  const INSERT = 'INSERT dbo.Applications (BrokerId, ExternalRef, Amount)\nVALUES (@BrokerId, @ExternalRef, @Amount);';
  const SQL = {
    none: '-- no guard\n' + INSERT,
    check: 'IF NOT EXISTS (SELECT 1 FROM dbo.Applications\n               WHERE BrokerId = @BrokerId AND ExternalRef = @ExternalRef)\n    INSERT dbo.Applications (BrokerId, ExternalRef, Amount)\n    VALUES (@BrokerId, @ExternalRef, @Amount);',
    unique: '-- table has UNIQUE (BrokerId, ExternalRef)\nBEGIN TRY\n    ' + INSERT.replace('\n', '\n    ') + '\nEND TRY\nBEGIN CATCH\n    IF ERROR_NUMBER() NOT IN (2601, 2627) THROW;\n    SELECT Id FROM dbo.Applications\n    WHERE BrokerId = @BrokerId AND ExternalRef = @ExternalRef;\nEND CATCH'
  };
  // k: '' plain step, 'warn', 'bad', 'good'; row: a row the step inserts; res: the response that step sends
  const STEPS = {
    none: [
      { w: 'A', t: 'INSERT → row #501', row: 501 },
      { w: 'B', t: 'INSERT → row #502, same reference', k: 'bad', row: 502 },
      { w: 'A', t: 'returns 201 Created #501', k: 'good', res: ['201 Created #501', 'good'] },
      { w: 'B', t: 'returns 201 Created #502', k: 'bad', res: ['201 Created #502', 'bad'] }
    ],
    check: [
      { w: 'A', t: 'IF NOT EXISTS → no row found' },
      { w: 'B', t: 'IF NOT EXISTS → no row found, A hasn’t inserted yet', k: 'warn' },
      { w: 'A', t: 'INSERT → row #501', row: 501 },
      { w: 'B', t: 'INSERT → row #502, same reference', k: 'bad', row: 502 },
      { w: 'A', t: 'returns 201 Created #501', k: 'good', res: ['201 Created #501', 'good'] },
      { w: 'B', t: 'returns 201 Created #502', k: 'bad', res: ['201 Created #502', 'bad'] }
    ],
    unique: [
      { w: 'A', t: 'INSERT → row #501, key locked until A commits', row: 501 },
      { w: 'B', t: 'INSERT, same key → waits for A', k: 'warn' },
      { w: 'A', t: 'commits, returns 201 Created #501', k: 'good', res: ['201 Created #501', 'good'] },
      { w: 'B', t: 'INSERT fails: error 2627, duplicate key', k: 'warn' },
      { w: 'B', t: 'CATCH: SELECT → finds row #501' },
      { w: 'B', t: 'returns 200 OK with existing #501', k: 'good', res: ['200 OK, existing #501', 'good'] }
    ]
  };
  let mode = 'none', run = 0;

  function draw(m, upto, now) {
    const steps = STEPS[m];
    let html = '<div class="ip-th">#</div><div class="ip-th">Request A</div><div class="ip-th">Request B</div>';
    steps.forEach((s, i) => {
      const later = i > upto ? ' ip-later' : '';
      const on = i === now ? ' ip-now' : '';
      const cell = who => s.w === who
        ? `<div class="ip-c ip-on${s.k ? ' ip-' + s.k : ''}${later}${on}">${esc(s.t)}</div>`
        : `<div class="ip-c${later}" aria-hidden="true"></div>`;
      html += `<div class="ip-n${later}">${i + 1}</div>${cell('A')}${cell('B')}`;
    });
    tl.innerHTML = html;

    const done = steps.slice(0, upto + 1);
    const rows = done.filter(s => s.row);
    rowsEl.innerHTML = rows.length
      ? rows.map((s, i) => `<span class="chip ${i ? 'ip-dup' : 'ip-row'}${s === steps[now] ? ' pop' : ''}">#${s.row} · BrokerId 7 · REF-1042 · $450,000</span>`).join('')
      : '<span class="ip-empty">no rows yet</span>';
    countEl.textContent = rows.length;

    ['A', 'B'].forEach(w => {
      const r = done.filter(s => s.w === w && s.res).pop();
      pill[w].className = 'pill' + (r ? ' ' + r.res[1] : '');
      pill[w].textContent = `${w}: ${r ? r.res[0] : 'waiting'}`;
    });

    if (upto < steps.length - 1) {
      verdict.className = 'pill';
      verdict.textContent = `step ${upto + 1} of ${steps.length}`;
    } else {
      const dup = rows.length > 1;
      verdict.className = 'pill ' + (dup ? 'bad' : 'good');
      verdict.textContent = dup ? 'Duplicate application' : 'One application, repeat returned existing';
    }
  }

  function show(m) {
    sqlEl.innerHTML = hlSql(SQL[m]);
    draw(m, STEPS[m].length - 1, -1);
  }

  async function play() {
    const id = ++run, m = mode, steps = STEPS[m];
    sqlEl.innerHTML = hlSql(SQL[m]);
    draw(m, -1, -1);
    await sleep(300);
    for (let i = 0; i < steps.length; i++) {
      if (id !== run) return;
      draw(m, i, i);
      await sleep(steps[i].k === 'warn' ? 900 : 650);
    }
    if (id !== run) return;
    draw(m, steps.length - 1, -1);
  }

  mode = seg(root, 'm', m => { mode = m; run++; show(m); });
  btn.addEventListener('click', play);
  show(mode);
})();

/* ---------- httpapi: stale DNS with a captured client ---------- */
(() => {
  const root = $('#v-ha-dns');
  if (!root) return;
  const grid = $('#ha-grid'), logEl = $('#ha-log'), btn = $('#ha-play');
  const failedEl = $('#ha-failed'), lookEl = $('#ha-lookups'), movedEl = $('#ha-moved');
  const siteA = $('#ha-site-a'), siteB = $('#ha-site-b');
  const MIN = 12, PER = 4, MOVE = 3, LIFE = 2;
  const A = '192.0.2.10 (site A)', B = '198.51.100.20 (site B)';
  const pad = n => String(n).padStart(2, '0');
  let mode = 'static', run = 0;

  // one call every 15 s; the connection is replaced every LIFE minutes in 'life' mode
  function plan(m) {
    const calls = [], recycles = [], log = [];
    let site = 'A', failed = 0, moved = null;
    log.push([0, `00:00  open connection, DNS lookup → ${A}`]);
    for (let t = 0; t < MIN; t++) {
      if (m === 'life' && t > 0 && t % LIFE === 0) {
        const next = t >= MOVE ? 'B' : 'A';
        recycles.push(t);
        log.push([t, `${pad(t)}:00  connection is ${LIFE} min old: replaced, DNS lookup → ${next === 'B' ? B : A}`]);
        if (next === 'B' && site === 'A') moved = t;
        site = next;
      }
      if (t === MOVE) {
        log.push([t, `${pad(t)}:00  provider points DNS at 198.51.100.20; site A now answers 503`]);
        if (m === 'static') log.push([t, `${pad(t)}:00  connection to site A is still open: no new DNS lookup`]);
      }
      for (let i = 0; i < PER; i++) {
        const cls = site === 'B' ? 'ha-new' : t < MOVE ? 'ha-ok' : 'ha-fail';
        if (cls === 'ha-fail') failed++;
        calls.push({ t, cls });
      }
    }
    log.push([MIN, m === 'static'
      ? `${pad(MIN)}:00  still on site A: ${failed} calls failed, and counting`
      : `${pad(MIN)}:00  ${failed} calls failed, all in minute ${MOVE}`]);
    return { calls, recycles, log, failed, moved };
  }

  function build(p) {
    grid.innerHTML = Array.from({ length: MIN }, (_, t) =>
      `<div class="ha-col${t === MOVE ? ' ha-dns' : ''}"><span class="ha-min">${t}</span>` +
      '<i class="ha-cell ha-wait"></i>'.repeat(PER) +
      `<span class="ha-mark">${p.recycles.includes(t) ? '↻' : t === MOVE ? 'DNS' : ''}</span></div>`).join('');
    return $$('.ha-cell', grid);
  }
  function stats(failed, lookups, moved, done) {
    failedEl.textContent = failed;
    lookEl.textContent = lookups;
    movedEl.textContent = moved != null ? moved : done ? 'never' : '–';
  }
  function sites(cls) {
    siteA.classList.toggle('recv', cls === 'ha-ok');
    siteA.classList.toggle('ha-down', cls === 'ha-fail');
    siteB.classList.toggle('recv', cls === 'ha-new');
  }
  function logLines(lines, newest) {
    logEl.innerHTML = lines.map((s, i) => `<div${i === newest ? ' class="in"' : ''}>${esc(s)}</div>`).join('');
  }

  function drawFull() {
    const p = plan(mode), cells = build(p);
    cells.forEach((c, i) => { c.className = 'ha-cell ' + p.calls[i].cls; });
    logLines(p.log.map(l => l[1]), -1);
    stats(p.failed, 1 + p.recycles.length, p.moved, true);
    sites(p.calls[p.calls.length - 1].cls);
  }

  async function play() {
    const id = ++run, p = plan(mode), cells = build(p), shown = [];
    let li = 0, failed = 0;
    logLines([], -1); stats(0, 1, null, false); sites('');
    for (let k = 0; k < p.calls.length; k++) {
      const c = p.calls[k];
      let added = false;
      while (li < p.log.length && p.log[li][0] <= c.t) { shown.push(p.log[li++][1]); added = true; }
      if (added) logLines(shown, shown.length - 1);
      if (c.cls === 'ha-fail') failed++;
      cells[k].className = 'ha-cell ' + c.cls + (RM ? '' : ' pop');
      sites(c.cls);
      stats(failed, 1 + p.recycles.filter(r => r <= c.t).length, p.moved != null && c.t >= p.moved ? p.moved : null, false);
      await sleep(70);
      if (id !== run) return;
    }
    while (li < p.log.length) shown.push(p.log[li++][1]);
    logLines(shown, shown.length - 1);
    stats(p.failed, 1 + p.recycles.length, p.moved, true);
  }

  mode = seg(root, 'm', m => { mode = m; run++; drawFull(); }) || 'static';
  btn.addEventListener('click', play);
  drawFull();
})();

/* ---------- XSLT namespace match ---------- */
(() => {
  const root = $('#v-xs-ns');
  if (!root) return;
  const srcEl = $('#xs-src'), sheetEl = $('#xs-sheet'), stepsEl = $('#xs-steps'), outEl = $('#xs-out');
  const resEl = $('#xs-res'), whyEl = $('#xs-why'), btn = $('#xs-run');

  // source nodes, in path order
  const NODES = ['LoanPackage', 'Loan', 'LoanId'];
  const MODES = {
    none: {
      prefix: '', bind: false, exclude: false,
      found: [0, 0, 0],
      out: '<?xml version="1.0" encoding="utf-8"?>\n<ValuationRequest />',
      cls: 'bad', label: 'Empty request, no error',
      why: 'LoanPackage here means "in no namespace". The source root is in urn:example:loan, so the first step finds nothing.'
    },
    bound: {
      prefix: 'ln:', bind: true, exclude: true,
      found: [1, 1, 1],
      out: '<?xml version="1.0" encoding="utf-8"?>\n<ValuationRequest>\n  <LoanRef>7731</LoanRef>\n</ValuationRequest>',
      cls: 'good', label: 'Filled',
      why: 'ln is bound to the same URI as the source, so every step matches.'
    },
    noex: {
      prefix: 'ln:', bind: true, exclude: false,
      found: [1, 1, 1],
      out: '<?xml version="1.0" encoding="utf-8"?>\n<ValuationRequest xmlns:ln="urn:example:loan">\n  <LoanRef>7731</LoanRef>\n</ValuationRequest>',
      cls: 'warn', label: 'Filled, plus xmlns:ln',
      why: 'The data is right, but the unused ln declaration is copied onto the output root. A schema check ignores it, but the bytes the partner receives have changed.'
    }
  };

  const SRC = [
    ['<', 0, ' xmlns="urn:example:loan">'],
    ['  <', 1, '>'],
    ['    <', 2, '>7731</LoanId>'],
    ['    <Amount>650000.00</Amount>', -1, ''],
    ['  </Loan>', -1, ''],
    ['</LoanPackage>', -1, '']
  ];

  let mode = 'none', run = 0;

  function drawSource(lit) {
    srcEl.innerHTML = SRC.map(([a, i, b]) => i < 0 ? esc(a) :
      `${esc(a)}<span class="xs-node${lit > i ? ' xs-lit' : ''}">${NODES[i]}</span>${esc(b)}`).join('\n');
  }

  function drawSheet(m) {
    const M = MODES[m], p = M.prefix;
    const sel = t => `<span class="xs-sel">${esc(t)}</span>`;
    const lines = [
      esc('<xsl:stylesheet version="1.0"'),
      esc('    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"') + (M.bind || M.exclude ? '' : '>')
    ];
    if (M.bind) lines.push(`    <span class="xs-add">${esc('xmlns:ln="urn:example:loan"')}</span>` + (M.exclude ? '' : '>'));
    if (M.exclude) lines.push(`    <span class="xs-add">${esc('exclude-result-prefixes="ln"')}</span>>`);
    lines.push(
      esc('  <xsl:output method="xml" indent="yes"/>'),
      esc('  <xsl:template match="/">'),
      esc('    <ValuationRequest>'),
      esc('      <xsl:for-each select="') + sel(`${p}LoanPackage/${p}Loan`) + esc('">'),
      esc('        <LoanRef><xsl:value-of select="') + sel(`${p}LoanId`) + esc('"/></LoanRef>'),
      esc('      </xsl:for-each>'),
      esc('    </ValuationRequest>'),
      esc('  </xsl:template>'),
      esc('</xsl:stylesheet>')
    );
    sheetEl.innerHTML = lines.join('\n');
  }

  // state per step: 'wait' | 'ok' | 'miss' | 'skip'
  function drawSteps(m, states) {
    const M = MODES[m];
    stepsEl.innerHTML = NODES.map((n, i) => {
      const st = states[i];
      const note = st === 'ok' ? '1 node' : st === 'miss' ? '0 nodes' : st === 'skip' ? 'not reached' : '\u2026';
      return `${i ? '<span class="xs-arrow" aria-hidden="true">\u2192</span>' : ''}<span class="xs-step xs-${st}"><code>${M.prefix}${n}</code><small>${note}</small></span>`;
    }).join('');
  }

  function finalStates(m) {
    const f = MODES[m].found, s = [];
    let stopped = false;
    for (let i = 0; i < NODES.length; i++) {
      if (stopped) s.push('skip');
      else if (f[i]) s.push('ok');
      else { s.push('miss'); stopped = true; }
    }
    return s;
  }

  function drawResult(m) {
    const M = MODES[m];
    outEl.textContent = M.out;
    resEl.className = 'pill ' + M.cls; resEl.textContent = M.label;
    whyEl.textContent = M.why;
  }

  function renderFull(m) {
    ++run;
    const s = finalStates(m);
    drawSheet(m);
    drawSource(s.filter(x => x === 'ok').length);
    drawSteps(m, s);
    drawResult(m);
    btn.disabled = false;
  }

  async function play() {
    const id = ++run, m = mode, fin = finalStates(m);
    const cur = NODES.map(() => 'wait');
    btn.disabled = true;
    drawSource(0); drawSteps(m, cur);
    outEl.textContent = '\u2026'; resEl.className = 'pill'; resEl.textContent = 'Running'; whyEl.textContent = '';
    for (let i = 0; i < NODES.length; i++) {
      await sleep(450);
      if (id !== run) return;
      cur[i] = fin[i];
      drawSteps(m, cur);
      if (fin[i] === 'ok') drawSource(i + 1);
    }
    await sleep(350);
    if (id !== run) return;
    drawResult(m);
    btn.disabled = false;
  }

  mode = seg(root, 'm', m => { mode = m; renderFull(m); });
  btn.addEventListener('click', play);
  renderFull(mode);
})();

/* ---------- Windows service: start, poll loop, stop request (v-ws-life) ---------- */
(() => {
  const fig = $('#v-ws-life');
  if (!fig) return;
  const END = 75;
  const laneScm = $('#ws-lane-scm'), laneCode = $('#ws-lane-code'), axis = $('#ws-axis'), marksEl = $('#ws-marks');
  const tEl = $('#ws-t'), stateEl = $('#ws-state'), verdictEl = $('#ws-verdict'), logEl = $('#ws-log'), btn = $('#ws-play');

  // shared by the two host scenarios: OnStart returns at once, four polls, stop request at 40 s
  const hostStart = {
    scm: [[0, 0.5, 'pend', 'Start pending'], [0.5, 40, 'run', 'Running']],
    code: [[0, 0.5, 'start', 'OnStart'], [1, 9, 'job', 'job 1'], [13, 21, 'job', 'job 2'], [25, 33, 'job', 'job 3'], [37, 52, 'job', 'job 4 (slow provider)']],
    log: [
      [0, '', 'Windows → start request'],
      [0.5, 'ws-ok', 'host lifetime answers OnStart at once → Running'],
      [1, '', 'job 1: send valuation request, loan 1041'],
      [13, '', 'job 2: send valuation request, loan 1042'],
      [25, '', 'job 3: poll settlement status, loan 1043'],
      [37, '', 'job 4: send valuation request, loan 1044 (provider slow)'],
      [40, 'in', 'Windows → stop request: stoppingToken cancelled']
    ],
    states: [[0, 'warn', 'Start pending'], [0.5, 'good', 'Running'], [40, 'warn', 'Stop pending']]
  };

  const S = {
    block: {
      scm: [[0, 30, 'pend', 'Start pending'], [30, END, 'fail', 'Start failed: error 1053']],
      code: [[0, END, 'loop', 'OnStart: poll, sleep, poll … never returns']],
      marks: [[30, 'bad', '30 s start limit']],
      log: [
        [0, '', 'Windows → start request, waits for OnStart to return'],
        [0.3, '', 'OnStart enters Do … Loop: poll, sleep 1 min, poll'],
        [30, 'ws-bad', 'no answer after 30 s → error 1053'],
        [30, 'ws-bad', 'start recorded as failed; at boot nobody sees the message']
      ],
      states: [[0, 'warn', 'Start pending'], [30, 'bad', 'Start failed']],
      verdict: ['bad', 'Start failed: error 1053']
    },
    ignore: {
      scm: [...hostStart.scm, [40, 70, 'pend', 'Stop pending'], [70, END, 'off', 'Stopped']],
      code: [...hostStart.code, [54, 72, 'cut', 'job 5 cut off']],
      marks: [[40, 'warn', 'stop request'], [70, 'bad', 'ShutdownTimeout']],
      log: [...hostStart.log,
        [52, '', 'job 4 done'],
        [54, 'ws-bad', 'job 5 started: the loop never checks the token'],
        [60, '', 'job 5: valuation ordered from provider, loan 1045'],
        [70, 'ws-bad', '30 s deadline: host stops anyway, process ends'],
        [70, 'ws-bad', 'job 5 status never saved → ordered again after restart']
      ],
      states: [...hostStart.states, [70, '', 'Stopped']],
      verdict: ['bad', 'Job 5 cut off halfway']
    },
    honour: {
      scm: [...hostStart.scm, [40, 53, 'pend', 'Stop pending'], [53, END, 'off', 'Stopped']],
      code: [...hostStart.code],
      marks: [[40, 'warn', 'stop request'], [70, 'muted', 'ShutdownTimeout']],
      log: [...hostStart.log,
        [52, 'ws-ok', 'job 4 done, status saved'],
        [52.5, 'ws-ok', 'loop checks the token: no new job'],
        [53, 'ws-ok', 'ExecuteAsync returns → host stops → Stopped']
      ],
      states: [...hostStart.states, [53, '', 'Stopped']],
      verdict: ['good', 'Stopped at 53 s, nothing cut off']
    }
  };

  const pct = t => (t / END * 100).toFixed(2) + '%';
  axis.innerHTML = [0, 25, 50, 75].map(v =>
    `<span style="left:${pct(v)}"${v === 0 ? ' class="ws-a0"' : v === END ? ' class="ws-aend"' : ''}>${v} s</span>`).join('');

  function segs(list, now) {
    return list.filter(([from]) => from < now).map(([from, to, cls, label]) => {
      const cut = cls === 'cut' && now >= 70;
      const end = Math.min(cls === 'cut' ? Math.min(to, 70) : to, now);
      return `<span class="ws-seg ws-${cls}${cut ? ' ws-cutend' : ''}" style="left:${pct(from)};width:${pct(end - from)}" title="${esc(label)}: ${from}–${end.toFixed(0)} s">${esc(label)}</span>`;
    }).join('');
  }

  function draw(sc, now, final) {
    laneScm.innerHTML = segs(sc.scm, now);
    laneCode.innerHTML = segs(sc.code, now);
    marksEl.innerHTML = sc.marks.map((m, i) => [...m, i]).filter(([at]) => at <= now || final).map(([at, cls, label, i]) =>
      `<i class="ws-mark ws-m-${cls}" style="left:${pct(at)}"></i><span class="ws-mlab ws-m-${cls}${at > END * 0.5 ? ' ws-right' : ''}${i ? ' ws-row2' : ''}" style="left:${pct(at)}">${esc(label)}</span>`).join('') +
      (final ? '' : `<i class="ws-now" style="left:${pct(now)}"></i>`);
    logEl.innerHTML = sc.log.filter(([at]) => at <= now).map(([at, cls, text]) =>
      `<div${cls ? ` class="${cls}"` : ''}>${at.toFixed(1).padStart(5)} s  ${esc(text)}</div>`).join('');
    logEl.scrollTop = logEl.scrollHeight;
    const st = sc.states.filter(([at]) => at <= now).pop();
    stateEl.className = 'pill' + (st[1] ? ' ' + st[1] : '');
    stateEl.textContent = 'Windows: ' + st[2];
    tEl.textContent = Math.min(now, END).toFixed(0) + ' s';
    if (final) { verdictEl.className = 'pill ' + sc.verdict[0]; verdictEl.textContent = sc.verdict[1]; }
    else { verdictEl.className = 'pill'; verdictEl.textContent = 'running'; }
  }

  let mode = 'block', run = 0;
  async function play(animate) {
    const id = ++run, sc = S[mode];
    if (!animate || RM) { draw(sc, END, true); return; }
    btn.textContent = 'Replay';
    for (let t = 0; t <= END; t += 1) {
      draw(sc, t, false);
      await sleep(80);
      if (id !== run) return;
    }
    draw(sc, END, true);
  }
  mode = seg(fig, 'm', m => { mode = m; btn.textContent = 'Play'; play(false); }) || mode;
  btn.addEventListener('click', () => play(true));
  play(false);
})();

/* ---------- bulk load race (v-bk-race) ---------- */
(() => {
  const fig = $('#v-bk-race');
  if (!fig) return;
  const race = $('#bk-race'), playBtn = $('#bk-play'), tripsEl = $('#bk-trips'), ratioEl = $('#bk-ratio'), noteEl = $('#bk-note');
  // illustrative costs in ms: work per statement, one commit's log write, per-row cost of the one-call methods
  const EXEC = 0.05, FLUSH = 0.5, TVP_ROW = 0.012, BULK_ROW = 0.006, BULK_START = 5;
  const DELAY = { lan: 0.2, vpn: 2 };
  const WAYS = [
    { k: 'loop', name: 'Loop, one INSERT per row', info: n => `${fmtN(n)} round trips · ${fmtN(n)} commits`, ms: (n, r) => n * (r + EXEC + FLUSH) },
    { k: 'tx', name: 'Loop inside one transaction', info: n => `${fmtN(n)} round trips · 1 commit`, ms: (n, r) => n * (r + EXEC) + FLUSH },
    { k: 'tvp', name: 'Table-valued parameter', info: () => '1 round trip · 1 commit', ms: (n, r) => r + n * TVP_ROW + FLUSH },
    { k: 'bulk', name: 'SqlBulkCopy', info: () => 'a few round trips · 1 commit', ms: (n, r) => 3 * r + BULK_START + n * BULK_ROW + FLUSH }
  ];
  function fmtN(n) { return n.toLocaleString('en-AU'); }
  function fmtT(ms) {
    if (ms < 10) return ms.toFixed(1) + ' ms';
    if (ms < 1000) return Math.round(ms) + ' ms';
    const s = ms / 1000;
    if (s < 60) return s.toFixed(1) + ' s';
    const m = Math.floor(s / 60);
    return `${m} min ${Math.round(s - m * 60)} s`;
  }
  let delay = 'lan', rows = 10000, run = 0;
  function times() { return WAYS.map(w => w.ms(rows, DELAY[delay])); }
  race.innerHTML = WAYS.map(w => `<div class="bk-row" data-k="${w.k}"><div class="bk-name"><b>${esc(w.name)}</b><span></span></div><div class="bk-bar"><i class="bk-${w.k}"></i></div><div class="bk-time"></div></div>`).join('');
  const rowEls = $$('.bk-row', race);
  function paint(ts, upTo) {
    const max = Math.max(...ts);
    rowEls.forEach((el, i) => {
      const shown = upTo === undefined ? ts[i] : Math.min(ts[i], upTo);
      $('.bk-name span', el).textContent = WAYS[i].info(rows);
      $('.bk-bar i', el).style.width = (shown / max * 100).toFixed(2) + '%';
      $('.bk-time', el).textContent = fmtT(shown);
      el.classList.toggle('bk-run', upTo !== undefined && shown < ts[i]);
    });
  }
  function summary(ts) {
    const fast = ts.indexOf(Math.min(...ts));
    tripsEl.textContent = fmtN(rows);
    ratioEl.textContent = fmtN(Math.round(Math.max(...ts) / ts[fast])) + '\u00d7';
    let note = `${WAYS[fast].name} is fastest here. `;
    if (WAYS[fast].k === 'tvp') note += 'For small lists a TVP wins, because bulk copy has a bigger start-up cost.';
    else if (delay === 'vpn') note += 'Every loop row waits for the network, so the slower link makes the loops far slower and barely touches the one-call methods.';
    else note += 'The transaction saves the commit wait on every row, but the loop still pays one round trip per row.';
    noteEl.textContent = note;
  }
  function render() { run++; playBtn.textContent = 'Play'; const ts = times(); paint(ts); summary(ts); }
  async function play() {
    const id = ++run, ts = times(), max = Math.max(...ts), STEPS = 40;
    playBtn.textContent = 'Replay';
    summary(ts);
    for (let s = 0; s <= STEPS; s++) {
      if (id !== run) return;
      paint(ts, max * s / STEPS);
      await sleep(75);
    }
    if (id === run) paint(ts);
  }
  delay = seg(fig, 'm', m => { delay = m; render(); }) || delay;
  rows = Number(seg(fig, 'n', n => { rows = Number(n); render(); }) || rows);
  playBtn.addEventListener('click', play);
  render();
})();

/* ---------- learning tools: tip ids, learned, level filter, links, quizzes ---------- */
(() => {
  const store = {
    get(k, d) { try { const v = localStorage.getItem('dfg.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('dfg.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked: features still work for this visit */ } }
  };
  const ARTIFACT_URL = 'https://claude.ai/artifact/18eZoTTXh1uZUREK398YQG';
  const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const titleOf = h => [...h.childNodes].filter(n => !(n.nodeType === 1 && (n.classList.contains('ver') || n.classList.contains('tip-tools')))).map(n => n.textContent).join('').trim();
  const secs = $$('main .sec');
  const tips = $$('main .tip');
  const navLinks = new Map($$('.toc a').map(a => [a.getAttribute('href').slice(1), a]));

  // stable ids (search uses the same scheme and keeps these)
  const ids = new Set();
  tips.forEach(t => {
    const sec = t.closest('.sec'), h = $('h3', t);
    let id = 'tip-' + slug(sec.id + '-' + (h ? titleOf(h) : $('h2', sec).textContent)).slice(0, 50);
    while (ids.has(id)) id += '-x';
    ids.add(id); t.id = id;
  });

  // study bar
  const bar = document.createElement('div');
  bar.className = 'study'; bar.id = 'study';
  bar.innerHTML = `<div class="seg" role="group" aria-label="Show chapters for level"><button type="button" data-lv="all" aria-pressed="true">All levels</button><button type="button" data-lv="int" aria-pressed="false">Intermediate</button><button type="button" data-lv="adv" aria-pressed="false">Advanced</button></div>
    <label class="chk" for="lt-hide"><input type="checkbox" id="lt-hide"> Hide learned tips</label>
    <div class="lt-prog"><span class="stat">Learned <b id="lt-count">0 / 0</b></span><div class="wire-bar"><i id="lt-bar" class="ok"></i></div></div>
    <button type="button" class="btn ghost" id="lt-reset">Reset progress</button>`;
  $('.hero').appendChild(bar);

  let learned = new Set(store.get('learned', []));
  let stars = new Set(store.get('stars', []));
  let notes = store.get('notes', {});
  let level = store.get('level', 'all');
  let hideLearned = store.get('hideLearned', false);

  tips.forEach(t => {
    const tools = document.createElement('span');
    tools.className = 'tip-tools';
    tools.innerHTML = '<button type="button" class="tt-learn" aria-pressed="false" title="Mark this tip as learned">Mark learned</button><button type="button" class="tt-star" aria-pressed="false" title="Save this tip to your Saved tips list">☆ Save</button><button type="button" class="tt-note" aria-pressed="false" title="Write a private note on this tip">✎ Note</button><button type="button" class="tt-link" title="Copy a link to this tip">Link</button>';
    const h = $('h3', t);
    if (h) h.appendChild(tools); else t.prepend(tools);
  });

  function paintTip(t) {
    const on = learned.has(t.id), b = $('.tt-learn', t);
    t.classList.toggle('learned', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.textContent = on ? '✓ Learned' : 'Mark learned';
    const st = stars.has(t.id), sb = $('.tt-star', t);
    t.classList.toggle('starred', st);
    sb.setAttribute('aria-pressed', st ? 'true' : 'false');
    sb.textContent = st ? '★ Saved' : '☆ Save';
    // notes: a box under the title while a note exists or the learner opened it
    const has = !!notes[t.id], nb = $('.tt-note', t);
    let box = $('.tip-note', t);
    const typing = box && document.activeElement === $('textarea', box);
    if (has && !box) box = noteBox(t);
    if (box && !has && !box.dataset.open && !typing) { box.remove(); box = null; }
    if (box && has && !typing) $('textarea', box).value = notes[t.id];
    nb.setAttribute('aria-pressed', box ? 'true' : 'false');
    nb.textContent = has ? '✎ Note •' : '✎ Note';
  }
  function noteBox(t) {
    const box = document.createElement('div');
    box.className = 'tip-note';
    box.innerHTML = '<textarea class="field" rows="3" placeholder="Your note on this tip. Saved in this browser only." aria-label="Your note on this tip"></textarea><small class="tn-msg" aria-live="polite"></small>';
    const h = $('h3', t); if (h) h.insertAdjacentElement('afterend', box); else t.prepend(box);
    const ta = $('textarea', box), msg = $('.tn-msg', box); let tm = 0;
    ta.value = notes[t.id] || '';
    ta.addEventListener('input', () => {
      clearTimeout(tm); msg.textContent = '';
      tm = setTimeout(() => {
        const v = ta.value.trim();
        if (v) notes[t.id] = v; else delete notes[t.id];
        store.set('notes', notes); msg.textContent = v ? 'Saved' : 'Note removed';
        paintTip(t); document.dispatchEvent(new Event('dfg:notes'));
      }, 400);
    });
    return box;
  }
  function progress() {
    const n = tips.filter(t => learned.has(t.id)).length;
    $('#lt-count').textContent = `${n} / ${tips.length}`;
    $('#lt-bar').style.width = (n / tips.length * 100) + '%';
    secs.forEach(s => {
      const a = navLinks.get(s.id); if (!a) return;
      const ts = $$('.tip', s), k = ts.filter(t => learned.has(t.id)).length;
      let sm = $('small.nav-n', a);
      if (!sm) { sm = document.createElement('small'); sm.className = 'nav-n'; a.appendChild(sm); }
      const all = ts.length && k === ts.length;
      sm.textContent = all ? '✓' : k ? `${k}/${ts.length}` : '';
      sm.title = all ? 'Every tip learned' : '';
      a.classList.toggle('nav-done', !!all);
    });
  }
  function applyFilter() {
    secs.forEach(s => {
      const cls = ($('.sec-head .lvl', s) || {}).classList;
      const show = level === 'all' || !cls || cls.contains(level) || cls.contains('tool');
      s.hidden = !show;
      const a = navLinks.get(s.id); if (a) a.parentElement.hidden = !show;
      $$('.tip', s).forEach(t => { t.hidden = hideLearned && learned.has(t.id); });
    });
    $$('.toc h4').forEach(h => { const ul = h.nextElementSibling; h.hidden = !!ul && $$('li', ul).every(li => li.hidden); if (ul) ul.hidden = h.hidden; });
  }
  function refresh() { tips.forEach(paintTip); progress(); applyFilter(); }

  document.addEventListener('click', e => {
    const lb = e.target.closest('.tt-learn');
    if (lb) {
      const t = lb.closest('.tip');
      learned.has(t.id) ? learned.delete(t.id) : learned.add(t.id);
      store.set('learned', [...learned]); paintTip(t); progress();
      return;
    }
    const sb = e.target.closest('.tt-star');
    if (sb) {
      const t = sb.closest('.tip');
      stars.has(t.id) ? stars.delete(t.id) : stars.add(t.id);
      store.set('stars', [...stars]); paintTip(t);
      document.dispatchEvent(new Event('dfg:stars'));
      return;
    }
    const nt = e.target.closest('.tt-note');
    if (nt) {
      const t = nt.closest('.tip'), box = $('.tip-note', t);
      if (box && !notes[t.id]) box.remove();
      else (box || Object.assign(noteBox(t), {})).dataset.open = '1';
      paintTip(t);
      const ta = $('.tip-note textarea', t); if (ta) ta.focus();
      return;
    }
    const kb = e.target.closest('.tt-link');
    if (kb) {
      const t = kb.closest('.tip');
      const url = (inFrame ? ARTIFACT_URL : location.href.split('#')[0]) + '#' + t.id;
      try { history.replaceState(null, '', '#' + t.id); } catch (err) { /* sandboxed: copying still works */ }
      const done = ok => { kb.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(() => { kb.textContent = 'Link'; }, 1600); };
      try { navigator.clipboard.writeText(url).then(() => done(true), () => done(false)); } catch (err) { done(false); }
    }
  });
  level = seg(bar, 'lv', v => { level = v; store.set('level', v); applyFilter(); }) && level;
  $$('.seg button', bar).forEach(b => b.setAttribute('aria-pressed', b.dataset.lv === level ? 'true' : 'false'));
  const hide = $('#lt-hide', bar);
  hide.checked = hideLearned;
  hide.addEventListener('change', () => { hideLearned = hide.checked; store.set('hideLearned', hideLearned); applyFilter(); });
  const reset = $('#lt-reset', bar); let armed = 0;
  reset.addEventListener('click', () => {
    if (!armed) { reset.textContent = 'Click again to reset'; armed = setTimeout(() => { armed = 0; reset.textContent = 'Reset progress'; }, 3000); return; }
    clearTimeout(armed); armed = 0; reset.textContent = 'Reset progress';
    learned = new Set(); store.set('learned', []); store.set('quiz', {}); store.set('due', {}); store.set('drills', {}); store.set('bugs', {}); store.set('blanks', {}); store.set('miss', {}); store.set('exam', {}); store.set('fast', {}); store.set('labs', {}); store.set('labdraft', {}); answers = {};
    $$('.quiz').forEach(q => q.dispatchEvent(new Event('repaint'))); refresh();
    document.dispatchEvent(new Event('dfg:due'));
  });

  // quizzes
  const QZ = window.QUIZ || {};
  let answers = store.get('quiz', {});
  secs.forEach(s => {
    const qs = QZ[s.id]; if (!qs || !qs.length) return;
    const box = document.createElement('div');
    box.className = 'quiz'; box.id = 'quiz-' + s.id;
    box.innerHTML = `<div class="qz-head"><h3 class="qz-title">Check yourself</h3><span class="stat">Score <b class="qz-score">0 / ${qs.length}</b></span><button type="button" class="btn ghost qz-reset">Try again</button></div>` +
      qs.map((q, i) => `<fieldset class="qz-q" data-i="${i}"><legend>${i + 1}. ${esc(q.q)}</legend><div class="qz-opts">${q.options.map((o, j) => `<button type="button" class="qz-opt" data-j="${j}">${esc(o)}</button>`).join('')}</div><p class="qz-why" hidden></p></fieldset>`).join('');
    s.appendChild(box);
    const key = i => s.id + ':' + i;
    function paint() {
      let score = 0;
      $$('.qz-q', box).forEach(f => {
        const i = +f.dataset.i, q = qs[i], a = answers[key(i)], why = $('.qz-why', f);
        $$('.qz-opt', f).forEach((b, j) => {
          b.className = 'qz-opt'; b.disabled = a !== undefined;
          if (a !== undefined && j === q.answer) b.classList.add('right');
          else if (a === j) b.classList.add('wrong');
        });
        if (a === undefined) { why.hidden = true; return; }
        if (a === q.answer) score++;
        why.hidden = false;
        why.className = 'qz-why ' + (a === q.answer ? 'ok' : 'no');
        why.innerHTML = `<b>${a === q.answer ? 'Right' : 'Not quite'}</b>${esc(q.why)}`;
      });
      $('.qz-score', box).textContent = `${score} / ${qs.length}`;
    }
    box.addEventListener('click', e => {
      const b = e.target.closest('.qz-opt');
      if (b && !b.disabled) {
        const i = +b.closest('.qz-q').dataset.i;
        answers[key(i)] = +b.dataset.j; store.set('quiz', answers); paint();
        document.dispatchEvent(new CustomEvent('dfg:answer', { detail: { key: key(i), ok: +b.dataset.j === qs[i].answer } }));
      }
      if (e.target.closest('.qz-reset')) { qs.forEach((_, i) => delete answers[key(i)]); store.set('quiz', answers); paint(); }
    });
    box.addEventListener('repaint', paint);
    paint();
  });

  // backup restore (study tools) wrote new progress: reload it
  document.addEventListener('dfg:restore', () => {
    learned = new Set(store.get('learned', [])); answers = store.get('quiz', {}); stars = new Set(store.get('stars', [])); notes = store.get('notes', {});
    $$('.quiz').forEach(q => q.dispatchEvent(new Event('repaint'))); refresh();
  });

  // deep links: #tip-... opens and highlights that tip
  function jump() {
    const id = decodeURIComponent(location.hash.slice(1));
    const t = id && document.getElementById(id);
    if (!t || !t.classList.contains('tip')) return;
    t.hidden = false; t.closest('.sec').hidden = false;
    t.scrollIntoView({ block: 'start' });
    t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash');
  }
  addEventListener('hashchange', jump);
  addEventListener('load', jump);

  refresh();
})();

/* ---------- glossary tooltips ---------- */
(() => {
  const TERMS = [
    ['Large Object Heap', /\bLarge Object Heap\b/, 'A separate memory area for objects of 85,000 bytes or more. It is cleaned up less often, and cleaning it costs more.'],
    ['garbage collector', /\bgarbage collect(?:or|ion)\b/i, 'The part of .NET that finds objects nothing uses any more and frees their memory. It costs CPU time and can pause the app briefly.'],
    ['GC', /\bGC\b/, 'Garbage collector: finds objects nothing uses any more and frees their memory. Running it costs CPU time and can pause the app briefly.'],
    ['JIT', /\bJIT\b/, 'Just-in-time compiler. Turns compiled .NET code (IL) into machine code the first time each method runs.'],
    ['AOT', /\bAOT\b/, 'Ahead-of-time compilation: machine code is produced at build time, so there is no JIT work when the app starts.'],
    ['trimming', /\btrimming\b/i, 'Removing code the app never uses when publishing, so the output is smaller.'],
    ['DI', /\bDI\b/, 'Dependency injection: a class lists what it needs in its constructor, and the framework creates those objects and passes them in.'],
    ['DbContext', /\bDbContext\b/, 'The EF Core working session: it opens a database connection when needed and keeps track of the entities you loaded.'],
    ['DTO', /\bDTOs?\b/, 'Data transfer object: a simple class that only carries data between layers or over the network.'],
    ['round trip', /\bround trips?\b/i, 'One request sent to the database or an API, plus its reply. Each one costs network time.'],
    ['thread pool', /\bthread[- ]pool\b/i, 'A shared set of worker threads that .NET reuses for requests and background work. If all of them are busy or blocked, new work waits.'],
    ['synchronization context', /\bsynchronization context\b/i, 'The rule for where code after an await resumes. In UI apps it is the UI thread; in classic ASP.NET it is the original request’s context.'],
    ['deadlock', /\bdeadlock\b/i, 'Two things each waiting for the other to finish first, so neither ever does.'],
    ['idempotency', /\bidempoten(?:t|cy)\b/i, 'Safe to repeat: doing it twice has the same effect as doing it once.'],
    ['TIME_WAIT', /\bTIME_WAIT\b/, 'The state a closed network connection stays in for a while. It keeps holding its port during that time.'],
    ['TLS', /\bTLS\b/, 'The encryption set up at the start of every HTTPS connection. It adds one or two network round trips before any data is sent.'],
    ['change tracker', /\bchange tracker\b/i, 'The part of EF Core that remembers the original values of loaded entities, so SaveChanges knows what to update.'],
    ['hot path', /\bhot paths?\b/i, 'Code that runs very often, such as once per row or once per request, where small costs add up.'],
    ['back-pressure', /\bback-pressure\b/i, 'A slow consumer making the producer slow down, instead of work piling up in memory.'],
    ['devirtualise', /\bdevirtualis(?:e|ing)\b/i, 'The JIT swapping a virtual call, which is looked up at runtime, for a direct call that is faster and can be inlined.'],
    ['vector instructions', /\bvector(?:ised)? instructions\b|\bvectorised\b/i, 'CPU instructions that work on several values in a single step (also called SIMD).'],
    ['backoff', /\bbackoff\b/i, 'Waiting longer before each retry, for example 1 s, then 2 s, then 4 s.'],
    ['jitter', /\bjitter\b/i, 'A small random amount added to each wait, so many clients do not all retry at the same moment.'],
    ['circuit breaker', /\bcircuit breaker\b/i, 'Stops calling a failing service for a short time, then tests it with a single request before letting traffic through again.'],
    ['materialise', /\bmateriali[sz]e\b/i, 'Run a lazy query and keep its results, for example with ToList().'],
    ['ref struct', /\bref structs?\b/i, 'A struct that can only live on the stack, like Span<T>. It cannot be boxed or stored in a field of a class.'],
    ['allocation', /\ballocat(?:ion|ions|e|es)\b/i, 'Creating a new object on the heap. Each one eventually costs garbage-collection time.'],
    ['culture', /\bculture\b/i, 'Language and region settings, such as en-AU, that decide how numbers and dates are written and read.'],
    ['IANA', /\bIANA\b/, 'The standard list of time-zone names, such as Australia/Sydney, used by Linux, macOS and most other systems (Windows has its own names).'],
    ['index seek', /\bindex seek\b/i, 'Using an index to jump straight to the matching rows, instead of reading the whole table (a scan).'],
    ['plan cache', /\bplan cache\b/i, 'Where SQL Server keeps compiled query plans so it can reuse them. Near-identical queries can fill it with duplicates.'],
    ['SQL injection', /\bSQL injection\b/i, 'An attack where text typed by a user ends up running as part of a SQL statement.'],
    ['deferred execution', /\bdeferred execution\b/i, 'The query runs only when something loops over it or calls ToList(), Count() or First(), not on the line where it is written.'],
    ['expression tree', /\bexpression trees?\b/i, 'Code stored as data that EF Core can read and translate into SQL, instead of running it as C#.'],
    ['stable sort', /\bsort is stable\b|\bstable sort\b/i, 'A sort that keeps items with equal keys in their original order.'],
    ['compatibility level', /\bcompatibility level\b/i, 'A database setting that tells SQL Server which version\u2019s behaviour and features to use.'],
    ['stack trace', /\bstack traces?\b/i, 'The list of method calls that were running when an exception was thrown, from the failing line up to the first caller. It tells you where the error happened.'],
    ['exception filter', /\bexception filters?\b/i, 'A when (…) condition on a catch block. If it is false, the catch is skipped and the exception carries on up untouched.'],
    ['ProblemDetails', /\bProblemDetails\b/, 'A standard JSON shape for API errors (RFC 9457), with fields such as status, title and detail.'],
    ['promotion', /\bpromot(?:ed|ion|es)\b/i, 'Moving an object that survived a garbage collection into the next, older generation, which is collected less often.'],
    ['finalizer', /\bfinali[sz]ers?\b/i, 'A method the GC runs before freeing an object, as a last chance to release native resources. It runs at an unknown time on a separate thread.'],
    ['unmanaged resource', /\bunmanaged resources?\b/i, 'Something outside .NET memory, such as a database connection, file handle or socket. The GC does not know when to release it, so you dispose it yourself.'],
    ['mock', /\bmock(?:s|ed|ing)?\b/i, 'A stand-in object used in a test in place of a real dependency, so the test controls its answers.'],
    ['integration test', /\bintegration tests?\b/i, 'A test that runs several real parts together, such as the API pipeline and a database, instead of one class on its own.'],
    ['flaky', /\bflaky\b/i, 'A test that sometimes passes and sometimes fails with no code change, often because it depends on the time, the network or test order.'],
    ['short-circuit', /\bshort-circuit(?:s|ing|ed)?\b/i, 'When a middleware writes the response itself and does not call the next one, so the rest of the pipeline never runs.'],
    ['CORS', /\bCORS\b/, 'Cross-origin resource sharing: response headers that tell a browser a page from another site may read this API’s response.'],
    ['problem details', /\bproblem details\b/i, 'A standard JSON shape for API errors, with fields such as status, title and detail.'],
    ['endpoint filter', /\bendpoint filters?\b/i, 'Code that wraps one minimal API endpoint or group. It runs after model binding and can check or reject the handler’s arguments.'],
    ['cache stampede', /\bcache stampede\b|\bstampedes?\b/i, 'Many requests missing the same cache entry at once, and all running the same expensive query to refill it.'],
    ['Redis', /\bRedis\b/, 'A fast in-memory data store that runs as its own server. Often used as a cache that several web servers share.'],
    ['L1 and L2', /\bL[12]\b/, 'Cache levels. L1 is the fast copy in each server’s own memory; L2 is a shared cache, such as Redis, that every server reads.'],
    ['reference data', /\breference data\b/i, 'Lookup lists that rarely change, such as states, loan products or document types.'],
    ['user secrets', /\buser secrets\b/i, 'A JSON file in your user profile, outside the project folder, that ASP.NET Core reads in Development. Kept out of source control, but not encrypted.'],
    ['Key Vault', /\bKey Vault\b/, 'An Azure service that stores secrets, keys and certificates, controls who may read them and can log each read.'],
    ['managed identity', /\bmanaged identit(?:y|ies)\b/i, 'An identity Azure gives your app, so it can sign in to Key Vault or Azure SQL without a password stored anywhere.'],
    ['App Service', /\bApp Service\b/, 'Azure’s hosting service for web apps and APIs. Its application settings reach the app as environment variables.'],
    ['OpenTelemetry', /\bOpenTelemetry\b/, 'An open standard and set of libraries for collecting logs, metrics and traces and sending them to any monitoring tool.'],
    ['distributed tracing', /\bdistributed tracing\b/i, 'Recording one request as it passes through services, databases and APIs, as a tree of timed steps called spans that share one trace id.'],
    ['cardinality', /\bcardinality\b/i, 'How many different values, or combinations of tag values, a metric has. Each one is stored separately, so high cardinality costs memory and money.'],
    ['p95', /\bp95\b/i, 'The 95th percentile: 95% of values are at or below it. For response times, 1 in 20 requests take longer than this.'],
    ['tail sampling', /\btail sampling\b/i, 'Deciding whether to keep a trace after it has finished, so the decision can depend on the outcome, such as keeping every error.'],
    ['strangler fig', /\bstrangler fig\b/i, 'Replacing an old system bit by bit: new parts take over one route at a time until the old system can be switched off.'],
    ['reverse proxy', /\breverse prox(?:y|ies)\b/i, 'A server that receives every request and forwards each one to the app that should handle it. Users only ever see the proxy’s address.'],
    ['SDK-style', /\bSDK-style\b/i, 'The short modern project file format that starts with <Project Sdk="Microsoft.NET.Sdk">. Modern .NET needs it; old .NET Framework projects use a much longer format.'],
    ['multi-target', /\bmulti-target(?:ing|ed|s)?\b/i, 'Building one project for several frameworks at once, such as net48 and net10.0, so both old and new apps can reference it.'],
    ['naming policy', /\bnaming polic(?:y|ies)\b/i, 'A rule that converts C# property names into JSON names, such as LoanId to loanId (camelCase) or loan_id (snake_case).'],
    ['ISO 8601', /\bISO 8601\b/, 'The international date format that puts the largest unit first, such as 2026-12-15 or 2026-12-15T09:30:00+10:00. It reads the same in every country.'],
    ['metadata cache', /\bmetadata cache\b/i, 'What the serializer remembers about each type, such as its properties and which converter to use, so it doesn’t have to work it out again.'],
    ['XML namespace', /\bXML namespaces?\b/i, 'A URI attached to XML element names, such as xmlns="urn:example:valuation". Two elements with the same name but different namespaces count as different elements.'],
    ['backtracking', /\bbacktrack(?:ing|s)?\b/i, 'When a regex match fails partway, the engine goes back and tries a different way of matching the earlier part of the pattern.'],
    ['quantifier', /\bquantifiers?\b/i, 'The part of a regex that says how many times something repeats, such as +, * or {4}.'],
    ['lookaround', /\blookarounds?\b/i, 'A regex check that looks ahead or behind the current position without consuming text, such as (?=\\d).'],
    ['backreference', /\bbackreferences?\b/i, 'A regex part that must match the same text an earlier group matched, such as \\1.'],
    ['anchor', /\banchor(?:s|ed)?\b/i, 'A regex symbol that matches a position, not a character, such as ^ for the start or \\z for the very end of the input.'],
    ['race condition', /\brace conditions?\b/i, 'A bug where the result depends on the exact timing of two threads, so it only happens now and then, usually under load.'],
    ['lost update', /\blost updates?\b/i, 'When two threads or two users change the same value at the same time and one change silently overwrites the other.'],
    ['atomic', /\batomic\b/i, 'Done as one indivisible step. No other thread can see it half done or slip in between its parts.'],
    ['invariant', /\binvariants?\b/i, 'A rule about your data that must always be true, such as two balances always adding up to a limit.'],
    ['thread-safe', /\bthread[- ]safe\b/i, 'Safe to use from several threads at the same time without extra locking.'],
    ['isolation level', /\bisolation levels?\b/i, 'A transaction setting that decides what a query may see while other transactions are changing the same rows, and whether it waits for them.'],
    ['dirty read', /\bdirty reads?\b/i, 'Reading a change another transaction has made but not committed. If that transaction rolls back, you have read a value that never officially existed.'],
    ['distributed transaction', /\bdistributed transactions?\b/i, 'One transaction that spans several connections, databases or servers. A coordinator such as MSDTC makes them all commit or all roll back together.'],
    ['optimistic concurrency', /\boptimistic concurrency\b/i, 'Letting people edit without locking the row, then checking at save time that nobody else changed it in between.'],
    ['claim', /\bclaims?\b/i, 'One fact about a signed-in user, such as their name, role or broker id, carried in their cookie or token.'],
    ['XSS', /\bXSS\b/, 'Cross-site scripting: an attacker gets their own script into your page, where it runs as the signed-in user.'],
    ['CSRF', /\bCSRF\b/, 'Cross-site request forgery: another site makes the user’s browser send a request to your app, and the browser adds your cookie to it.'],
    ['JWT', /\bJWTs?\b/, 'JSON Web Token: a signed piece of text listing facts about the caller. Anyone can read it, but only the issuer can create a valid one.'],
    ['salt', /\bsalt(?:s|ed)?\b/i, 'Random bytes stored with each password hash, so the same password gives a different hash for every user.'],
    ['keyset paging', /\bkeyset\b/i, 'Paging that asks for the rows after the last one the client saw, instead of counting rows from the top.'],
    ['continuation token', /\bcontinuation tokens?\b/i, 'A value the API returns with each page that the client sends back to get the next page. The client treats it as opaque.'],
    ['breaking change', /\bbreaking changes?\b/i, 'A change to an API that makes existing clients fail or misread the response, such as renaming or removing a field.'],
    ['over-posting', /\bover-posting\b/i, 'When a request body sets properties the client was never meant to change, because the API bound it straight to an entity.'],
    ['page lifecycle', /\bpage lifecycle\b/i, 'The fixed series of stages, such as Init, Load, PreRender and Render, that a Web Forms page runs on every request.'],
    ['postback', /\bpost ?backs?\b/i, 'A Web Forms request where the page submits its own form back to itself, for example when a button is clicked.'],
    ['ViewState', /\bViewState\b/, 'A hidden form field where Web Forms stores control values between requests. It travels to the browser and back on every postback.'],
    ['control state', /\bcontrol state\b/i, 'A small part of ViewState that a control needs to work, such as a grid’s page number. It stays on even when ViewState is switched off.'],
    ['COM', /\bCOM\b/, 'Component Object Model: an older Windows standard for calling components across languages, used by VB6 DLLs and classic ASP.'],
    ['Runtime Callable Wrapper', /\bRuntime Callable Wrapper\b|\bRCWs?\b/, 'The .NET object that stands in for a COM object. It holds a reference to the COM object until it is released or collected.'],
    ['late binding', /\blate binding\b|\blate-bound\b/i, 'Calling a member by name while the program runs, without the compiler checking that it exists. Mistakes only show up when that line runs.'],
    ['STA', /\bSTA\b/, 'Single-threaded apartment: a COM model where an object lives on the thread that created it, and calls from other threads are passed to that thread. VB6 components use it.'],
    ['ProgId', /\bProgId\b/i, 'The readable name a COM class is registered under, such as Lending.RiskGrader, used by CreateObject and Server.CreateObject.'],
    ['boxing', /\b(?:un)?box(?:ing|ed)\b/i, 'Wrapping a value type, such as an int or decimal, in a new heap object so it can be stored as object. Unboxing is the cast that copies the value back out.'],
    ['reflection', /\breflection\b/i, 'Reading type information while the app runs, such as finding a property by its name and reading its value, instead of naming the member in code.'],
    ['covariance', /\bcovarian(?:ce|t)\b/i, 'Using a generic type with a more specific type argument where a less specific one is expected, such as IEnumerable<HomeLoan> as IEnumerable<Loan>. Marked with out.'],
    ['contravariance', /\bcontravarian(?:ce|t)\b/i, 'The opposite of covariance: a generic type that only takes T in, such as Action<Loan>, can be used where Action<HomeLoan> is expected. Marked with in.'],
    ['immutable', /\bimmutable\b/i, 'Cannot be changed after it is created. Methods that seem to change it return a new object instead.'],
    ['code point', /\bcode points?\b/i, 'One numbered character in the Unicode standard, such as U+00E9 for é. Some letters you see on screen are made of two or more code points.'],
    ['BOM', /\bBOM\b|\bbyte order mark\b/i, 'Byte order mark: a few invisible bytes at the start of a text file that say which encoding it uses. For UTF-8 they are EF BB BF.'],
    ['mojibake', /\bmojibake\b/i, 'Garbled text, such as JosÃ© for José, caused by reading bytes with a different encoding from the one they were written in.'],
    ['buffer', /\bbuffers?\b/i, 'A block of memory that holds data on its way in or out, so it can be read or written in chunks instead of a byte at a time.'],
    ['flush', /\bflush(?:es|ed|ing)?\b/i, 'Write out whatever is waiting in a buffer, so it actually reaches the file or the network.'],
    ['path traversal', /\bpath traversal\b/i, 'An attack that puts ..\\ or a full path in a file name to reach files outside the folder the app meant to use.'],
    ['hosted service', /\bhosted services?\b/i, 'A class the .NET host starts when the app starts and stops when the app stops, used for work that runs in the background. BackgroundService is the usual base class.'],
    ['app pool recycle', /\bapp pool recycles?\b/i, 'IIS restarting the worker process that runs a web app, on a schedule or after a change. Anything held only in that process’s memory is lost.'],
    ['lease', /\bleases?\b/i, 'A claim on a job that expires at a set time. If the worker holding it dies, the claim runs out and another worker can take the job.'],
    ['distributed lock', /\bdistributed locks?\b/i, 'A lock held somewhere every server can see, such as the database, so only one server at a time runs a piece of work.'],
    ['message broker', /\bmessage brokers?\b/i, 'A separate server, such as Azure Service Bus or RabbitMQ, that stores messages from senders until consumers take and process them.'],
    ['at least once', /\bat[- ]least[- ]once\b/i, 'A delivery promise: every message arrives, but some may arrive more than once, so the consumer has to cope with duplicates.'],
    ['peek-lock', /\bpeek-lock\b/i, 'A way of receiving where the message is hidden from other consumers while you work on it, and removed only when you complete it. If you don’t, it comes back.'],
    ['poison message', /\bpoison messages?\b/i, 'A message that fails every time it is processed, for example because its content is malformed. Retrying it never helps.'],
    ['dead-letter queue', /\bdead-letter queues?\b/i, 'A side queue where the broker parks messages that could not be processed or delivered, so people can inspect, fix and resubmit them.'],
    ['value object', /\bvalue objects?\b/i, 'A small type defined only by its value, such as an amount or an email address, that checks the value when it is created.'],
    ['cross-field rule', /\bcross-field\b/i, 'A validation rule that compares two or more fields, such as a settlement date that must be after the approval date.'],
    ['fail fast', /\bfail(?:s|ing)? fast\b/i, 'Giving up straight away with a clear error, instead of carrying on or waiting. In validation it means stopping at the first failed rule.'],
    ['Roslyn', /\bRoslyn\b/, 'The C# and VB.NET compiler platform. Analyzers plug into it and read your code while it compiles.'],
    ['code fix', /\bcode fix(?:es)?\b/i, 'An automatic edit an analyzer offers for its own warning, shown under the light bulb in Visual Studio.'],
    ['documentation ID', /\bdocumentation IDs?\b/i, 'A text name for one type or member, with a prefix for its kind: T: for a type, M: for a method, P: for a property.'],
    ['feature flag', /\bfeature flags?\b/i, 'A setting that switches a piece of code on or off while the app runs, so a feature can ship hidden and be turned on later without a deploy.'],
    ['release toggle', /\brelease toggles?\b/i, 'A short-lived flag that hides unfinished work until it is ready. It is deleted once the feature is on for everyone.'],
    ['kill switch', /\bkill switch(?:es)?\b/i, 'A flag operations can flip to turn a risky feature off straight away, without waiting for a deploy.'],
    ['targeting', /(?<!-)\btargeting\b/i, 'Turning a feature on for chosen users, groups or a percentage of users, worked out from who the user is so each person gets the same answer every time.'],
    ['OpenAPI', /\bOpenAPI\b/, 'A standard format, written in JSON or YAML, that describes an HTTP API: its paths, inputs, responses and errors. Tools read it to build documentation, clients and checks.'],
    ['contract-first', /\bcontract-first\b/i, 'Writing and agreeing the API description before any code, then building the server and the clients to match it.'],
    ['code-first', /\bcode-first\b/i, 'Writing the API code first and letting the framework generate the API description from it.'],
    ['consumer-driven contract test', /\bconsumer-driven contract tests?\b/i, 'A test where each client records the requests it sends and the parts of the response it reads, and the API\u2019s build checks that it still meets them.'],
    ['Sunset header', /\bSunset header\b/i, 'An HTTP response header that gives the date after which an endpoint may stop working, so clients know how long they have to move.'],
    ['service descriptor', /\bservice descriptors?\b/i, 'One entry in the DI container’s list of registrations: the service type, the class or factory that provides it, and its lifetime.'],
    ['retry storm', /\bretry storms?\b/i, 'Many clients retrying failed calls at the same moment. The extra traffic can keep a struggling service down for longer.'],
    ['token bucket', /\btoken bucket\b/i, 'A rate limit where each request spends a token and tokens refill at a steady rate. A full bucket allows a short burst.'],
    ['NAT', /\bNAT\b/, 'Network address translation: many computers on one network share a single public IP address, so a server sees them all as one caller.'],
    ['API gateway', /\bAPI gateways?\b/i, 'A service that sits in front of your APIs and handles shared jobs, such as sign-in checks and rate limits, for every server behind it.'],
    ['strongly typed id', /\bstrongly typed ids?\b/i, 'A small type, such as LoanId, that wraps a plain number so the compiler can tell one kind of id from another.'],
    ['primitive obsession', /\bprimitive obsession\b/i, 'Using plain int, decimal or string for business ideas such as a rate or an id, so the unit and the rules are left for every caller to remember.'],
    ['Result pattern', /\bResult pattern\b/i, 'Returning a value that holds either a success or an error, so expected failures appear in the method\u2019s return type and no exception is thrown.'],
    ['anaemic domain model', /\banaemic domain models?\b/i, 'Entity classes that hold only data, with getters and setters, while every business rule lives in separate service classes.'],
    ['machineKey', /\bmachine ?key\b/i, 'The web.config setting that holds the keys a .NET Framework web app uses to sign and encrypt ViewState and forms sign-in cookies. Every server in a farm needs the same one.'],
    ['key ring', /\bkey ring\b/i, 'The set of keys ASP.NET Core Data Protection uses to encrypt sign-in cookies and antiforgery tokens. It has to be stored somewhere lasting and shared by every server.'],
    ['System.Web adapters', /\bSystem\.Web adapters\b/i, 'Microsoft packages that let ASP.NET Core code use System.Web-style APIs and ask a running .NET Framework app for its signed-in user and session during a migration.'],
    ['session fixation', /\bsession fixation\b/i, 'An attack where someone plants a session id in a victim\u2019s browser before sign-in, then uses the same id once the victim has signed in.'],
    ['characterisation test', /\bcharacteri[sz]ation tests?\b/i, 'A test that records what existing code does today, odd results included, so you can see if a change alters it. It passes as long as nothing changed, even where today\u2019s result is wrong.'],
    ['seam', /\bseams?\b/i, 'A place where you can change what code does without editing the code there, such as a parameter or an interface that a test can fill in.'],
    ['parallel change', /\bparallel change\b/i, 'Changing something many callers use in three steps: add the new version beside the old one, move callers over, then remove the old one. Also called expand and contract.'],
    ['shadow mode', /\bshadow mode\b/i, 'Running new code beside the old code on real requests, keeping the old result and logging any difference, so the new code is checked before anyone relies on it.'],
    ['audit trail', /\baudit trails?\b/i, 'A record of every change to important data: who made it, when, and what the value was before and after.'],
    ['temporal table', /\btemporal tables?\b/i, 'A SQL Server table that automatically copies the old version of a row into a history table each time the row is updated or deleted.'],
    ['interceptor', /\binterceptors?\b/i, 'An EF Core hook that runs your code at a set point, such as just before SaveChanges sends its SQL, and can read or change what happens.'],
    ['append-only', /\bappend-only\b/i, 'A table that only ever gains new rows. Existing rows are never updated or deleted, so its history can be trusted.'],
    ['keyed service', /\bkeyed services?\b/i, 'A service registered under a key, such as a name, as well as its type. Code asks for the type and the key together, so several implementations of one interface can sit side by side.'],
    ['decorator', /\bdecorators?\b/i, 'A class that implements the same interface as another class, wraps it, and adds one job such as logging or caching before passing each call on.'],
    ['captive dependency', /\bcaptive dependenc(?:y|ies)\b/i, 'A short-lived service, such as a per-request one, held by a longer-lived one, such as a singleton. It then lives as long as its holder and gets shared by every request.'],
    ['open generic', /\bopen generics?\b/i, 'A generic type with its type parameter left empty, such as typeof(Repository<>). Registering one lets the container build Repository<Loan>, Repository<Applicant> and so on when they are asked for.'],
    ['transitive package', /\btransitive (?:packages?|dependenc(?:y|ies))\b/i, 'A package your project gets because another package needs it. You never added it yourself, so it is easy to forget it is there.'],
    ['advisory', /\badvisor(?:y|ies)\b/i, 'A published notice that certain versions of a package have a known security flaw, with its severity and the version that fixes it.'],
    ['lock file', /\block files?\b/i, 'A file written by restore that records the exact version of every package, so the next restore uses the same ones.'],
    ['dependency confusion', /\bdependency confusion\b/i, 'An attack where someone publishes a public package with the same name as a company\u2019s internal one, hoping builds download theirs.'],
    ['CSV injection', /\bCSV injection\b/i, 'An attack where text saved by a user starts with a formula sign, so a spreadsheet runs it as a formula when someone opens the export.'],
    ['RFC 4180', /\bRFC 4180\b/, 'The short document that describes CSV: commas between fields, CRLF between rows, and fields holding commas, quotes or line breaks wrapped in double quotes.'],
    ['Content-Disposition', /\bContent-Disposition\b/, 'An HTTP response header that tells the browser whether to show the response or download it as a file (attachment), and what name to save it under.'],
    ['natural key', /\bnatural keys?\b/i, 'The real-world values that make two records the same thing, such as a broker and the broker\u2019s own reference. A unique constraint on them stops the same thing being saved twice.'],
    ['Post/Redirect/Get', /\bPost\/Redirect\/Get\b/i, 'After a form post saves something, the server redirects and the browser loads the result with a GET. Refreshing the page then repeats the GET, not the save.'],
    ['key-range lock', /\bkey-range locks?\b/i, 'A SQL Server lock on a gap between index keys, taken under SERIALIZABLE or HOLDLOCK. It stops other sessions inserting a row into that gap until the transaction ends.'],
    ['DNS', /\bDNS\b/, 'The Domain Name System. It turns a host name such as api.example.com into the IP address that a connection is opened to.'],
    ['SOAP', /\bSOAP\b/, 'An older style of web service where each request and response is an XML envelope sent in an HTTP POST, usually described by a WSDL file.'],
    ['PII', /\bPII\b/, 'Personally identifiable information: anything that identifies a person, such as a name, date of birth, tax file number or account number.'],
    ['typed client', /\btyped clients?\b/i, 'A class that receives a preconfigured HttpClient from IHttpClientFactory and wraps every call to one API behind methods such as GetOrderAsync.'],
    ['XXE', /\bXXE\b/, 'XML external entity attack: a DOCTYPE in incoming XML points an entity at a file or URL, and a parser that resolves it pastes what it fetched into the document.'],
    ['DTD', /\bDTDs?\b/, 'Document Type Definition: an old way to declare an XML document\u2019s structure and entities, in a DOCTYPE block at the top. Modern payloads rarely need one.'],
    ['extension object', /\bextension objects?\b/i, 'A .NET object passed to an XSLT transform under a namespace URI. The stylesheet calls its public methods as if they were XPath functions.'],
    ['golden file', /\bgolden[- ]files?\b/i, 'A saved copy of output someone checked by hand once. Tests compare each new run with it, so any change shows up as a failure.'],
    ['Service Control Manager', /\bService Control Manager\b/, 'The part of Windows that starts, stops and watches services. It sends the start and stop requests and keeps each service\u2019s settings, such as its account and recovery actions.'],
    ['virtual account', /\bvirtual accounts?\b/i, 'A local service account named NT SERVICE\\ plus the service name, managed by Windows with no password. On the network it acts as the computer\u2019s own account.'],
    ['content root', /\bcontent root\b/i, 'The folder the .NET host treats as the app\u2019s home. It loads appsettings.json and other content files from there.'],
    ['self-contained', /\bself-contained\b/i, 'A publish mode that copies the .NET runtime into the app\u2019s folder, so the server needs no .NET install. Runtime fixes arrive only when you publish again.'],
    ['table-valued parameter', /\btable-valued parameters?\b/i, 'A stored procedure parameter that holds a whole table of rows, declared with a user-defined table type. One call can send hundreds or thousands of rows.'],
    ['transaction log', /\btransaction log\b/i, 'The file where SQL Server records every change before it counts as saved. A commit waits until its part of the log is written to disk.'],
    ['staging table', /\bstaging tables?\b/i, 'A plain table that imported rows land in first, so they can be checked and cleaned before anything is copied into the real tables.'],
    ['set-based', /\bset-based\b/i, 'Working on many rows with one SQL statement, such as an UPDATE joined to a list, instead of looping over the rows one at a time.'],
    ['connection pool', /\bconnection pool\b|\bthe pool\b/i, 'A set of open database connections that .NET reuses, because opening a new one every time is slow.']
  ].sort((a, b) => b[0].length - a[0].length);
  const MAP = Object.fromEntries(TERMS.map(t => [t[0], t]));
  window.DFG_TERMS = TERMS;   // the glossary page in study tools lists these
  const SKIP = 'code,pre,a,button,h1,h2,h3,h4,h5,h6,.gl,.chip,.pill,.ver,kbd,label,output,svg,b';
  $$('main .sec').forEach(sec => {
    const used = new Set(), nodes = [];
    $$('.sec-head p, .tip > p, .tip li, .cap, .tbl td', sec).forEach(el => {
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      let n; while ((n = w.nextNode())) nodes.push(n);
    });
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      for (const [k, re] of TERMS) {
        if (used.has(k)) continue;
        const m = re.exec(n.nodeValue);
        if (!m) continue;
        used.add(k);
        const hit = n.splitText(m.index), rest = hit.splitText(m[0].length);
        const span = document.createElement('span');
        span.className = 'gl'; span.tabIndex = 0; span.dataset.k = k; span.textContent = hit.nodeValue;
        hit.replaceWith(span);
        nodes.splice(i + 1, 0, rest); i--;
        break;
      }
    }
  });
  const tip = document.createElement('div');
  tip.id = 'gl-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true;
  document.body.appendChild(tip);
  let cur = null;
  function show(el) {
    const g = MAP[el.dataset.k]; if (!g) return;
    if (cur && cur !== el) cur.removeAttribute('aria-describedby');
    cur = el; el.setAttribute('aria-describedby', 'gl-tip');
    tip.innerHTML = `<b>${esc(g[0])}</b>${esc(g[2])}`; tip.hidden = false;
    const r = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
    const x = Math.max(8, Math.min(r.left + r.width / 2 - t.width / 2, innerWidth - t.width - 8));
    let y = r.top - t.height - 8; if (y < 8) y = r.bottom + 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hide() { if (cur) cur.removeAttribute('aria-describedby'); cur = null; tip.hidden = true; }
  document.addEventListener('mouseover', e => { const el = e.target.closest('.gl'); if (el) show(el); });
  document.addEventListener('mouseout', e => { if (e.target.closest('.gl') && document.activeElement !== e.target.closest('.gl')) hide(); });
  document.addEventListener('focusin', e => { const el = e.target.closest('.gl'); if (el) show(el); });
  document.addEventListener('focusout', e => { if (e.target.closest('.gl')) hide(); });
  document.addEventListener('click', e => { const el = e.target.closest('.gl'); if (el) show(el); else hide(); });
  addEventListener('scroll', hide, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
})();

/* ---------- search ---------- */
(() => {
  const ids = new Set();
  const titleOf = h => [...h.childNodes].filter(n => !(n.classList && (n.classList.contains('ver') || n.classList.contains('tip-tools')))).map(n => n.textContent).join('').trim();
  const tips = $$('main .tip').map(t => {
    const sec = t.closest('.sec'), h = $('h3', t), section = $('h2', sec).textContent.trim();
    const title = h ? titleOf(h) : section;
    if (!t.id) {
      let id = 'tip-' + (sec.id + '-' + title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
      while (ids.has(id)) id += '-x';
      ids.add(id); t.id = id;
    }
    const tools = $('.tip-tools', t);
    const raw = t.textContent.replace(tools ? tools.textContent : '', '').replace(/\s+/g, ' ').trim();
    return { el: t, title, section, raw, lower: raw.toLowerCase() };
  });
  const openBtn = $('#search-open');
  const ov = document.createElement('div');
  ov.className = 'overlay'; ov.hidden = true;
  ov.innerHTML = `<div class="search-box" role="dialog" aria-modal="true" aria-label="Search tips">
    <input id="search-q" type="search" placeholder="Search tips, e.g. rounding, deadlock, AddWithValue" autocomplete="off" spellcheck="false" aria-controls="search-results">
    <ul class="results" id="search-results" role="listbox" aria-label="Matching tips"></ul>
    <div class="search-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div></div>`;
  document.body.appendChild(ov);
  const q = $('#search-q', ov), list = $('#search-results', ov);
  let hits = [], sel = 0, lastFocus = null;
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function mark(s, words) {
    if (!words.length) return esc(s);
    const re = new RegExp(words.map(reEsc).join('|'), 'gi');
    let out = '', last = 0, m;
    while ((m = re.exec(s))) {
      out += esc(s.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>';
      last = re.lastIndex;
    }
    return out + esc(s.slice(last));
  }
  function run() {
    const words = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!words.length) hits = tips.slice(0, 8);
    else hits = tips.filter(t => words.every(w => t.lower.includes(w)))
      .map(t => ({ t, s: words.reduce((a, w) => a + (t.title.toLowerCase().includes(w) ? 10 : 0) + (t.section.toLowerCase().includes(w) ? 3 : 0), 0) }))
      .sort((a, b) => b.s - a.s).slice(0, 12).map(x => x.t);
    sel = 0;
    list.innerHTML = hits.length ? hits.map((t, i) => {
      let snip = '';
      if (words.length) { const i0 = t.lower.indexOf(words[0]); snip = (i0 > 50 ? '…' : '') + t.raw.slice(Math.max(0, i0 - 50), i0 + 110) + '…'; }
      return `<li><button type="button" role="option" aria-selected="${i === 0}" data-i="${i}"><span class="r-s">${esc(t.section)}</span><span class="r-t">${mark(t.title, words)}</span>${snip ? `<span class="r-x">${mark(snip, words)}</span>` : ''}</button></li>`;
    }).join('') : '<li class="r-x" style="padding:12px">No tips match. Try a shorter word.</li>';
  }
  function open() { lastFocus = document.activeElement; ov.hidden = false; q.value = ''; run(); q.focus(); }
  function close() { ov.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function go(i) {
    const t = hits[i]; if (!t) return;
    ov.hidden = true;
    t.el.hidden = false; t.el.closest('.sec').hidden = false;   // may be hidden by the level filter or "hide learned"
    t.el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    t.el.classList.remove('flash'); void t.el.offsetWidth; t.el.classList.add('flash');
    const f = $('h3', t.el) || t.el; f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true });
  }
  function select(i) {
    const btns = $$('button[data-i]', list); if (!btns.length) return;
    sel = (i + btns.length) % btns.length;
    btns.forEach((b, j) => b.setAttribute('aria-selected', j === sel ? 'true' : 'false'));
    btns[sel].scrollIntoView({ block: 'nearest' });
  }
  openBtn.addEventListener('click', open);
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  list.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) go(+b.dataset.i); });
  q.addEventListener('input', run);
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); select(sel + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); select(sel - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); go(sel); }
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ov.hidden ? open() : close(); }
    else if (e.key === '/' && ov.hidden && !/^(input|textarea|select)$/i.test(document.activeElement.tagName)) { e.preventDefault(); open(); }
    else if (e.key === 'Escape' && !ov.hidden) close();
  });
})();

/* ---------- study tools: paths, progress map, review quiz, drills, spot the bug, fill the blank, mixed challenge, mistakes, term match, old vs new, saved tips, glossary, version timeline, cheat sheet, backup ---------- */
(() => {
  const study = $('#study'); if (!study) return;
  const inFrame = (() => { try { return window.top !== window; } catch (e) { return true; } })();
  const QZ = window.QUIZ || {};
  const TERMS = (window.DFG_TERMS || []).slice().sort((a, b) => a[0].localeCompare(b[0], 'en', { sensitivity: 'base' }));
  const secs = $$('main .sec');
  const chap = s => [...$('h2', s).childNodes].filter(n => !(n.nodeType === 1 && n.classList.contains('new-b'))).map(n => n.textContent).join('').trim();
  const titleOf = h => [...h.childNodes].filter(n => !(n.nodeType === 1 && (n.classList.contains('ver') || n.classList.contains('tip-tools')))).map(n => n.textContent).join('').trim();
  const whyOf = t => {
    const w = $('p.why', t) || $('.wy', t); if (!w) return '';
    const s = w.textContent.replace(/^Why\s*/, '').replace(/\s+/g, ' ').trim();
    const m = s.match(/^.{40,}?[.!?](?=\s|$)/);
    return m ? m[0] : s;
  };
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const readJSON = (k, d) => { try { const v = localStorage.getItem('dfg.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };

  const row = document.createElement('div');
  row.className = 'st-row';
  row.innerHTML = '<span class="st-lbl">Study tools</span>' +
    '<button type="button" class="btn ghost" data-st="path">Start here</button>' +
    '<button type="button" class="btn ghost" data-st="daily">Daily challenge <b class="st-dy" hidden></b></button>' +
    '<button type="button" class="btn ghost" data-st="recent">Recently read</button>' +
    '<button type="button" class="btn ghost" data-st="map">Progress map</button>' +
    '<button type="button" class="btn ghost" data-st="review">Review quiz</button>' +
    '<button type="button" class="btn ghost" data-st="due">Spaced review <b class="st-due" hidden></b></button>' +
    '<button type="button" class="btn ghost" data-st="drills">Predict the output</button>' +
    '<button type="button" class="btn ghost" data-st="bugs">Spot the bug</button>' +
    '<button type="button" class="btn ghost" data-st="blanks">Fill the blank</button>' +
    '<button type="button" class="btn ghost" data-st="mixed">Mixed challenge</button>' +
    '<button type="button" class="btn ghost" data-st="mistakes">My mistakes <b class="st-mm" hidden></b></button>' +
    '<button type="button" class="btn ghost" data-st="match">Term match</button>' +
    '<button type="button" class="btn ghost" data-st="exam">Chapter exam</button>' +
    '<button type="button" class="btn ghost" data-st="interview">Interview mode</button>' +
    '<button type="button" class="btn ghost" data-st="fast">Which is cheaper?</button>' +
    '<button type="button" class="btn ghost" data-st="lab">Code lab</button>' +
    '<button type="button" class="btn ghost" data-st="compare">Old vs new</button>' +
    '<button type="button" class="btn ghost" data-st="flash">Flashcards</button>' +
    '<button type="button" class="btn ghost" data-st="saved">Saved &amp; notes <b class="st-sv" hidden></b></button>' +
    '<button type="button" class="btn ghost" data-st="glossary">Glossary</button>' +
    '<button type="button" class="btn ghost" data-st="versions">Version timeline</button>' +
    '<button type="button" class="btn ghost" data-st="cheat">Cheat sheet</button>' +
    '<button type="button" class="btn ghost" data-st="backup">Back up progress</button>' +
    '<span class="st-keys">Keys: <kbd>j</kbd> <kbd>k</kbd> next / previous tip, <kbd>l</kbd> mark learned, <kbd>s</kbd> save, <kbd>n</kbd> note</span>';
  study.appendChild(row);

  // one shared panel for all four tools
  const ov = document.createElement('div');
  ov.className = 'overlay st-ov'; ov.hidden = true;
  ov.innerHTML = '<div class="st-box" role="dialog" aria-modal="true" aria-labelledby="st-title"><div class="st-head"><h2 id="st-title"></h2><button type="button" class="st-x" aria-label="Close">Close</button></div><div class="st-body" id="st-body"></div></div>';
  document.body.appendChild(ov);
  const box = $('.st-box', ov), title = $('#st-title', ov), body = $('#st-body', ov);
  let mode = '', lastFocus = null;
  function open(m, t) {
    if (ov.hidden) lastFocus = document.activeElement;
    mode = m; title.textContent = t; box.className = 'st-box m-' + m;
    ov.hidden = false; body.scrollTop = 0;
    document.body.classList.toggle('st-print', m === 'cheat');
  }
  function close(refocus = true) {
    ov.hidden = true; mode = '';
    document.body.classList.remove('st-print');
    if (refocus && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  // jump to an element inside a chapter, even when the level filter or "hide learned" hides it
  function reveal(el, instant) {
    close(false);
    const sec = el.closest('.sec'); if (sec) sec.hidden = false;
    const tip = el.closest('.tip'); if (tip) tip.hidden = false;
    el.scrollIntoView({ block: el.classList.contains('sec') ? 'start' : 'center', behavior: instant || RM ? 'instant' : 'smooth' });
    return el;
  }
  $('.st-x', ov).addEventListener('click', () => close());
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !ov.hidden) close(); });
  row.addEventListener('click', e => {
    const b = e.target.closest('[data-st]'); if (!b) return;
    ({ review: () => review('studied'), due: () => review('due'), path: () => path(), flash, glossary, cheat, backup, saved, drills, bugs, map, blanks, mixed, mistakes, match, exam: () => exam(), daily, recent, interview, fast, lab, compare: () => compare(), versions: () => versions() })[b.dataset.st]();
    $('.st-x', ov).focus();
  });

  /* --- review quiz: 10 shuffled questions from chapters you have studied --- */
  let rv = null;
  function review(scope) {
    const answered = readJSON('quiz', {});
    const withQuiz = secs.filter(s => QZ[s.id] && QZ[s.id].length);
    const studied = withQuiz.filter(s => $('.tip.learned', s) || Object.keys(answered).some(k => k.startsWith(s.id + ':')));
    const from = scope === 'all' || !studied.length ? withQuiz : studied;
    const pool = scope === 'due'
      ? dueNow().map(k => { const [sid, qi] = k.split(':'), s = document.getElementById(sid), q = QZ[sid] && QZ[sid][+qi]; return s && q ? { ...q, sec: s, key: k } : null; }).filter(Boolean)
      : from.flatMap(s => QZ[s.id].map((q, qi) => ({ ...q, sec: s, key: s.id + ':' + qi })));
    const qs = shuffle(pool).slice(0, 10)
      .map(q => ({ ...q, order: shuffle(q.options.map((_, j) => j)) }));
    if (scope === 'due') {
      rv = { qs, i: 0, score: 0, wrong: [], scope, note: qs.length
        ? `${plural(qs.length, 'question')} due. Get one right and it comes back later; get it wrong and it comes back tomorrow.`
        : '' };
      open('review', 'Spaced review'); paintReview(); return;
    }
    rv = { qs, i: 0, score: 0, wrong: [], scope, note: scope === 'all' ? 'Questions from every chapter.'
      : studied.length ? `Questions from the ${studied.length} chapter${studied.length > 1 ? 's' : ''} you have studied (a tip marked learned or a quiz answered).`
      : 'You have not studied a chapter yet (no tip marked learned, no quiz answered), so these come from every chapter.' };
    open('review', 'Review quiz'); paintReview();
  }
  function paintReview() {
    const { qs, i, score, note } = rv;
    if (!qs.length) {
      const next = nextDue();
      body.innerHTML = `<div class="st-done"><p>Nothing is due right now.</p><p class="st-note">A question you get wrong in a chapter quiz or a review comes back after 1 day. Each time you get it right it waits longer: 3, 7, then 14 days, and then it drops off.${next ? ` Next one is due ${esc(next)}.` : ''}</p>` +
        '<div class="st-acts"><button type="button" class="btn" data-rv="studied">Review quiz instead</button></div></div>';
      return;
    }
    if (i >= qs.length) {
      const redo = [...new Set(rv.wrong)];
      body.innerHTML = `<p class="st-note">${esc(note)}</p><div class="st-done"><span class="stat">Score <b>${score} / ${qs.length}</b></span>` +
        (redo.length ? `<p>Worth rereading:</p><ul class="st-redo">${redo.map(s => `<li><a href="#${s.id}" data-go="${s.id}">${esc(chap(s))}</a></li>`).join('')}</ul>` : '<p>All right. Nothing to reread.</p>') +
        '<div class="st-acts"><button type="button" class="btn" data-rv="studied">New round</button><button type="button" class="btn ghost" data-rv="all">Round from every chapter</button></div></div>';
      return;
    }
    const q = qs[i];
    body.innerHTML = `<p class="st-note">${esc(note)}</p><div class="st-prog"><span>Question ${i + 1} of ${qs.length}</span><span class="st-sc">Score ${score}</span></div>` +
      `<fieldset class="qz-q"><legend>${esc(q.q)}</legend><div class="qz-opts">${q.order.map(j => `<button type="button" class="qz-opt" data-j="${j}">${esc(q.options[j])}</button>`).join('')}</div><p class="qz-why" hidden></p></fieldset>` +
      `<div class="st-acts"><span class="st-from">From <a href="#${q.sec.id}" data-go="${q.sec.id}">${esc(chap(q.sec))}</a></span><button type="button" class="btn" data-rv="next" hidden>${i + 1 < qs.length ? 'Next question' : 'See score'}</button></div>`;
  }

  /* --- glossary page: every term, filterable, with a link to its first use --- */
  function glossary() {
    open('glossary', 'Glossary');
    body.innerHTML = `<input class="field st-filter" type="search" placeholder="Filter ${TERMS.length} terms" aria-label="Filter terms" autocomplete="off" spellcheck="false"><p class="st-note st-count"></p><dl class="st-gl"></dl>`;
    const firstUse = new Map();
    $$('main .gl[data-k]').forEach(el => { if (!firstUse.has(el.dataset.k)) firstUse.set(el.dataset.k, el); });
    const list = $('.st-gl', body), count = $('.st-count', body), f = $('.st-filter', body);
    const paint = () => {
      const w = f.value.toLowerCase().trim();
      const hits = TERMS.map((t, i) => [t, i]).filter(([t]) => !w || t[0].toLowerCase().includes(w) || t[2].toLowerCase().includes(w));
      count.textContent = w ? `${hits.length} of ${TERMS.length} terms` : `${TERMS.length} terms. The dotted words in the chapters use these definitions.`;
      list.innerHTML = hits.map(([t, i]) => {
        const el = firstUse.get(t[0]), sec = el && el.closest('.sec');
        return `<div><dt>${esc(t[0])}</dt><dd>${esc(t[2])}${sec ? ` <a href="#${sec.id}" data-gi="${i}" class="st-use">First used in ${esc(chap(sec))}</a>` : ''}</dd></div>`;
      }).join('') || '<p class="st-note">No term matches.</p>';
    };
    list._first = firstUse;
    f.addEventListener('input', paint); paint(); setTimeout(() => f.focus(), 0);
  }

  /* --- cheat sheet: one line per tip, ready to print --- */
  function cheat() {
    open('cheat', 'Cheat sheet');
    body.innerHTML = '<div class="st-cs-ctl"><label class="chk"><input type="checkbox" id="st-cs-why"> Add each tip’s Why (about 2 pages)</label><label class="chk"><input type="checkbox" id="st-cs-skip"> Leave out learned tips</label><button type="button" class="btn" id="st-cs-print">Print</button></div>' +
      `<p class="st-note st-cs-note">${inFrame ? 'The claude.ai viewer may block printing. If nothing happens, open <code>index.html</code> from the project folder and print from there.' : 'Titles only fit one A4 page. Print uses your browser’s print dialog; choose Save as PDF to keep a file.'}</p><div class="st-cheat"></div>`;
    const why = $('#st-cs-why', body), skip = $('#st-cs-skip', body), out = $('.st-cheat', body);
    const paint = () => {
      out.classList.toggle('with-why', why.checked);
      out.innerHTML = '<p class="st-cs-title">C# &amp; .NET Field Guide: cheat sheet</p>' + secs.map(s => {
        const ts = $$('.tip', s).filter(t => !(skip.checked && t.classList.contains('learned')));
        if (!ts.length) return '';
        return `<section><h3>${esc(chap(s))}</h3><ul>${ts.map(t => {
          const h = $('h3', t), w = why.checked ? whyOf(t) : '';
          return `<li><b>${esc(h ? titleOf(h) : chap(s))}</b>${w ? ` <span>${esc(w)}</span>` : ''}</li>`;
        }).join('')}</ul></section>`;
      }).join('');
    };
    why.addEventListener('change', paint); skip.addEventListener('change', paint);
    $('#st-cs-print', body).addEventListener('click', () => { try { window.print(); } catch (e) { /* blocked by the viewer: the note says what to do */ } });
    paint();
  }

  /* --- backup: progress lives in one browser, so copy it out and paste it back --- */
  function backup() {
    open('backup', 'Back up progress');
    const learned = readJSON('learned', []), quiz = readJSON('quiz', {}), stars = readJSON('stars', []), notes = readJSON('notes', {});
    const data = JSON.stringify({ app: 'dotnet-field-guide', v: 1, saved: new Date().toLocaleDateString('en-CA'), learned, quiz, stars, notes });
    body.innerHTML = `<p class="st-note">Progress is saved in this browser only. Another PC, another browser or clearing site data starts from zero. Keep this backup text somewhere safe (a note, an email to yourself) and paste it in on the other browser.</p>
      <h3 class="st-h">Your backup <small>${plural(learned.length, 'tip')} learned, ${plural(Object.keys(quiz).length, 'quiz answer')}, ${plural(stars.length, 'saved tip')}, ${plural(Object.keys(notes).length, 'note')}</small></h3>
      <textarea class="field st-ta" id="st-out" readonly rows="4" aria-label="Backup text">${esc(data)}</textarea>
      <div class="st-acts"><button type="button" class="btn" id="st-copy">Copy backup</button>${inFrame ? '' : '<button type="button" class="btn ghost" id="st-dl">Download .json</button>'}</div>
      <h3 class="st-h">Restore from a backup</h3>
      <textarea class="field st-ta" id="st-in" rows="4" placeholder="Paste backup text here" aria-label="Backup text to restore"></textarea>
      <div class="st-acts"><label class="btn ghost st-file">Open .json file<input type="file" id="st-file" accept=".json,application/json"></label><button type="button" class="btn" data-restore="merge">Merge with mine</button><button type="button" class="btn ghost" data-restore="replace">Replace mine</button></div>
      <p class="st-msg" id="st-msg" role="status"></p>`;
    const outTa = $('#st-out', body), inTa = $('#st-in', body), msg = $('#st-msg', body);
    $('#st-copy', body).addEventListener('click', e => copyText(outTa.value, e.currentTarget, outTa));
    const dl = $('#st-dl', body);
    if (dl) dl.addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([outTa.value], { type: 'application/json' }));
      a.download = 'dotnet-field-guide-progress.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('#st-file', body).addEventListener('change', e => {
      const file = e.target.files[0]; if (!file) return;
      file.text().then(t => { inTa.value = t; msg.className = 'st-msg'; msg.textContent = `Loaded ${file.name}. Choose Merge or Replace.`; });
    });
    let armed = 0;
    body.querySelectorAll('[data-restore]').forEach(b => b.addEventListener('click', () => {
      const say = (t, ok) => { msg.className = 'st-msg ' + (ok ? 'ok' : 'no'); msg.textContent = t; };
      let d;
      try { d = JSON.parse(inTa.value); } catch (e) { return say('That is not valid backup text. Paste the whole text, from { to }.', false); }
      const okShape = d && d.app === 'dotnet-field-guide' && Array.isArray(d.learned) && d.learned.every(x => typeof x === 'string') &&
        d.quiz && typeof d.quiz === 'object' && Object.values(d.quiz).every(x => Number.isInteger(x)) &&
        (d.stars === undefined || (Array.isArray(d.stars) && d.stars.every(x => typeof x === 'string'))) &&
        (d.notes === undefined || (d.notes && typeof d.notes === 'object' && !Array.isArray(d.notes) && Object.values(d.notes).every(x => typeof x === 'string')));
      if (!okShape) return say('That text is not a backup from this guide.', false);
      const replace = b.dataset.restore === 'replace';
      if (replace && armed !== b) { armed = b; b.textContent = 'Click again to replace'; setTimeout(() => { if (armed === b) { armed = 0; b.textContent = 'Replace mine'; } }, 3000); return; }
      armed = 0; b.textContent = replace ? 'Replace mine' : 'Merge with mine';
      const known = new Set($$('main .tip').map(t => t.id));
      const mine = replace ? [] : readJSON('learned', []);
      const learned = [...new Set([...mine, ...d.learned.filter(id => known.has(id))])];
      const quiz = replace ? { ...d.quiz } : { ...d.quiz, ...readJSON('quiz', {}) };
      const stars = [...new Set([...(replace ? [] : readJSON('stars', [])), ...(d.stars || []).filter(id => known.has(id))])];
      // merge keeps your own note when both have one for the same tip
      const notes = Object.fromEntries(Object.entries({ ...(d.notes || {}), ...(replace ? {} : readJSON('notes', {})) }).filter(([id]) => known.has(id)));
      try {
        localStorage.setItem('dfg.learned', JSON.stringify(learned));
        localStorage.setItem('dfg.quiz', JSON.stringify(quiz));
        localStorage.setItem('dfg.stars', JSON.stringify(stars));
        localStorage.setItem('dfg.notes', JSON.stringify(notes));
        if (localStorage.getItem('dfg.learned') !== JSON.stringify(learned)) throw new Error('not saved');
      } catch (e) { return say('This browser blocks saved data for this page, so the backup cannot be restored here.', false); }
      document.dispatchEvent(new Event('dfg:restore'));
      const skipped = d.learned.length - d.learned.filter(id => known.has(id)).length;
      say(`Restored: ${plural(learned.length, 'tip')} learned, ${plural(Object.keys(quiz).length, 'quiz answer')}, ${plural(stars.length, 'saved tip')}, ${plural(Object.keys(notes).length, 'note')}.` + (skipped ? ` Skipped ${plural(skipped, 'tip')} from the backup that no longer exist here (renamed or removed).` : ''), true);
      outTa.value = JSON.stringify({ app: 'dotnet-field-guide', v: 1, saved: new Date().toLocaleDateString('en-CA'), learned, quiz, stars, notes });
    }));
  }

  /* --- saved tips: the tips you starred, grouped by chapter --- */
  function saved() {
    open('saved', 'Saved tips and notes');
    const ids = new Set(readJSON('stars', []));
    const groups = secs.map(s => [s, $$('.tip', s).filter(t => ids.has(t.id))]).filter(([, ts]) => ts.length);
    const n = groups.reduce((a, [, ts]) => a + ts.length, 0);
    body.innerHTML = n
      ? `<p class="st-note">${plural(n, 'saved tip')}. Click a title to jump to it.</p>` + groups.map(([s, ts]) =>
        `<section><h3 class="st-h">${esc(chap(s))}</h3><ul class="st-svl">${ts.map(t => {
          const h = $('h3', t);
          return `<li><div class="st-svh"><a href="#${t.id}" data-tip="${t.id}">${esc(h ? titleOf(h) : chap(s))}</a>${t.classList.contains('learned') ? ' <span class="pill good">learned</span>' : ''}<button type="button" class="st-unstar" data-unstar="${t.id}">Remove</button></div><p class="st-note">${esc(whyOf(t))}</p></li>`;
        }).join('')}</ul></section>`).join('')
      : '<div class="st-done"><p>No saved tips yet.</p><p class="st-note">Click <b>☆ Save</b> next to any tip title, or press <kbd>s</kbd> while reading it, to keep it here for later.</p></div>';
    body.insertAdjacentHTML('beforeend', notesHtml());
  }
  const svBadge = $('.st-sv', row);
  function paintSaved() { const n = readJSON('stars', []).filter(id => document.getElementById(id)).length + Object.keys(readJSON('notes', {})).filter(id => document.getElementById(id)).length; svBadge.hidden = !n; svBadge.textContent = n; }
  document.addEventListener('dfg:stars', paintSaved);
  document.addEventListener('dfg:notes', paintSaved);
  document.addEventListener('dfg:restore', paintSaved);
  paintSaved();

  /* --- version timeline: every version tag on the page, newest first --- */
  const VRX = /(C#)\s*(\d+(?:\.\d+)?)|(\.NET Framework|\.NET Core|\.NET|EF Core)\s*(\d+(?:\.\d+)?)/g;
  function versionData() {
    const fam = { 'C#': [], '.NET': [], 'EF Core': [] }, had = new Set();
    $$('main .ver').forEach(v => {
      const t = v.closest('.tip'); if (!t) return;
      v.textContent.split('·').forEach(part => {
        const label = part.replace(VRX, ' ').replace(/[/:]/g, ' ').replace(/\s+in\s*$/, '').replace(/\s+/g, ' ').trim();
        for (const m of part.matchAll(VRX)) {
          const name = m[1] || m[3], raw = m[2] || m[4], num = parseFloat(raw);
          const ver = name + ' ' + raw, k = ver + '|' + t.id;
          if (had.has(k)) continue; had.add(k);
          const f = name === 'C#' ? 'C#' : name === 'EF Core' ? 'EF Core' : '.NET';
          // .NET Framework and .NET Core sort before .NET 5+
          fam[f].push({ ver, key: name === '.NET Framework' ? num - 100 : name === '.NET Core' ? num - 10 : num, t, label });
        }
      });
    });
    return fam;
  }
  function versions(f = 'C#') {
    const data = versionData();
    open('versions', 'Version timeline');
    const groups = new Map();
    data[f].slice().sort((a, b) => b.key - a.key).forEach(e => { if (!groups.has(e.ver)) groups.set(e.ver, []); groups.get(e.ver).push(e); });
    body.innerHTML = '<p class="st-note">When each feature in this guide arrived, newest first. Click a tip to read it.</p>' +
      `<div><div class="seg st-vf" role="group" aria-label="Show versions of">${Object.keys(data).map(k => `<button type="button" data-vf="${esc(k)}" aria-pressed="${k === f}">${esc(k)} <small>${data[k].length}</small></button>`).join('')}</div></div>` +
      `<ol class="st-tl">${[...groups].map(([ver, es]) => `<li><span class="st-tlv">${esc(ver)}</span><ul>${es.map(e => {
        const h = $('h3', e.t);
        return `<li><a href="#${e.t.id}" data-tip="${e.t.id}">${esc(h ? titleOf(h) : '')}</a>${e.label ? ` <small class="st-tll">${esc(e.label)}</small>` : ''}${e.t.classList.contains('learned') ? ' <span class="st-tlok" title="Learned">✓</span>' : ''}<span class="st-tlc">${esc(chap(e.t.closest('.sec')))}</span></li>`;
      }).join('')}</ul></li>`).join('')}</ol>`;
  }

  /* --- predict the output: short snippets from the chapters, guess what they print --- */
  const DR = window.DRILLS || [];
  let dr = null;
  function drills() {
    open('drills', 'Predict the output');
    const done = readJSON('drills', {});
    const qs = [...shuffle(DR.filter(d => !done[d.id])), ...shuffle(DR.filter(d => done[d.id]))].slice(0, 8)
      .map(d => ({ ...d, order: shuffle(d.options.map((_, j) => j)) }));
    const solved = DR.filter(d => done[d.id]).length;
    dr = { qs, i: 0, score: 0, note: `${solved} of ${DR.length} drills solved so far. Unsolved ones come first. Read the code, decide what it prints, then pick.` };
    paintDrill();
  }
  function paintDrill() {
    const { qs, i, score } = dr;
    if (!qs.length) { body.innerHTML = '<p class="st-note">No drills loaded.</p>'; return; }
    if (i >= qs.length) {
      body.innerHTML = `<div class="st-done"><span class="stat">Score <b>${score} / ${qs.length}</b></span><p class="st-note">${DR.filter(d => readJSON('drills', {})[d.id]).length} of ${DR.length} drills solved. A new round starts with the ones still unsolved.</p><div class="st-acts"><button type="button" class="btn" data-dr="again">New round</button></div></div>`;
      return;
    }
    const d = qs[i], sec = document.getElementById(d.sec);
    body.innerHTML = (i === 0 ? `<p class="st-note">${esc(dr.note)}</p>` : '') + `<div class="st-prog"><span>Drill ${i + 1} of ${qs.length}</span><span class="st-sc">Score ${score}</span></div>` +
      `<div><pre class="st-code"><code>${d.lang === 'vb' ? hlVb(d.code) : hl(d.code)}</code></pre></div>` +
      `<fieldset class="qz-q"><legend>${esc(d.q || 'What does this print?')}</legend><div class="qz-opts">${d.order.map(j => `<button type="button" class="qz-opt st-dopt" data-j="${j}">${esc(d.options[j])}</button>`).join('')}</div><p class="qz-why" hidden></p></fieldset>` +
      `<div class="st-acts">${sec ? `<span class="st-from">From <a href="#${sec.id}" data-go="${sec.id}">${esc(chap(sec))}</a></span>` : ''}<button type="button" class="btn" data-dr="next" hidden>${i + 1 < qs.length ? 'Next drill' : 'See score'}</button></div>`;
  }
  body.addEventListener('click', e => {
    if (mode === 'saved' || mode === 'versions') {
      const un = e.target.closest('[data-unstar]');
      if (un) { const t = document.getElementById(un.dataset.unstar), b = t && $('.tt-star', t); if (b) b.click(); const y = body.scrollTop; saved(); body.scrollTop = y; return; }
      const vf = e.target.closest('[data-vf]');
      if (vf) { versions(vf.dataset.vf); const b = $(`[data-vf="${vf.dataset.vf}"]`, body); if (b) b.focus(); return; }
      const tl = e.target.closest('[data-tip]');
      if (tl) { e.preventDefault(); const t = document.getElementById(tl.dataset.tip); if (t) { reveal(t); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); } }
      return;
    }
    if (mode !== 'drills' || !dr) return;
    const opt = e.target.closest('.qz-opt');
    if (opt && !opt.disabled) {
      const d = dr.qs[dr.i], ok = +opt.dataset.j === d.answer;
      if (ok) { dr.score++; const done = readJSON('drills', {}); done[d.id] = 1; writeJSON('drills', done); }
      miss('drill:' + d.id, ok);
      $$('.qz-opt', body).forEach(b => { b.disabled = true; if (+b.dataset.j === d.answer) b.classList.add('right'); else if (b === opt) b.classList.add('wrong'); });
      const w = $('.qz-why', body); w.hidden = false; w.className = 'qz-why ' + (ok ? 'ok' : 'no');
      w.innerHTML = `<b>${ok ? 'Right' : 'Not quite'}</b>${esc(d.why)}`;
      $('.st-sc', body).textContent = 'Score ' + dr.score;
      const nx = $('[data-dr="next"]', body); nx.hidden = false; nx.focus();
      return;
    }
    const b = e.target.closest('[data-dr]');
    if (b) { if (b.dataset.dr === 'next') { dr.i++; paintDrill(); } else drills(); const f = $('.qz-opt, [data-dr]', body); if (f) f.focus(); }
  });

  // clicks inside the panel
  body.addEventListener('click', e => {
    const go = e.target.closest('[data-go]');
    if (go) { e.preventDefault(); const s = document.getElementById(go.dataset.go); if (s) reveal(s); return; }
    const use = e.target.closest('.st-use');
    if (use) {
      e.preventDefault();
      const el = $('.st-gl', body)._first.get(TERMS[+use.dataset.gi][0]);
      if (el) {
        reveal(el, true);
        // any scroll hides the tooltip (the nav highlight may scroll too), so show it once scrolling settles
        let t = 0;
        const done = () => { removeEventListener('scroll', wait); el.focus({ preventScroll: true }); el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); };
        const wait = () => { clearTimeout(t); t = setTimeout(done, 150); };
        addEventListener('scroll', wait, { passive: true }); wait();
      }
      return;
    }
    if (mode !== 'review' || !rv) return;
    const opt = e.target.closest('.qz-opt');
    if (opt && !opt.disabled) {
      const q = rv.qs[rv.i], ok = +opt.dataset.j === q.answer;
      if (ok) rv.score++; else rv.wrong.push(q.sec);
      document.dispatchEvent(new CustomEvent('dfg:answer', { detail: { key: q.key, ok } }));
      $$('.qz-opt', body).forEach(b => { b.disabled = true; if (+b.dataset.j === q.answer) b.classList.add('right'); else if (b === opt) b.classList.add('wrong'); });
      const w = $('.qz-why', body); w.hidden = false; w.className = 'qz-why ' + (ok ? 'ok' : 'no');
      w.innerHTML = `<b>${ok ? 'Right' : 'Not quite'}</b>${esc(q.why)}`;
      $('.st-sc', body).textContent = 'Score ' + rv.score;
      const nx = $('[data-rv="next"]', body); nx.hidden = false; nx.focus();
      return;
    }
    const rb = e.target.closest('[data-rv]');
    if (rb) {
      if (rb.dataset.rv === 'next') { rv.i++; paintReview(); const f = $('.qz-opt, [data-rv]', body); if (f) f.focus(); }
      else { review(rb.dataset.rv); $('.st-x', ov).focus(); }
    }
  });

  /* --- spaced review: wrong answers come back after 1, 3, 7, 14 days --- */
  const DAY = 864e5, STEPS = [1, 3, 7, 14];
  const writeJSON = (k, v) => { try { localStorage.setItem('dfg.' + k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  function dueNow() { const d = readJSON('due', {}), now = Date.now(); return Object.keys(d).filter(k => d[k].at <= now); }
  function nextDue() {
    const ats = Object.values(readJSON('due', {})).map(v => v.at).filter(a => a > Date.now());
    if (!ats.length) return '';
    const days = Math.ceil((Math.min(...ats) - Date.now()) / DAY);
    return days <= 1 ? 'tomorrow' : `in ${days} days`;
  }
  const dueBadge = $('.st-due', row);
  function paintDue() { const n = dueNow().length; dueBadge.hidden = !n; dueBadge.textContent = n; }
  document.addEventListener('dfg:answer', e => {
    const { key, ok } = e.detail || {}; if (!key) return;
    const d = readJSON('due', {}), now = Date.now();
    if (!ok) d[key] = { step: 0, at: now + STEPS[0] * DAY };
    else if (d[key] && d[key].at <= now) {
      const s = d[key].step + 1;
      if (s >= STEPS.length) delete d[key]; else d[key] = { step: s, at: now + STEPS[s] * DAY };
    }
    writeJSON('due', d); paintDue();
  });
  document.addEventListener('dfg:due', paintDue);
  document.addEventListener('dfg:restore', paintDue);
  paintDue();

  /* --- learning paths: chapters in order per level or per role, with the next one to read --- */
  const ROLES = [
    ['level', 'By level', ''],
    ['legacy', 'Web Forms dev → modern .NET', 'For someone who knows VB.NET, Web Forms and classic ASP and is moving to modern .NET. Starts with what you have, ends with the move.',
      ['vb', 'webforms', 'cominterop', 'winsvc', 'xslt', 'session', 'idem', 'refactor', 'language', 'async', 'plumbing', 'config', 'middleware', 'testing', 'migration']],
    ['api', 'API builder', 'Everything to build and run a web API that other teams and brokers depend on.',
      ['language', 'async', 'plumbing', 'diadv', 'validation', 'domain', 'apidesign', 'contracts', 'idem', 'httpapi', 'middleware', 'security', 'ratelimit', 'exceptions', 'observability', 'testing']],
    ['data', 'Data & SQL', 'Getting data in and out of SQL Server correctly: safe queries, transactions, money and concurrency.',
      ['sqlsafety', 'dataaccess', 'bulk', 'idem', 'audit', 'money', 'efcore', 'domain', 'concurrency', 'caching', 'messaging', 'serialization', 'exports']],
    ['prod', 'Production ready', 'Keeping an app up: errors, retries, limits, flags, background work and finding problems fast.',
      ['exceptions', 'resilience', 'httpapi', 'observability', 'caching', 'ratelimit', 'flags', 'jobs', 'winsvc', 'deps', 'memory', 'debug', 'cli']]];
  function path(role = 'level') {
    open('path', 'Start here');
    const learnedIds = new Set(readJSON('learned', [])), answered = readJSON('quiz', {});
    const navOrder = $$('.toc a').map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(s => s && s.classList.contains('sec'));
    const lvlOf = s => { const c = ($('.sec-head .lvl', s) || {}).classList; return !c ? 'int' : c.contains('adv') ? 'adv' : c.contains('tool') ? 'tool' : 'int'; };
    const route = (list, name, blurb, ordered) => {
      const rows = list.map(s => {
        const ts = $$('.tip', s), k = ts.filter(t => learnedIds.has(t.id)).length;
        const qn = (QZ[s.id] || []).length, qa = (QZ[s.id] || []).filter((q, i) => answered[s.id + ':' + i] === q.answer).length;
        return { s, done: ts.length && k === ts.length, info: `${k}/${ts.length} tips` + (qn ? ` · quiz ${qa}/${qn}` : '') };
      });
      const next = rows.find(r => !r.done), doneN = rows.filter(r => r.done).length;
      return `<section class="st-route"><h3>${esc(name)} <span class="st-note">${doneN} of ${rows.length} done</span></h3><p class="st-note">${esc(blurb)}</p>` +
        (next && ordered ? `<button type="button" class="btn st-cont" data-go="${next.s.id}">${doneN ? 'Continue' : 'Begin'}: ${esc(chap(next.s))}</button>` : '') +
        `<ol class="st-path">${rows.map(r => `<li class="${r.done ? 'done' : r === next && ordered ? 'next' : ''}"><a href="#${r.s.id}" data-go="${r.s.id}">${esc(chap(r.s))}</a><span>${r.done ? '✓ ' : ''}${esc(r.info)}</span></li>`).join('')}</ol></section>`;
    };
    const tabs = `<div><div class="seg st-rf" role="group" aria-label="Route">${ROLES.map(([k, n]) => `<button type="button" data-role="${k}" aria-pressed="${k === role}">${esc(n)}</button>`).join('')}</div></div>`;
    if (role === 'level') {
      const levels = [['int', 'Route 1 · Intermediate', 'Everyday C#, data access and the web basics. Start at the top.'],
        ['adv', 'Route 2 · Advanced', 'Performance, concurrency and reliability. Best after route 1.'],
        ['tool', 'Any time · Toolbox', 'Tools and debugging tricks to dip into when you need them.']];
      body.innerHTML = '<p class="st-note">Work down a route in order. A chapter is done when every tip in it is marked learned. Or pick a role for a shorter route aimed at one job.</p>' + tabs +
        levels.map(([lv, name, blurb]) => route(navOrder.filter(s => lvlOf(s) === lv), name, blurb, lv !== 'tool')).join('');
      return;
    }
    const [, name, blurb, ids] = ROLES.find(r => r[0] === role);
    const list = ids.map(id => document.getElementById(id)).filter(s => s && s.classList.contains('sec'));
    body.innerHTML = '<p class="st-note">A route for one job, in reading order. A chapter can sit in more than one route; progress is shared.</p>' + tabs + route(list, name, blurb, true);
  }
  body.addEventListener('click', e => {
    if (mode !== 'path') return;
    const b = e.target.closest('[data-role]'); if (!b) return;
    path(b.dataset.role); const f = $(`[data-role="${b.dataset.role}"]`, body); if (f) f.focus();
  });

  /* --- progress map: every chapter as a tile, shaded by tips learned, quiz right and practice solved --- */
  function mastery(s, st) {
    const ts = $$('.tip', s), qs = QZ[s.id] || [];
    const tl = ts.filter(t => st.learned.has(t.id)).length, qa = qs.filter((q, i) => st.quiz[s.id + ':' + i] === q.answer).length;
    const pr = [...(window.DRILLS || []).filter(d => d.sec === s.id).map(d => !!st.drills[d.id]), ...(window.BUGS || []).filter(d => d.sec === s.id).map(d => !!st.bugs[d.id]), ...(window.LABS || []).filter(d => d.sec === s.id).map(d => !!st.labs[d.id])];
    const pd = pr.filter(Boolean).length, parts = [];
    if (ts.length) parts.push(tl / ts.length);
    if (qs.length) parts.push(qa / qs.length);
    if (pr.length) parts.push(pd / pr.length);
    const pct = parts.length ? Math.round(100 * parts.reduce((a, b) => a + b, 0) / parts.length) : 0;
    return { pct, info: [`${tl}/${ts.length} tips`, qs.length ? `quiz ${qa}/${qs.length}` : '', pr.length ? `practice ${pd}/${pr.length}` : ''].filter(Boolean).join(' · ') };
  }
  function map() {
    open('map', 'Progress map');
    const ex = readJSON('exam', {});
    const st = { learned: new Set(readJSON('learned', [])), quiz: readJSON('quiz', {}), drills: readJSON('drills', {}), bugs: readJSON('bugs', {}), labs: readJSON('labs', {}) };
    const groups = $$('.toc h4').map(h => [h.textContent.trim(), h.nextElementSibling ? $$('a', h.nextElementSibling).map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(s => s && s.classList.contains('sec')) : []]).filter(([, ss]) => ss.length);
    const all = groups.flatMap(([, ss]) => ss).map(s => ({ s, m: mastery(s, st) }));
    const by = new Map(all.map(x => [x.s, x.m]));
    const band = p => p >= 90 ? 4 : p >= 60 ? 3 : p >= 30 ? 2 : p > 0 ? 1 : 0;
    const strong = all.filter(x => x.m.pct >= 90).length, started = all.filter(x => x.m.pct > 0);
    const weak = started.filter(x => x.m.pct < 60).sort((a, b) => a.m.pct - b.m.pct)[0];
    body.innerHTML = '<p class="st-note">Each tile is a chapter. Its score averages three things: tips marked learned, quiz questions answered right, and its practice snippets solved (predict the output and spot the bug). Click a tile to open the chapter.</p>' +
      `<div class="st-mstat"><span class="stat">Mastered (90%+) <b>${strong} / ${all.length}</b></span><span class="stat">Started <b>${started.length}</b></span>${weak ? `<button type="button" class="btn ghost" data-go="${weak.s.id}">Weakest started: ${esc(chap(weak.s))} (${weak.m.pct}%)</button>` : ''}</div>` +
      '<p class="st-mleg"><span class="st-sw b0"></span>not started <span class="st-sw b1"></span>under 30% <span class="st-sw b2"></span>30–59% <span class="st-sw b3"></span>60–89% <span class="st-sw b4"></span>90%+</p>' +
      groups.map(([g, ss]) => `<section><h3 class="st-h">${esc(g)}</h3><div class="st-map">${ss.map(s => {
        const m = by.get(s);
        return `<a href="#${s.id}" data-go="${s.id}" class="st-tile b${band(m.pct)}" title="${esc(m.info)}"><b>${esc(chap(s))}${ex[s.id] ? ' <i class="st-exok" title="Exam passed">✓</i>' : ''}</b><span>${m.pct}%</span><small>${esc(m.info)}</small></a>`;
      }).join('')}</div></section>`).join('');
  }

  /* --- spot the bug: each snippet has one wrong line; click it --- */
  const BG = window.BUGS || [];
  let bg = null;
  const hlBy = (lang, s) => lang === 'vb' ? hlVb(s) : lang === 'sql' ? hlSql(s) : lang === 'xml' ? hlXml(s) : hl(s);
  function bugs() {
    open('bugs', 'Spot the bug');
    const done = readJSON('bugs', {});
    const qs = [...shuffle(BG.filter(d => !done[d.id])), ...shuffle(BG.filter(d => done[d.id]))].slice(0, 6);
    bg = { qs, i: 0, score: 0, note: `${BG.filter(d => done[d.id]).length} of ${BG.length} solved so far. Unsolved ones come first. Each snippet has exactly one wrong line: click it. You get one try.` };
    paintBug();
  }
  function paintBug() {
    const { qs, i, score } = bg;
    if (!qs.length) { body.innerHTML = '<p class="st-note">No snippets loaded.</p>'; return; }
    if (i >= qs.length) {
      body.innerHTML = `<div class="st-done"><span class="stat">Score <b>${score} / ${qs.length}</b></span><p class="st-note">${BG.filter(d => readJSON('bugs', {})[d.id]).length} of ${BG.length} solved. A new round starts with the ones still unsolved.</p><div class="st-acts"><button type="button" class="btn" data-bg="again">New round</button></div></div>`;
      return;
    }
    const d = qs[i], sec = document.getElementById(d.sec), lines = d.code.split('\n');
    body.innerHTML = (i === 0 ? `<p class="st-note">${esc(bg.note)}</p>` : '') + `<div class="st-prog"><span>Snippet ${i + 1} of ${qs.length}</span><span class="st-sc">Score ${score}</span></div>` +
      `<p class="st-btask"><b>Meant to:</b> ${esc(d.title)}</p>` +
      `<div><ol class="st-bug" aria-label="Code lines: choose the wrong one">${lines.map((l, n) => `<li><button type="button" class="st-bl" data-ln="${n + 1}"><span class="st-bn">${n + 1}</span><code>${hlBy(d.lang, l) || ' '}</code></button></li>`).join('')}</ol></div>` +
      '<div class="st-bres" hidden></div>' +
      `<div class="st-acts">${sec ? `<span class="st-from">From <a href="#${sec.id}" data-go="${sec.id}">${esc(chap(sec))}</a></span>` : ''}<button type="button" class="btn" data-bg="next" hidden>${i + 1 < qs.length ? 'Next snippet' : 'See score'}</button></div>`;
  }
  body.addEventListener('click', e => {
    if (mode !== 'bugs' || !bg) return;
    const ln = e.target.closest('.st-bl');
    if (ln && !ln.disabled) {
      const d = bg.qs[bg.i], ok = +ln.dataset.ln === d.bug;
      if (ok) { bg.score++; const done = readJSON('bugs', {}); done[d.id] = 1; writeJSON('bugs', done); }
      miss('bug:' + d.id, ok);
      $$('.st-bl', body).forEach(b => { b.disabled = true; if (+b.dataset.ln === d.bug) b.classList.add('right'); else if (b === ln) b.classList.add('wrong'); });
      const r = $('.st-bres', body); r.hidden = false; r.className = 'st-bres qz-why ' + (ok ? 'ok' : 'no');
      r.innerHTML = `<b>${ok ? 'Right' : `Not quite: it is line ${d.bug}`}</b>${esc(d.why)}<span class="st-bfix">Fixed line</span><div><pre class="st-code"><code>${hlBy(d.lang, d.fix)}</code></pre></div>`;
      $('.st-sc', body).textContent = 'Score ' + bg.score;
      const nx = $('[data-bg="next"]', body); nx.hidden = false; nx.focus();
      return;
    }
    const b = e.target.closest('[data-bg]');
    if (b) { if (b.dataset.bg === 'next') { bg.i++; paintBug(); } else bugs(); const f = $('.st-bl, [data-bg]', body); if (f) f.focus(); }
  });

  /* --- old vs new: the same task in Web Forms / classic ASP and in ASP.NET Core --- */
  const PR = window.PAIRS || [];
  function compare(i = 0) {
    open('compare', 'Old vs new');
    if (!PR.length) { body.innerHTML = '<p class="st-note">No pairs loaded.</p>'; return; }
    i = (i + PR.length) % PR.length;
    const p = PR[i], sec = document.getElementById(p.sec);
    const side = (c, cls) => `<div class="st-cside ${cls}"><p class="st-clbl">${esc(c.label)}</p><div><pre class="st-code"><code>${hlBy(c.lang, c.code)}</code></pre></div></div>`;
    body.innerHTML = '<p class="st-note">The same everyday task written the old way and the modern way. Use it to read code you inherit, or to translate it.</p>' +
      `<div class="st-cnav"><select class="field st-csel" aria-label="Task">${PR.map((x, j) => `<option value="${j}"${j === i ? ' selected' : ''}>${esc(x.title)}</option>`).join('')}</select><button type="button" class="btn ghost" data-cp="prev">Previous</button><span class="st-fcn">${i + 1} / ${PR.length}</span><button type="button" class="btn ghost" data-cp="next">Next</button></div>` +
      `<div class="st-cmp">${side(p.old, 'old')}${side(p.neu, 'neu')}</div>` +
      `<p class="qz-why ok st-cwhy"><b>Why</b>${esc(p.why)}</p>` +
      (sec ? `<div class="st-acts"><span class="st-from">More in <a href="#${sec.id}" data-go="${sec.id}">${esc(chap(sec))}</a></span></div>` : '');
    cp = i;
    $('.st-csel', body).addEventListener('change', e => { compare(+e.target.value); $('.st-csel', body).focus(); });
  }
  let cp = 0;
  body.addEventListener('click', e => {
    if (mode !== 'compare') return;
    const b = e.target.closest('[data-cp]'); if (!b) return;
    const a = b.dataset.cp; compare(cp + (a === 'next' ? 1 : -1)); const f = $(`[data-cp="${a}"]`, body); if (f) f.focus();
  });

  /* --- flashcards: every glossary term, term on the front, definition on the back --- */
  let fc = null;
  function flash() {
    open('flash', 'Flashcards');
    fc = { order: TERMS.map((_, i) => i), i: 0, back: false };
    body.innerHTML = '<p class="st-note">Say the meaning out loud, then flip the card to check. Keys: space flips, arrows move.</p>' +
      '<button type="button" class="st-card" aria-live="polite"></button>' +
      '<div class="st-acts st-fc"><button type="button" class="btn ghost" data-fc="prev">Previous</button><span class="st-fcn"></span><button type="button" class="btn ghost" data-fc="shuffle">Shuffle</button><button type="button" class="btn" data-fc="next">Next</button></div>';
    paintCard();
  }
  function paintCard() {
    const t = TERMS[fc.order[fc.i]], card = $('.st-card', body);
    card.classList.toggle('back', fc.back);
    card.innerHTML = fc.back ? `<small>${esc(t[0])}</small><span>${esc(t[2])}</span>` : `<b>${esc(t[0])}</b><small>Click or press space to flip</small>`;
    $('.st-fcn', body).textContent = `${fc.i + 1} / ${fc.order.length}`;
  }
  function fcDo(a) {
    if (a === 'flip') fc.back = !fc.back;
    else if (a === 'next' || a === 'prev') { fc.i = (fc.i + (a === 'next' ? 1 : -1) + fc.order.length) % fc.order.length; fc.back = false; }
    else if (a === 'shuffle') { shuffle(fc.order); fc.i = 0; fc.back = false; }
    paintCard();
  }
  body.addEventListener('click', e => {
    if (mode !== 'flash') return;
    if (e.target.closest('.st-card')) return fcDo('flip');
    const b = e.target.closest('[data-fc]'); if (b) fcDo(b.dataset.fc);
  });
  document.addEventListener('keydown', e => {
    if (mode !== 'flash' || ov.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = { ArrowRight: 'next', ArrowLeft: 'prev', ' ': 'flip' }[e.key];
    if (!a || (e.key === ' ' && e.target.closest && e.target.closest('[data-fc]'))) return;
    e.preventDefault(); fcDo(a);
  });

  /* --- shared round engine: quiz, drill, bug and blank items in one run (fill the blank, mixed challenge, mistakes retry) --- */
  const BL = window.BLANKS || [];
  const KIND = { quiz: 'Quiz', drill: 'Predict the output', bug: 'Spot the bug', blank: 'Fill the blank' };
  function itemOf(key) {
    const c = key.indexOf(':'), kind = key.slice(0, c), id = key.slice(c + 1);
    if (kind === 'quiz') { const [sid, qi] = id.split(':'), q = QZ[sid] && QZ[sid][+qi]; return q && document.getElementById(sid) ? { ...q, kind, key, id, sec: sid } : null; }
    const src = { drill: DR, bug: BG, blank: BL }[kind], d = src && src.find(x => x.id === id);
    return d ? { ...d, kind, key } : null;
  }
  const fmt = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  let rn = null, tick = 0;
  function round(items, cfg) {
    clearInterval(tick);
    rn = { items: items.filter(Boolean), i: 0, score: 0, t0: Date.now(), cfg, over: false };
    open('round', cfg.title);
    paintRound();
    if (cfg.timed) tick = setInterval(() => {
      if (mode !== 'round' || !rn || rn.over) { clearInterval(tick); return; }
      const el = $('.st-time', body); if (el) el.textContent = fmt(Date.now() - rn.t0);
    }, 1000);
  }
  function paintRound() {
    const { items, i, score, cfg } = rn;
    if (!items.length) { body.innerHTML = `<div class="st-done"><p>${esc(cfg.empty || 'Nothing here yet.')}</p></div>`; return; }
    if (i >= items.length) { rn.over = true; clearInterval(tick); body.innerHTML = cfg.end(rn); const f = $('[data-ra]', body); if (f) f.focus(); return; }
    const it = items[i], sec = document.getElementById(it.sec);
    let mid;
    if (it.kind === 'quiz' || it.kind === 'drill') {
      it.order = it.order || shuffle(it.options.map((_, j) => j));
      mid = (it.kind === 'drill' ? `<div><pre class="st-code"><code>${hlBy(it.lang, it.code)}</code></pre></div>` : '') +
        `<fieldset class="qz-q"><legend>${esc(it.kind === 'drill' ? (it.q || 'What does this print?') : it.q)}</legend><div class="qz-opts">${it.order.map(j => `<button type="button" class="qz-opt" data-rj="${j}">${esc(it.options[j])}</button>`).join('')}</div></fieldset>`;
    } else if (it.kind === 'bug') {
      mid = `<p class="st-btask"><b>Meant to:</b> ${esc(it.title)}</p><div><ol class="st-bug" aria-label="Code lines: choose the wrong one">${it.code.split('\n').map((l, n) => `<li><button type="button" class="st-bl" data-rl="${n + 1}"><span class="st-bn">${n + 1}</span><code>${hlBy(it.lang, l) || ' '}</code></button></li>`).join('')}</ol></div>`;
    } else {
      const at = it.code.indexOf('___'), a = it.code.slice(0, at), b = it.code.slice(at + 3);
      const w = Math.max(6, ...it.answers.map(x => x.length + 1));
      mid = `<p class="st-btask"><b>Meant to:</b> ${esc(it.title)}</p><div><pre class="st-code st-blank"><code>${hlBy(it.lang, a)}<input class="st-bin" type="text" size="${w}" aria-label="Missing word" autocomplete="off" autocapitalize="off" spellcheck="false">${hlBy(it.lang, b)}</code></pre></div>` +
        `<div class="st-acts"><button type="button" class="btn" data-rb="check">Check</button><button type="button" class="btn ghost" data-rb="hint">Hint</button><span class="st-note st-hint" hidden>${esc(it.hint || '')}</span></div>`;
    }
    body.innerHTML = (i === 0 && cfg.note ? `<p class="st-note">${esc(cfg.note)}</p>` : '') +
      `<div class="st-prog"><span>${esc(KIND[it.kind])} · ${i + 1} of ${items.length}</span>${cfg.timed ? `<span class="st-time">${fmt(Date.now() - rn.t0)}</span>` : ''}<span class="st-sc">Score ${score}</span></div>` +
      mid + '<div class="st-bres" hidden></div>' +
      `<div class="st-acts">${sec ? `<span class="st-from">From <a href="#${sec.id}" data-go="${sec.id}">${esc(chap(sec))}</a></span>` : ''}<button type="button" class="btn" data-rn hidden>${i + 1 < items.length ? 'Next' : 'See score'}</button></div>`;
    const inp = $('.st-bin', body); if (inp) inp.focus();
  }
  function settle(ok, pre = '', post = '') {
    const it = rn.items[rn.i];
    if (ok) rn.score++;
    if (it.kind === 'quiz') document.dispatchEvent(new CustomEvent('dfg:answer', { detail: { key: it.id, ok } }));
    else {
      miss(it.key, ok);
      if (ok) { const k = { drill: 'drills', bug: 'bugs', blank: 'blanks' }[it.kind], done = readJSON(k, {}); done[it.id] = 1; writeJSON(k, done); }
    }
    const r = $('.st-bres', body); r.hidden = false; r.className = 'st-bres qz-why ' + (ok ? 'ok' : 'no');
    r.innerHTML = `<b>${ok ? 'Right' : 'Not quite'}</b>${pre}${esc(it.why)}${post}`;
    if (rn.cfg.onSettle) rn.cfg.onSettle(ok);
    $('.st-sc', body).textContent = 'Score ' + rn.score;
    const nx = $('[data-rn]', body); nx.hidden = false; nx.focus();
  }
  function checkBlank() {
    const it = rn.items[rn.i], inp = $('.st-bin', body);
    if (!inp || inp.disabled) return;
    const v = inp.value.trim().replace(/;$/, '');
    if (!v) { inp.focus(); return; }
    const norm = s => it.lang === 'vb' || it.lang === 'sql' ? s.toLowerCase() : s;
    const ok = it.answers.some(a => norm(a) === norm(v));
    inp.disabled = true; inp.classList.add(ok ? 'right' : 'wrong');
    $$('[data-rb]', body).forEach(b => { b.disabled = true; });
    settle(ok, ok ? '' : `The missing word is <code>${esc(it.answers[0])}</code>. `);
  }
  body.addEventListener('click', e => {
    if (mode !== 'round' || !rn) return;
    if (e.target.closest('[data-ra]')) { rn.cfg.again(); return; }
    if (rn.over) return;
    const it = rn.items[rn.i];
    const o = e.target.closest('[data-rj]');
    if (o && !o.disabled) {
      const ok = +o.dataset.rj === it.answer;
      $$('[data-rj]', body).forEach(b => { b.disabled = true; if (+b.dataset.rj === it.answer) b.classList.add('right'); else if (b === o) b.classList.add('wrong'); });
      settle(ok); return;
    }
    const l = e.target.closest('[data-rl]');
    if (l && !l.disabled) {
      const ok = +l.dataset.rl === it.bug;
      $$('[data-rl]', body).forEach(b => { b.disabled = true; if (+b.dataset.rl === it.bug) b.classList.add('right'); else if (b === l) b.classList.add('wrong'); });
      settle(ok, ok ? '' : `It is line ${it.bug}. `, `<span class="st-bfix">Fixed line</span><div><pre class="st-code"><code>${hlBy(it.lang, it.fix)}</code></pre></div>`); return;
    }
    const b = e.target.closest('[data-rb]');
    if (b && !b.disabled) { if (b.dataset.rb === 'hint') { $('.st-hint', body).hidden = false; b.disabled = true; const inp = $('.st-bin', body); if (inp) inp.focus(); } else checkBlank(); return; }
    if (e.target.closest('[data-rn]')) {
      rn.i++; paintRound();
      if (!$('.st-bin', body)) { const f = $('[data-rj], [data-rl], [data-ra]', body); if (f) f.focus(); }
    }
  });
  body.addEventListener('keydown', e => {
    if (mode === 'round' && e.key === 'Enter' && e.target.classList && e.target.classList.contains('st-bin')) { e.preventDefault(); checkBlank(); }
  });

  /* --- fill the blank: type the one missing word --- */
  function blanks() {
    const done = readJSON('blanks', {});
    const items = [...shuffle(BL.filter(d => !done[d.id])), ...shuffle(BL.filter(d => done[d.id]))].slice(0, 8).map(d => itemOf('blank:' + d.id));
    round(items, {
      title: 'Fill the blank', empty: 'No blanks loaded.',
      note: `${BL.filter(d => done[d.id]).length} of ${BL.length} solved so far. Type the one missing word and press Enter. Unsolved ones come first.`,
      end: r => `<div class="st-done"><span class="stat">Score <b>${r.score} / ${r.items.length}</b></span><p class="st-note">${BL.filter(d => readJSON('blanks', {})[d.id]).length} of ${BL.length} solved. A new round starts with the ones still unsolved.</p><div class="st-acts"><button type="button" class="btn" data-ra>New round</button></div></div>`,
      again: blanks
    });
  }

  /* --- mixed challenge: ten items from every kind, against the clock --- */
  function mixed() {
    const pick = (a, n) => shuffle(a.slice()).slice(0, n);
    const quizKeys = Object.keys(QZ).filter(s => document.getElementById(s)).flatMap(s => QZ[s].map((_, i) => `quiz:${s}:${i}`));
    const items = shuffle([...pick(quizKeys, 4), ...pick(DR.map(d => 'drill:' + d.id), 2), ...pick(BG.map(d => 'bug:' + d.id), 2), ...pick(BL.map(d => 'blank:' + d.id), 2)]).map(itemOf);
    const best = readJSON('best', null);
    round(items, {
      title: 'Mixed challenge', timed: true, empty: 'Nothing to mix yet.',
      note: `Ten items from quizzes, predict the output, spot the bug and fill the blank, against the clock. ${best ? `Your best: ${best.score} / ${best.of} in ${fmt(best.ms)}.` : 'No best score yet.'}`,
      end: r => {
        const ms = Date.now() - r.t0, b = readJSON('best', null), n = r.items.length;
        const better = !b || r.score > b.score || (r.score === b.score && ms < b.ms);
        if (better) writeJSON('best', { score: r.score, of: n, ms });
        return `<div class="st-done"><span class="stat">Score <b>${r.score} / ${n}</b></span> <span class="stat">Time <b>${fmt(ms)}</b></span><p class="st-note">${better ? 'A new best for this browser.' : `Your best is ${b.score} / ${b.of} in ${fmt(b.ms)}.`} Anything you got wrong is now in My mistakes.</p><div class="st-acts"><button type="button" class="btn" data-ra>Try again</button></div></div>`;
      },
      again: mixed
    });
  }

  /* --- my mistakes: everything answered wrong and not yet answered right --- */
  function miss(key, ok) {
    const m = readJSON('miss', {});
    if (ok) delete m[key]; else m[key] = Date.now();
    writeJSON('miss', m); paintMiss();
  }
  const missKeys = () => Object.keys(readJSON('miss', {})).filter(k => itemOf(k));
  document.addEventListener('dfg:answer', e => { const { key, ok } = e.detail || {}; if (key) miss('quiz:' + key, ok); });
  function mistakes() {
    open('mistakes', 'My mistakes');
    const items = missKeys().map(itemOf);
    if (!items.length) {
      body.innerHTML = '<div class="st-done"><p>No mistakes on record.</p><p class="st-note">Anything you answer wrong in a chapter quiz, the review, predict the output, spot the bug, fill the blank or the mixed challenge lands here. Get it right later and it drops off.</p></div>';
      return;
    }
    const label = it => it.kind === 'quiz' ? it.q : it.kind === 'drill' ? (it.code.split('\n').find(l => l.trim()) || '') : it.title;
    const groups = secs.map(s => [s, items.filter(it => it.sec === s.id)]).filter(([, g]) => g.length);
    body.innerHTML = `<p class="st-note">${plural(items.length, 'item')} answered wrong and not got right since. Each one you get right in a retry drops off the list.</p>` +
      `<div class="st-acts"><button type="button" class="btn" data-mm>Retry ${items.length > 10 ? '10 of them' : items.length === 1 ? 'it' : 'them'}</button></div>` +
      groups.map(([s, g]) => `<section><h3 class="st-h">${esc(chap(s))}</h3><ul class="st-mml">${g.map(it => `<li><span class="pill">${esc(KIND[it.kind])}</span> ${esc(label(it))}</li>`).join('')}</ul></section>`).join('');
  }
  function retry() {
    round(shuffle(missKeys()).slice(0, 10).map(itemOf), {
      title: 'My mistakes', note: 'Get one right and it drops off your list.',
      end: r => `<div class="st-done"><span class="stat">Score <b>${r.score} / ${r.items.length}</b></span><p class="st-note">${plural(missKeys().length, 'mistake')} left on your list.</p><div class="st-acts"><button type="button" class="btn" data-ra>Back to the list</button></div></div>`,
      again: mistakes
    });
  }
  body.addEventListener('click', e => { if (mode === 'mistakes' && e.target.closest('[data-mm]')) { retry(); } });
  const mmBadge = $('.st-mm', row);
  function paintMiss() { const n = missKeys().length; mmBadge.hidden = !n; mmBadge.textContent = n; }
  // first visit after this feature: chapter quiz answers that were wrong seed the list
  if (localStorage.getItem('dfg.miss') === null) {
    const seed = {};
    Object.entries(readJSON('quiz', {})).forEach(([k, a]) => { const [s, i] = k.split(':'), q = QZ[s] && QZ[s][+i]; if (q && a !== q.answer) seed['quiz:' + k] = Date.now(); });
    writeJSON('miss', seed);
  }
  document.addEventListener('dfg:due', paintMiss);
  document.addEventListener('dfg:restore', paintMiss);
  paintMiss();

  /* --- term match: pair six glossary terms with their definitions --- */
  let tm = null;
  function match() {
    open('match', 'Term match');
    const pick = shuffle(TERMS.map((_, i) => i)).slice(0, 6);
    tm = { pick, sel: null, done: 0, wrong: 0 };
    body.innerHTML = '<p class="st-note">Pick a term, then the definition that matches it (or the other way round).</p>' +
      `<div class="st-prog"><span class="st-mtp">0 of ${pick.length} matched</span><span class="st-sc">Wrong tries 0</span></div>` +
      `<div class="st-mt-terms">${pick.map(i => `<button type="button" class="st-mtb" data-mi="${i}" aria-pressed="false">${esc(TERMS[i][0])}</button>`).join('')}</div>` +
      `<ol class="st-mt-defs">${shuffle(pick.slice()).map(i => `<li><button type="button" class="st-mdb" data-mi="${i}" aria-pressed="false">${esc(TERMS[i][2])}</button></li>`).join('')}</ol><div class="st-mtend"></div>`;
  }
  body.addEventListener('click', e => {
    if (mode !== 'match' || !tm) return;
    if (e.target.closest('[data-mtag]')) { match(); const f = $('.st-mtb', body); if (f) f.focus(); return; }
    const b = e.target.closest('[data-mi]'); if (!b || b.disabled) return;
    const isTerm = b.classList.contains('st-mtb');
    if (!tm.sel || tm.sel.classList.contains('st-mtb') === isTerm) {
      $$('[data-mi]', body).forEach(x => { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('sel'); b.setAttribute('aria-pressed', 'true'); tm.sel = b; return;
    }
    const other = tm.sel; tm.sel = null;
    [b, other].forEach(x => { x.classList.remove('sel'); x.setAttribute('aria-pressed', 'false'); });
    if (b.dataset.mi === other.dataset.mi) { tm.done++; [b, other].forEach(x => { x.classList.add('right'); x.disabled = true; }); }
    else { tm.wrong++; [b, other].forEach(x => { x.classList.add('wrong'); setTimeout(() => x.classList.remove('wrong'), 700); }); }
    $('.st-mtp', body).textContent = `${tm.done} of ${tm.pick.length} matched`;
    $('.st-sc', body).textContent = 'Wrong tries ' + tm.wrong;
    if (tm.done === tm.pick.length) {
      $('.st-mtend', body).innerHTML = `<div class="st-done"><span class="stat">All ${tm.pick.length} matched with <b>${tm.wrong}</b> wrong ${tm.wrong === 1 ? 'try' : 'tries'}</span><div class="st-acts"><button type="button" class="btn" data-mtag>New round</button></div></div>`;
      $('[data-mtag]', body).focus();
    }
  });

  /* --- notes list for the saved panel --- */
  function notesHtml() {
    const ns = readJSON('notes', {});
    const items = secs.flatMap(s => $$('.tip', s).filter(t => ns[t.id]).map(t => [s, t]));
    return `<h3 class="st-h st-nh">Your notes <small>${plural(items.length, 'note')}</small></h3>` + (items.length ? '<div class="st-acts"><button type="button" class="btn ghost" data-nx>Export notes as Markdown</button></div>' : '') + (items.length
      ? `<ul class="st-svl">${items.map(([s, t]) => { const h = $('h3', t); return `<li><div class="st-svh"><a href="#${t.id}" data-tip="${t.id}">${esc(h ? titleOf(h) : chap(s))}</a><span class="st-tlc">${esc(chap(s))}</span></div><p class="st-note st-ntext">${esc(ns[t.id])}</p></li>`; }).join('')}</ul>`
      : '<p class="st-note">No notes yet. Click <b>✎ Note</b> next to a tip title, or press <kbd>n</kbd> while reading it.</p>');
  }

  /* --- chapter exam: every quiz, drill, bug and blank item of one chapter; 80% passes --- */
  const sectionOf = id => secs.find(s => s.id === id);
  function examKeys(sid) {
    return [...(QZ[sid] || []).map((_, i) => `quiz:${sid}:${i}`), ...DR.filter(d => d.sec === sid).map(d => 'drill:' + d.id),
      ...BG.filter(d => d.sec === sid).map(d => 'bug:' + d.id), ...BL.filter(d => d.sec === sid).map(d => 'blank:' + d.id)];
  }
  function exam(pick) {
    if (pick) {
      const s = sectionOf(pick), keys = shuffle(examKeys(pick)).slice(0, 10);
      round(keys.map(itemOf), {
        title: 'Exam: ' + chap(s), empty: 'This chapter has nothing to test yet.',
        note: `${plural(keys.length, 'question')} from this chapter. Get 80% or more to pass and put a ✓ on its progress map tile.`,
        end: r => {
          const n = r.items.length, pass = r.score / n >= 0.8, ex = readJSON('exam', {});
          if (pass && (!ex[pick] || r.score / n >= ex[pick].score / ex[pick].of)) { ex[pick] = { score: r.score, of: n, at: Date.now() }; writeJSON('exam', ex); }
          return `<div class="st-done"><span class="stat">Score <b>${r.score} / ${n}</b></span> <span class="pill ${pass ? 'good' : 'bad'}">${pass ? 'Passed ✓' : 'Not yet: 80% needed'}</span><p class="st-note">${pass ? 'The ✓ now shows on this chapter in the progress map.' : 'Anything you got wrong is in My mistakes. Reread the chapter and try again.'}</p><div class="st-acts"><button type="button" class="btn" data-ra>Pick another chapter</button></div></div>`;
        },
        again: () => exam()
      });
      return;
    }
    open('exam', 'Chapter exam');
    const ex = readJSON('exam', {}), cur = readJSON('recent', [])[0], curSec = cur && document.getElementById(cur) ? document.getElementById(cur).closest('.sec').id : secs[0].id;
    body.innerHTML = `<p class="st-note">Every question this guide has for one chapter (quiz, predict the output, spot the bug, fill the blank), up to 10, in random order. Passed so far: <b>${Object.keys(ex).filter(id => sectionOf(id)).length} / ${secs.length}</b>.</p>` +
      `<div class="st-acts"><label class="st-exl">Chapter <select class="field st-exs">${secs.map(s => `<option value="${s.id}"${s.id === curSec ? ' selected' : ''}>${esc(chap(s))}${ex[s.id] ? ' ✓' : ''} (${examKeys(s.id).length > 10 ? 10 : examKeys(s.id).length})</option>`).join('')}</select></label><button type="button" class="btn" data-exgo>Start exam</button></div>`;
  }
  body.addEventListener('click', e => { if (mode === 'exam' && e.target.closest('[data-exgo]')) exam($('.st-exs', body).value); });

  /* --- daily challenge: the same item for everyone on a given day, with a streak --- */
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function dailyItem() {
    const all = [...secs.flatMap(s => (QZ[s.id] || []).map((_, i) => `quiz:${s.id}:${i}`)), ...DR.map(d => 'drill:' + d.id), ...BG.map(d => 'bug:' + d.id), ...BL.map(d => 'blank:' + d.id)];
    const n = new Date(), day = Math.floor(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5);
    return all.length ? itemOf(all[(day * 2654435761 >>> 0) % all.length]) : null;
  }
  function daily() {
    const dl = readJSON('daily', { last: '', streak: 0 }), today = dayKey();
    const y = new Date(); y.setDate(y.getDate() - 1);
    const streakNow = dl.last === today || dl.last === dayKey(y) ? dl.streak : 0;
    round([dailyItem()], {
      title: 'Daily challenge', empty: 'Nothing to pick from yet.',
      note: dl.last === today ? `Done for today (${dl.ok ? 'right' : 'wrong'}). Streak: ${plural(streakNow, 'day')}. You can try it again; the streak only counts the first go.` : `One item a day, the same for everyone. Streak: ${plural(streakNow, 'day')}.`,
      onSettle: ok => {
        const d = readJSON('daily', { last: '', streak: 0 }); if (d.last === today) return;
        writeJSON('daily', { last: today, streak: (d.last === dayKey(y) ? d.streak : 0) + 1, ok }); paintDaily();
      },
      end: () => { const d = readJSON('daily', {}); return `<div class="st-done"><span class="stat">Streak <b>${plural(d.streak || 0, 'day')}</b></span><p class="st-note">A new item appears tomorrow. Answering, right or wrong, keeps the streak going.</p></div>`; },
      again: daily
    });
  }
  const dyBadge = $('.st-dy', row);
  function paintDaily() { const d = readJSON('daily', {}); const done = d.last === dayKey(); dyBadge.hidden = done; dyBadge.textContent = '1'; }
  paintDaily();

  /* --- continue where you left off: remembers the last 5 tips read --- */
  let rcT = 0;
  addEventListener('scroll', () => {
    clearTimeout(rcT);
    rcT = setTimeout(() => {
      if (!ov.hidden || scrollY < 200) return;
      const line = innerHeight * 0.35;
      const t = $$('main .tip').find(x => { if (x.offsetParent === null) return false; const r = x.getBoundingClientRect(); return r.top <= line && r.bottom > line; });
      if (!t) return;
      const rc = readJSON('recent', []); if (rc[0] === t.id) return;
      writeJSON('recent', [t.id, ...rc.filter(x => x !== t.id)].slice(0, 5));
    }, 600);
  }, { passive: true });
  const tipTitle = id => { const t = document.getElementById(id), h = t && $('h3', t); return h ? titleOf(h) : ''; };
  function recent() {
    open('recent', 'Recently read');
    const rc = readJSON('recent', []).filter(id => document.getElementById(id));
    body.innerHTML = rc.length ? `<p class="st-note">The last tips you stopped on, newest first.</p><ul class="st-svl">${rc.map(id => `<li><div class="st-svh"><a href="#${id}" data-tip="${id}">${esc(tipTitle(id))}</a><span class="st-tlc">${esc(chap(document.getElementById(id).closest('.sec')))}</span></div></li>`).join('')}</ul>`
      : '<div class="st-done"><p>Nothing yet.</p><p class="st-note">Scroll through a chapter and the tips you stop on show up here.</p></div>';
  }
  {
    const rc = readJSON('recent', []).filter(id => document.getElementById(id));
    if (rc.length && !location.hash) {
      row.insertAdjacentHTML('afterbegin', `<button type="button" class="pill st-cont" title="Go back to the last tip you read">↩ Continue: ${esc(tipTitle(rc[0]))}</button>`);
      $('.st-cont', row).addEventListener('click', e => { e.stopPropagation(); const t = reveal(document.getElementById(rc[0])); t.classList.add('flash'); });
    }
  }

  /* --- interview mode: explain a tip out loud, then compare with its Why --- */
  let iv = null;
  function interview() {
    open('interview', 'Interview mode');
    const learned = new Set(readJSON('learned', []));
    const studied = secs.filter(s => $$('.tip', s).some(t => learned.has(t.id)));
    const pool = (studied.length ? studied : secs).flatMap(s => $$('.tip', s).filter(t => $('h3', t) && ($('p.why', t) || $('.wy', t))));
    iv = { items: shuffle(pool).slice(0, 8), i: 0, ok: 0, from: studied.length ? 'chapters you have studied' : 'the whole guide' };
    paintIv();
  }
  function paintIv() {
    const { items, i } = iv;
    if (i >= items.length) { body.innerHTML = `<div class="st-done"><span class="stat">You knew <b>${iv.ok} / ${items.length}</b></span><p class="st-note">Explaining out loud is the fastest way to find what you only half know. Save the ones you missed with ☆ to read again.</p><div class="st-acts"><button type="button" class="btn" data-iva>New round</button></div></div>`; return; }
    const t = items[i], s = t.closest('.sec'), w = ($('p.why', t) || $('.wy', t)).textContent.replace(/^\s*Why\s*/, '').replace(/\s+/g, ' ').trim();
    body.innerHTML = (i === 0 ? `<p class="st-note">Questions from ${iv.from}. Answer out loud or in your head, as if in an interview, then reveal the guide's answer and mark yourself honestly.</p>` : '') +
      `<div class="st-prog"><span>Question ${i + 1} of ${items.length}</span><span class="st-sc">Knew ${iv.ok}</span></div>` +
      `<p class="st-ivq">Explain: <b>${esc(titleOf($('h3', t)))}</b>. What goes wrong if you ignore it?</p>` +
      `<div class="st-acts"><button type="button" class="btn" data-ivr>Show the answer</button></div>` +
      `<div class="st-iva" hidden><p class="qz-why">${esc(w)}</p><div class="st-acts"><span class="st-from">From <a href="#${t.id}" data-tip="${t.id}">${esc(chap(s))}</a></span><button type="button" class="btn" data-ivk="1">I knew it</button><button type="button" class="btn ghost" data-ivk="0">Not really</button><button type="button" class="btn ghost" data-ivs>☆ Save tip</button></div></div>`;
    $('[data-ivr]', body).focus();
  }
  body.addEventListener('click', e => {
    if (mode !== 'interview' || !iv) return;
    if (e.target.closest('[data-iva]')) { interview(); return; }
    if (e.target.closest('[data-ivr]')) { $('.st-iva', body).hidden = false; e.target.closest('[data-ivr]').disabled = true; $('[data-ivk="1"]', body).focus(); return; }
    const sv = e.target.closest('[data-ivs]');
    if (sv) { const sb = $('.tt-star', iv.items[iv.i]); if (sb && sb.getAttribute('aria-pressed') !== 'true') sb.click(); sv.textContent = '★ Saved'; sv.disabled = true; return; }
    const k = e.target.closest('[data-ivk]'); if (!k) return;
    if (k.dataset.ivk === '1') iv.ok++;
    iv.i++; paintIv();
  });

  /* --- which is cheaper: two versions of the same job; pick the one that does less work --- */
  const FX = window.FAST || [];
  let fx = null;
  function fast() {
    open('fast', 'Which is cheaper?');
    const done = readJSON('fast', {});
    fx = { order: [...shuffle(FX.filter(d => !done[d.id])), ...shuffle(FX.filter(d => done[d.id]))], i: 0, score: 0 };
    paintFast();
  }
  function paintFast() {
    const done = readJSON('fast', {});
    if (!FX.length) { body.innerHTML = '<div class="st-done"><p>No pairs loaded.</p></div>'; return; }
    if (fx.i >= fx.order.length) { body.innerHTML = `<div class="st-done"><span class="stat">Score <b>${fx.score} / ${fx.order.length}</b></span><div class="st-acts"><button type="button" class="btn" data-fxa>Start again</button></div></div>`; return; }
    const d = fx.order[fx.i], s = sectionOf(d.sec);
    body.innerHTML = (fx.i === 0 ? `<p class="st-note">${Object.keys(done).filter(id => FX.some(x => x.id === id)).length} of ${FX.length} solved. Both versions give the same result. Pick the one that does less work (time, memory or round trips) when it runs often or on lots of data.</p>` : '') +
      `<div class="st-prog"><span>Pair ${fx.i + 1} of ${fx.order.length}</span><span class="st-sc">Score ${fx.score}</span></div><p class="st-btask"><b>Job:</b> ${esc(d.title)}</p>` +
      `<div class="st-fx">${['a', 'b'].map(k => `<div class="st-fxc" data-fxc="${k}"><span class="pill">${k.toUpperCase()}</span><div><pre class="st-code"><code>${hlBy(d.lang, d[k])}</code></pre></div><button type="button" class="btn ghost" data-fxp="${k}">${k.toUpperCase()} is cheaper</button></div>`).join('')}</div>` +
      '<div class="st-bres" hidden></div>' +
      `<div class="st-acts">${s ? `<span class="st-from">From <a href="#${s.id}" data-go="${s.id}">${esc(chap(s))}</a></span>` : ''}<button type="button" class="btn" data-fxn hidden>${fx.i + 1 < fx.order.length ? 'Next pair' : 'See score'}</button></div>`;
  }
  body.addEventListener('click', e => {
    if (mode !== 'fast' || !fx) return;
    if (e.target.closest('[data-fxa]')) { fast(); return; }
    if (e.target.closest('[data-fxn]')) { fx.i++; paintFast(); const f = $('[data-fxp], [data-fxa]', body); if (f) f.focus(); return; }
    const p = e.target.closest('[data-fxp]'); if (!p || p.disabled) return;
    const d = fx.order[fx.i], ok = p.dataset.fxp === d.answer;
    if (ok) { fx.score++; const done = readJSON('fast', {}); done[d.id] = 1; writeJSON('fast', done); }
    $$('[data-fxp]', body).forEach(b => { b.disabled = true; });
    $$('[data-fxc]', body).forEach(c => c.classList.add(c.dataset.fxc === d.answer ? 'right' : 'wrong'));
    const r = $('.st-bres', body); r.hidden = false; r.className = 'st-bres qz-why ' + (ok ? 'ok' : 'no');
    r.innerHTML = `<b>${ok ? 'Right' : 'Not quite'}</b> ${d.answer.toUpperCase()} is cheaper. ${esc(d.why)}`;
    $('.st-sc', body).textContent = 'Score ' + fx.score;
    const nx = $('[data-fxn]', body); nx.hidden = false; nx.focus();
  });

  /* --- export notes as Markdown (artifact pages cannot download files, so copy instead) --- */
  function notesMd() {
    const ns = readJSON('notes', {});
    const parts = secs.map(s => [s, $$('.tip', s).filter(t => ns[t.id])]).filter(([, ts]) => ts.length)
      .map(([s, ts]) => `## ${chap(s)}\n\n` + ts.map(t => `### ${tipTitle(t.id)}\n\n${ns[t.id]}\n`).join('\n'));
    return parts.length ? `# .NET Field Guide notes\n\nExported ${dayKey()}.\n\n${parts.join('\n')}` : '';
  }
  body.addEventListener('click', async e => {
    if (mode !== 'saved') return;
    if (e.target.closest('[data-nx]')) {
      const md = notesMd(); if (!md) return;
      let w = $('.st-nxw', body);
      if (!w) { e.target.closest('[data-nx]').insertAdjacentHTML('afterend', '<div class="st-nxw"><textarea class="field st-ta" rows="8" readonly aria-label="Your notes as Markdown"></textarea><div class="st-acts"><button type="button" class="btn" data-nxc>Copy</button><span class="st-note st-nxm" aria-live="polite"></span></div></div>'); w = $('.st-nxw', body); }
      $('textarea', w).value = md; return;
    }
    if (e.target.closest('[data-nxc]')) {
      const ta = $('.st-nxw textarea', body), m = $('.st-nxm', body);
      try { await navigator.clipboard.writeText(ta.value); m.textContent = 'Copied. Paste it into OneNote, a wiki or a .md file.'; }
      catch (err) { ta.select(); m.textContent = 'Selected. Press Ctrl+C to copy.'; }
    }
  });

  /* --- code lab: edit the code until every check passes; checks are regexes, so they test the idea, not exact text --- */
  const LB = window.LABS || [];
  let lb = { track: 'fix', lang: 'all', cur: null, hint: 0 }, lbT = 0;
  const LANG = { cs: 'C#', sql: 'SQL', vb: 'VB' };
  const labRx = c => { try { return new RegExp(c.re, c.flags || ''); } catch (e) { return null; } };
  const labRun = (d, src) => [...d.must.map(c => ({ c, ok: !!labRx(c) && labRx(c).test(src) })), ...(d.mustNot || []).map(c => ({ c, ok: !labRx(c) || !labRx(c).test(src) }))];
  const TRACK = { fix: 'Fix it', speed: 'Make it faster' };
  function lab() { open('lab', 'Code lab'); paintLabList(); }
  function paintLabList() {
    lb.cur = null;
    const inTrack = LB.filter(d => d.track === lb.track), langs = [...new Set(inTrack.map(d => d.lang))];
    if (lb.lang !== 'all' && !langs.includes(lb.lang)) lb.lang = 'all';
    const done = readJSON('labs', {}), items = inTrack.filter(d => lb.lang === 'all' || d.lang === lb.lang);
    body.innerHTML = `<p class="st-note">Edit the code, then press Check (or <kbd>Ctrl</kbd>+<kbd>Enter</kbd>). The checks look for the idea, not exact text, so your own names and layout are fine. Your edits are kept in this browser. ${LB.filter(d => done[d.id]).length} of ${LB.length} solved.</p>` +
      `<div class="st-acts" role="group" aria-label="Track">${Object.entries(TRACK).map(([k, t]) => `<button type="button" class="btn${lb.track === k ? '' : ' ghost'}" data-lbt="${k}" aria-pressed="${lb.track === k}">${t} (${LB.filter(d => d.track === k).length})</button>`).join('')}</div>` +
      (langs.length > 1 ? `<div class="st-acts st-lblang" role="group" aria-label="Language">${['all', ...langs].map(l => `<button type="button" class="pill${lb.lang === l ? ' on' : ''}" data-lbl="${l}" aria-pressed="${lb.lang === l}">${l === 'all' ? 'All' : LANG[l] || l} (${l === 'all' ? inTrack.length : inTrack.filter(d => d.lang === l).length})</button>`).join('')}</div>` : '') +
      (items.length ? `<ul class="st-svl">${items.map(d => { const s = sectionOf(d.sec); return `<li><div class="st-svh"><button type="button" class="st-lbo" data-lbo="${d.id}">${esc(d.title)}</button>${done[d.id] ? ' <span class="pill good">solved</span>' : ''}${s ? `<span class="st-tlc">${esc(chap(s))}</span>` : ''}</div></li>`; }).join('')}</ul>` : '<div class="st-done"><p>No labs loaded.</p></div>');
  }
  function paintLab(id) {
    const d = LB.find(x => x.id === id); if (!d) return;
    lb.cur = d; lb.hint = 0;
    const draft = readJSON('labdraft', {})[d.id], s = sectionOf(d.sec);
    body.innerHTML = `<div class="st-acts"><button type="button" class="btn ghost" data-lbback>← ${TRACK[d.track]} labs</button></div>` +
      `<p class="st-btask"><b>${d.track === 'fix' ? 'Meant to' : 'Job'}:</b> ${esc(d.title)}</p><p class="st-note">${esc(d.task)}</p>` +
      `<textarea class="field st-lbed" rows="${Math.min(20, d.code.split('\n').length + 2)}" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Code to edit">${esc(draft ?? d.code)}</textarea>` +
      `<div class="st-acts"><button type="button" class="btn" data-lbc>Check</button><button type="button" class="btn ghost" data-lbh${d.hints && d.hints.length ? '' : ' hidden'}>Hint</button><button type="button" class="btn ghost" data-lbr>Reset code</button><button type="button" class="btn ghost" data-lbs>Show answer</button>${s ? `<span class="st-from">From <a href="#${s.id}" data-go="${s.id}">${esc(chap(s))}</a></span>` : ''}</div>` +
      '<div class="st-lbh"></div><div class="st-lbout" aria-live="polite"></div>';
    $('.st-lbed', body).focus();
  }
  // line diff of the learner's code against the model answer; spacing is ignored
  function labDiff(a, b) {
    const A = a.replace(/\s+$/, '').split('\n').slice(0, 200), B = b.replace(/\s+$/, '').split('\n').slice(0, 200);
    const k = s => s.trim().replace(/\s+/g, ' '), n = A.length, m = B.length;
    const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = k(A[i]) === k(B[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && k(A[i]) === k(B[j])) { out.push([' ', B[j]]); i++; j++; }
      else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) out.push(['-', A[i++]]);
      else out.push(['+', B[j++]]);
    }
    return out;
  }
  function labDiffHtml(d, src) {
    if (!src || src === d.code) return '';
    const rows = labDiff(src, d.solution), same = rows.every(r => r[0] === ' ');
    return '<details class="st-lbdiff"><summary>Compare your code with the model answer</summary>' + (same
      ? '<p class="st-note">Yours matches it line for line (spacing aside).</p>'
      : `<p class="st-note">− lines are only in yours, + lines only in the model answer; spacing is ignored. A different answer can be just as right if every check passes.</p><pre class="st-code st-dfp" aria-label="Line differences"><code>${rows.map(([t, l]) => `<span class="${t === '+' ? 'da' : t === '-' ? 'dr' : 'ds'}">${t === ' ' ? ' ' : t === '-' ? '−' : '+'} ${esc(l) || ' '}</span>`).join('')}</code></pre>`) + '</details>';
  }
  const labAnswer = (d, head) => `<div class="st-bres qz-why ${head ? 'ok' : ''}">${head ? `<b>${esc(head)}</b> ` : ''}${esc(d.why)}</div><span class="st-bfix">One way to write it</span><div><pre class="st-code"><code>${hlBy(d.lang, d.solution)}</code></pre></div>`;
  function labCheck() {
    const d = lb.cur, src = $('.st-lbed', body).value, res = labRun(d, src), bad = res.filter(r => !r.ok), out = $('.st-lbout', body);
    if (!bad.length) {
      const done = readJSON('labs', {}); done[d.id] = 1; writeJSON('labs', done);
      out.innerHTML = `<p class="st-lbsum ok">All ${res.length} checks pass.</p>` + labAnswer(d, d.track === 'fix' ? 'Fixed.' : 'Faster.') + labDiffHtml(d, src) +
        `<div class="st-acts">${(() => { const nx = LB.filter(x => x.track === d.track && !readJSON('labs', {})[x.id])[0]; return nx ? `<button type="button" class="btn" data-lbo="${nx.id}">Next lab</button>` : '<button type="button" class="btn" data-lbback>Back to the list</button>'; })()}</div>`;
      const f = $('[data-lbo], [data-lbback]', out); if (f) f.focus();
      return;
    }
    out.innerHTML = `<p class="st-lbsum">${res.length - bad.length} of ${res.length} checks pass. Still to do:</p><ul class="st-lbres">${bad.map(r => `<li>${esc(r.c.msg)}</li>`).join('')}</ul>`;
  }
  body.addEventListener('click', e => {
    if (mode !== 'lab') return;
    const t = e.target.closest('[data-lbt]'); if (t) { lb.track = t.dataset.lbt; paintLabList(); $(`[data-lbt="${lb.track}"]`, body).focus(); return; }
    const lg = e.target.closest('[data-lbl]'); if (lg) { lb.lang = lg.dataset.lbl; paintLabList(); $(`[data-lbl="${lb.lang}"]`, body).focus(); return; }
    const o = e.target.closest('[data-lbo]'); if (o) { paintLab(o.dataset.lbo); return; }
    if (e.target.closest('[data-lbback]')) { const id = lb.cur && lb.cur.id; paintLabList(); const b = id && $(`[data-lbo="${id}"]`, body); if (b) b.focus(); return; }
    if (!lb.cur) return;
    const d = lb.cur, ed = $('.st-lbed', body);
    if (e.target.closest('[data-lbc]')) { labCheck(); return; }
    const h = e.target.closest('[data-lbh]');
    if (h) { $('.st-lbh', body).insertAdjacentHTML('beforeend', `<p class="st-note">Hint ${lb.hint + 1}: ${esc(d.hints[lb.hint])}</p>`); lb.hint++; if (lb.hint >= d.hints.length) h.disabled = true; ed.focus(); return; }
    if (e.target.closest('[data-lbr]')) { ed.value = d.code; const dr = readJSON('labdraft', {}); delete dr[d.id]; writeJSON('labdraft', dr); $('.st-lbout', body).innerHTML = ''; ed.focus(); return; }
    if (e.target.closest('[data-lbs]')) { $('.st-lbout', body).innerHTML = labAnswer(d, '') + labDiffHtml(d, ed.value); return; }
  });
  body.addEventListener('input', e => {
    if (mode !== 'lab' || !lb.cur || !e.target.classList.contains('st-lbed')) return;
    clearTimeout(lbT); const id = lb.cur.id, v = e.target.value;
    lbT = setTimeout(() => { const dr = readJSON('labdraft', {}); if (v === LB.find(x => x.id === id).code) delete dr[id]; else dr[id] = v; writeJSON('labdraft', dr); }, 400);
  });
  body.addEventListener('keydown', e => {
    if (mode !== 'lab' || !e.target.classList || !e.target.classList.contains('st-lbed')) return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); labCheck(); return; }
    // Tab indents inside the editor; Shift+Tab still moves focus out
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); e.target.setRangeText('    ', e.target.selectionStart, e.target.selectionEnd, 'end'); e.target.dispatchEvent(new Event('input', { bubbles: true })); }
  });

  /* --- what's new: badge chapters added since this browser last saw the guide --- */
  // one-off: browsers that used the guide before this feature get the latest round marked new
  const LATEST = ['validation', 'messaging', 'jobs', 'analyzers'];
  let seen = readJSON('seen', null);
  if (!seen) {
    const returning = readJSON('learned', null) !== null || readJSON('quiz', null) !== null;
    seen = secs.map(s => s.id).filter(id => !(returning && LATEST.includes(id)));
    writeJSON('seen', seen);
  }
  const fresh = secs.filter(s => !seen.includes(s.id));
  if (fresh.length) {
    fresh.forEach(s => {
      const b = '<span class="new-b">New</span>';
      $('.sec-head h2', s).insertAdjacentHTML('beforeend', ' ' + b);
      const a = $(`.toc a[href="#${s.id}"]`); if (a) a.insertAdjacentHTML('afterbegin', b + ' ');
    });
    row.insertAdjacentHTML('afterbegin', `<button type="button" class="pill good st-new">${plural(fresh.length, 'new chapter')}</button>`);
    $('.st-new', row).addEventListener('click', () => reveal(document.getElementById(fresh[0].id)));
    // a chapter counts as seen once its heading has been on screen; the badge stays until the next visit
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.closest('.sec').id, now = readJSON('seen', []);
      if (!now.includes(id)) { now.push(id); writeJSON('seen', now); }
      io.unobserve(en.target);
    }), { threshold: 1 });
    fresh.forEach(s => io.observe($('.sec-head h2', s)));
  }
})();

/* ---------- keyboard: j / k between tips, l marks the current tip learned, s saves it, n opens its note ---------- */
(() => {
  const topOffset = () => { const n = $('.toc'); if (!n) return 12; const r = n.getBoundingClientRect(); return r.top <= 1 && r.height < innerHeight / 3 ? r.bottom + 12 : 12; };
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !['j', 'k', 'l', 's', 'n'].includes(e.key)) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if ($$('.overlay').some(o => !o.hidden)) return;
    const vis = $$('main .tip').filter(t => t.offsetParent !== null);
    if (!vis.length) return;
    const off = topOffset();
    // current tip: the last one whose top has reached the reading line
    let cur = -1;
    vis.forEach((t, i) => { if (t.getBoundingClientRect().top <= off + 8) cur = i; });
    if (e.key === 'n') {
      e.preventDefault();
      const t = vis[Math.max(cur, 0)], b = $('.tt-note', t), ta = $('.tip-note textarea', t);
      if (ta) ta.focus(); else if (b) b.click();
      return;
    }
    if (e.key === 'l' || e.key === 's') {
      const t = vis[Math.max(cur, 0)], b = $(e.key === 'l' ? '.tt-learn' : '.tt-star', t);
      if (b) { b.click(); t.classList.remove('flash'); void t.offsetWidth; t.classList.add('flash'); }
      return;
    }
    let to;
    if (e.key === 'j') to = vis[cur + 1];
    else to = cur >= 0 && vis[cur].getBoundingClientRect().top < off - 8 ? vis[cur] : vis[cur - 1];
    if (!to) return;
    e.preventDefault();
    scrollTo({ top: scrollY + to.getBoundingClientRect().top - off, behavior: RM ? 'instant' : 'smooth' });
  });
})();

/* ---------- nav highlight ---------- */
(() => {
  const links = $$('.toc a'); const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  if (!('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => {
    es.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.remove('on'));
      const a = map.get(e.target.id); if (a) { a.classList.add('on'); if (matchMedia('(max-width: 999px)').matches) a.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    });
  }, { rootMargin: '-30% 0px -60% 0px' });
  $$('main .sec').forEach(s => io.observe(s));
})();
})();
