(() => {
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
  if (!RM && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => es.forEach(e => { visible = e.isIntersecting; if (!userPaused) setPlaying(visible); }), { threshold: 0.3 }).observe($('#v-ch'));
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
      { c: 'dotnet tool install -g dotnet-counters', w: 'Install once. Same for dotnet-trace, dotnet-dump and dotnet-gcdump.', o: ["Tool 'dotnet-counters' was successfully installed."] },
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
