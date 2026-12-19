/* مكتبة أنشطة المحقق العلمي: نشاط جاهز لكل درس في جميع الصفوف والفصلين */
(function () {
  const L = { idx: null, banks: {}, g: 1, s: 1, sel: new Set(), busy: false, opt: { count: 10, time: 15, models: 1, random: false } };
  const GN = { 1: 'أول متوسط', 2: 'ثاني متوسط', 3: 'ثالث متوسط' }, SN = { 1: 'الأول', 2: 'الثاني' };
  const el = id => document.getElementById(id), esc = C.esc;
  const set = () => L.idx.sets.find(x => x.g === L.g && x.s === L.s);
  const lessonsOf = st => st.chapters.flatMap(c => c.lessons.map(l => ({ l, c, st })));
  const norm = t => String(t || '').replace(/\s+/g, ' ').trim();
  const titleOf = (l, g) => `${l.title} — نشاط المحقق، علوم ${GN[g]} ${curYear()}هـ`;
  const compOf = (l, g) => { const t = norm(titleOf(l, g)); return A.comps.find(c => c.year === curYear() && norm(c.title) === t); };
  const nQ = n => n === 1 ? 'سؤال واحد' : n === 2 ? 'سؤالان' : n <= 10 ? n + ' أسئلة' : n + ' سؤالًا';
  const nL = n => n === 1 ? 'درس واحد' : n === 2 ? 'درسان' : n <= 10 ? n + ' دروس' : n + ' درسًا';

  async function load() {
    if (!L.idx) { const r = await fetch('bank/index.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('تعذر تحميل مكتبة الدروس.'); L.idx = await r.json(); }
  }
  async function bank(f) {
    if (!L.banks[f]) { const r = await fetch('bank/' + f + '.json', { cache: 'no-cache' }); if (!r.ok) throw new Error('تعذر تحميل أسئلة الدروس.'); L.banks[f] = await r.json(); }
    return L.banks[f];
  }
  function classesFor(g) {
    const rc = ((A.roster && A.roster.classes) || []).filter(c => Number(c.g) === g);
    return rc.length ? JSON.parse(JSON.stringify(rc)) : (g === 2 ? [1] : [1, 2, 3, 4]).map(n => ({ n: n + '/' + g, g }));
  }
  function base(g) {
    return { grades: [g], classes: classesFor(g), attempts: 1, timeLimitMin: L.opt.time, shuffleOptions: true, showReview: true, allowReflection: false, rosterAutocomplete: true, rosters: {} };
  }
  async function lessonConfig(x) {
    const pool = (await bank(x.st.f))[x.l.id], ms = BankPick.questions(pool, L.opt.count, { random: L.opt.random, models: L.opt.models });
    return Object.assign(base(x.st.g), {
      title: titleOf(x.l, x.st.g), subtitle: `الفصل الدراسي ${SN[x.st.s]} • ${x.c.title}`,
      idea: `نشاط فردي يقيس فهم الطالب لدرس «${x.l.title}» من ${x.c.title}، بأسئلة من محتوى الدرس في كتاب الطالب.`,
      description: 'اكتب اسمك واختر فصلك، ثم أجب عن جميع الأسئلة وأرسل إجاباتك. يُحفظ تقدمك تلقائيًا على هذا الجهاز.',
      mode: 'single', source: 'كتاب الطالب — ' + x.c.title, cover: x.l.cover,
      cases: ms.map((qs, i) => ({ title: x.l.title + (ms.length > 1 ? ' — نموذج ' + 'أبجد'[i] : ''), shortName: x.c.title.split(':')[0], image: x.l.cover, intro: x.l.intro, questions: qs }))
    });
  }

  /* ---------- الواجهة ---------- */
  async function open(g, s) {
    if (typeof E !== 'undefined' && E && !confirm('لديك مسابقة مفتوحة في المحرر. هل تريد الخروج دون حفظها؟')) return;
    showTab('comps'); closeEditor();
    if (g) { L.g = g; L.sel.clear(); } if (s) { L.s = s; L.sel.clear(); }
    el('compList').classList.add('hidden'); el('library').classList.remove('hidden');
    try { await load(); render(); } catch (e) { el('library').innerHTML = `<div class="card">⚠️ ${esc(e.message)} <button class="btn" onclick="LIB.open()">إعادة المحاولة</button></div>`; }
    scrollTo({ top: 0 });
  }
  function close() { el('library').classList.add('hidden'); if (!E) el('compList').classList.remove('hidden'); }
  function status(x) { const c = compOf(x.l, x.st.g); return c ? `<span class="st ${c.status}">${ST[c.status]}</span>` : '<span class="st" style="background:#0a1d37;border:1px solid #2f5b88;color:#cfe0f4">لم يُضف بعد</span>'; }
  function render() {
    if (!L.idx || el('library').classList.contains('hidden')) return;
    const st = set(), all = lessonsOf(st), added = all.filter(x => compOf(x.l, L.g)).length, opened = all.filter(x => (compOf(x.l, L.g) || {}).status === 'open').length;
    const total = L.idx.sets.reduce((t, s) => t + lessonsOf(s).length, 0);
    el('library').innerHTML = `<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">📚 أنشطة جميع الدروس</h2><button class="btn" onclick="LIB.close()">→ رجوع للمسابقات</button></div>
      <p class="small" style="line-height:1.9;margin:8px 0 12px">${nL(total)} في الصفوف الثلاثة والفصلين، ولكل درس نشاط من أسئلة كتاب الطالب. حدّد الدروس ثم افتحها للطلاب.</p>
      <div class="lib-tabs">${[1, 2, 3].map(g => `<button class="tab ${g === L.g ? 'on' : ''}" onclick="LIB.go(${g},0)">${GN[g]}</button>`).join('')}<span class="lib-sep"></span>${[1, 2].map(s => `<button class="tab ${s === L.s ? 'on' : ''}" onclick="LIB.go(0,${s})">الفصل الدراسي ${SN[s]}</button>`).join('')}</div>
      <div class="row small" style="margin-top:12px;gap:16px"><span>الدروس: <b>${all.length}</b></span><span>أُضيف منها: <b>${added}</b></span><span>مفتوح للطلاب: <b>${opened}</b></span><button class="btn sm" onclick="LIB.gradeLink()">🔗 رابط ثابت لطلاب ${GN[L.g]}</button></div>
      <details class="lib-opt"${L.optOpen ? ' open' : ''} ontoggle="LIB.optOpen(this.open)"><summary>⚙️ إعدادات الأنشطة الجديدة: ${nQ(L.opt.count)}، ${L.opt.time ? L.opt.time + ' دقيقة' : 'بدون وقت'}${L.opt.models > 1 ? '، نموذجان' : ''}</summary>
       <div class="grid4" style="margin-top:10px"><div><label class="f">عدد الأسئلة</label><select onchange="LIB.opt('count',+this.value)">${[5, 8, 10, 15, 20].map(n => `<option value="${n}" ${n === L.opt.count ? 'selected' : ''}>${nQ(n)}</option>`).join('')}</select></div>
       <div><label class="f">الوقت</label><select onchange="LIB.opt('time',+this.value)">${[0, 5, 10, 15, 20, 30, 45].map(n => `<option value="${n}" ${n === L.opt.time ? 'selected' : ''}>${n ? n + ' دقيقة' : 'بدون وقت محدد'}</option>`).join('')}</select></div>
       <div><label class="f">النماذج (للحد من الغش)</label><select onchange="LIB.opt('models',+this.value)"><option value="1" ${L.opt.models === 1 ? 'selected' : ''}>نموذج واحد للجميع</option><option value="2" ${L.opt.models === 2 ? 'selected' : ''}>نموذجان مختلفان أ / ب</option></select></div>
       <div><label class="f">اختيار الأسئلة</label><select onchange="LIB.opt('random',this.value==='1')"><option value="0">الترتيب المعتمد</option><option value="1" ${L.opt.random ? 'selected' : ''}>عشوائي من بنك الدرس</option></select></div></div>
       <div class="small" style="margin-top:8px">تُطبَّق على ما تضيفه بعد الآن. إن قلّت أسئلة الدرس عن المطلوب استُخدم المتاح منها.</div></details></div>
      ${st.chapters.map((c, ci) => `<div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(c.title)}</h3><button class="btn sm" onclick="LIB.chapter(${ci})">${c.lessons.every(l => L.sel.has(l.id)) ? 'إلغاء تحديد الفصل' : 'تحديد دروس الفصل'}</button></div>
        <div class="lib-grid">${c.lessons.map(l => { const x = { l, c, st }, cp = compOf(l, L.g); return `<div class="lib-l ${L.sel.has(l.id) ? 'on' : ''}"><label class="lib-pick"><input type="checkbox" ${L.sel.has(l.id) ? 'checked' : ''} onchange="LIB.pick('${l.id}',this.checked)"><img src="${esc(l.cover)}" alt="" loading="lazy"><span><b>${esc(l.title)}</b><span class="small">${nQ(l.n)} في البنك</span></span></label>
          <div class="row">${status(x)}<button class="btn sm" onclick="LIB.preview('${l.id}')">👁 الأسئلة</button>${cp ? `<button class="btn sm" onclick="LIB.edit('${cp.id}')">✏️ تعديل</button>${cp.status === 'open' ? `<button class="btn sm gold" onclick="shareComp('${cp.id}')">🔗 QR</button>` : ''}` : ''}</div></div>`; }).join('')}</div></div>`).join('')}
      <div class="card lib-bar"><div id="libProg" class="small" aria-live="polite"></div><div class="row"><b id="libCount"></b><button class="btn sm" onclick="LIB.all()">${all.every(x => L.sel.has(x.l.id)) ? 'إلغاء تحديد الكل' : 'تحديد كل الدروس'}</button>
        <button class="btn teal lib-act" onclick="LIB.run('open')">▶ فتح للطلاب</button><button class="btn gold lib-act" onclick="LIB.run('draft')">💾 إضافة كمسودة</button><button class="btn lib-act" onclick="LIB.merge()">🧩 مسابقة واحدة تجمعها</button><button class="btn danger lib-act" onclick="LIB.run('closed')">⏸ إغلاق</button></div></div>`;
    bar();
  }
  function bar() { const n = L.sel.size; el('libCount').textContent = n ? 'المحدد: ' + nL(n) : 'حدّد درسًا أو أكثر'; document.querySelectorAll('.lib-act').forEach(b => { b.disabled = !n || L.busy; }); }
  const chosen = () => lessonsOf(set()).filter(x => L.sel.has(x.l.id));

  /* ---------- التنفيذ ---------- */
  async function run(to) {
    if (L.busy) return; const xs = chosen(); if (!xs.length) return;
    L.busy = true; bar(); let made = 0, changed = 0, same = 0, i = 0, err = null;
    try {
      for (const x of xs) {
        el('libProg').textContent = `جارٍ التنفيذ ${++i} من ${xs.length}: ${x.l.title}… لا تغلق الصفحة.`;
        const cp = compOf(x.l, x.st.g);
        if (!cp) {
          if (to === 'closed') { same++; continue; }
          const cfg = await lessonConfig(x), j = await call('saveComp', { id: '', year: curYear(), status: to, config: cfg });
          A.comps.push({ id: j.id, year: j.year, title: cfg.title, status: j.status, grades: cfg.grades, classes: cfg.classes, mode: cfg.mode, caseCount: cfg.cases.length, results: 0 }); made++;
        } else if (to === 'draft' || cp.status === to || (to === 'closed' && cp.status === 'draft')) same++;
        else { await call('setCompStatus', { id: cp.id, status: to }); cp.status = to; changed++; }
      }
    } catch (e) { err = e; }
    L.busy = false; if (!err) L.sel.clear();
    try { await refresh(); } catch (e) { renderCompList(); renderHome(); render(); }
    if (err) return toast(`⚠️ ${err.message} — تم ${made + changed} من ${xs.length}. اضغط الزر مرة أخرى ليكمل الباقي دون تكرار.`, true);
    const parts = []; if (made) parts.push(`أُضيف ${made}`); if (changed) parts.push(`${to === 'open' ? 'فُتح' : 'أُغلق'} ${changed}`); if (same) parts.push(`${same} دون تغيير`);
    toast('✓ ' + parts.join('، '));
  }
  async function merge() {
    const xs = chosen(); if (!xs.length) return;
    try {
      const b = await bank(xs[0].st.f), g = xs[0].st.g, chs = [...new Set(xs.map(x => x.c.title))], one = chs.length === 1;
      const cfg = Object.assign(base(g), {
        title: `${one ? chs[0].split(':').pop().trim() : 'مسابقة الفصل الدراسي ' + SN[L.s]} — مسابقة المحقق، علوم ${GN[g]} ${curYear()}هـ`,
        subtitle: `الفصل الدراسي ${SN[L.s]} • ${one ? chs[0] : nL(xs.length)}`,
        idea: 'مسابقة فردية بأسئلة من محتوى الدروس في كتاب الطالب: ' + xs.map(x => x.l.title).join('، ') + '.',
        description: 'اكتب اسمك واختر فصلك، وستُفتح لك محطة (درس) بتوزيع متوازن. أجب عن جميع الأسئلة ثم أرسل إجاباتك. يُحفظ تقدمك تلقائيًا على هذا الجهاز.',
        mode: 'single', source: 'كتاب الطالب — ' + chs.join('، '),
        cases: xs.map(x => ({ title: x.l.title, shortName: x.c.title.split(':')[0], image: x.l.cover, intro: x.l.intro, questions: BankPick.questions(b[x.l.id], L.opt.count, { random: L.opt.random })[0] }))
      });
      el('library').classList.add('hidden'); openEditor({ id: '', year: curYear(), status: 'draft', config: cfg }); toast('✓ راجع المسابقة وطريقة توزيعها، ثم اضغط «حفظ» أو «حفظ وفتح للطلاب»');
    } catch (e) { toast('⚠️ ' + e.message, true); }
  }
  async function preview(id) {
    try {
      const x = lessonsOf(set()).find(y => y.l.id === id), pool = (await bank(x.st.f))[id].slice().sort((a, b) => (a.k || 9) - (b.k || 9));
      openModal('بنك أسئلة: ' + x.l.title, pool.map((q, i) => { const t = BankPick.toQ(q); return `<div class="ans"><b>${i + 1}. ${esc(t.text)}</b><div class="small" style="font-size:15px;line-height:1.9">${t.options.map((o, j) => j === t.correct ? `<b style="color:#92f1bd">${q.k ? '✓ ' : ''}${esc(o)}</b>` : esc(o)).join(' &nbsp;|&nbsp; ')}</div></div>`; }).join(''));
    } catch (e) { toast('⚠️ ' + e.message, true); }
  }
  function gradeLink() {
    const u = new URL('index.html', location.href); u.searchParams.set('g', L.g); if (!(window.CONTEST_CONFIG && CONTEST_CONFIG.api)) u.searchParams.set('api', A.api);
    const link = u.href;
    openModal('رابط ثابت لطلاب ' + GN[L.g], `<div style="text-align:center"><p class="small" style="font-size:15px;line-height:1.9">يعرض كل ما تفتحه لهذا الصف، فلا تحتاج إلى إرسال رابط جديد لكل درس.</p><div class="qr-box">${qrSvg(link)}</div><input type="text" readonly dir="ltr" style="margin-top:12px" value="${esc(link)}" onclick="this.select()"><div class="row" style="justify-content:center;margin-top:10px"><button class="btn gold" id="libCopy">📋 نسخ الرابط</button><a class="btn" target="_blank" href="${esc(link)}">↗ فتح كطالب</a></div></div>`);
    el('libCopy').onclick = () => navigator.clipboard.writeText(link).then(() => toast('✓ تم نسخ الرابط')).catch(() => toast('حدّد الرابط وانسخه يدويًا.', true));
  }
  window.LIB = {
    open, close, render, run, merge, preview, gradeLink,
    go(g, s) { if (L.busy) return; if (g) L.g = g; if (s) L.s = s; L.sel.clear(); render(); },
    opt(k, v) { L.opt[k] = v; render(); }, optOpen(v) { L.optOpen = v; },
    pick(id, on) { if (on) L.sel.add(id); else L.sel.delete(id); keep(); },
    chapter(i) { const ls = set().chapters[i].lessons, on = !ls.every(l => L.sel.has(l.id)); ls.forEach(l => on ? L.sel.add(l.id) : L.sel.delete(l.id)); keep(); },
    all() { const ls = lessonsOf(set()), on = !ls.every(x => L.sel.has(x.l.id)); L.sel.clear(); if (on) ls.forEach(x => L.sel.add(x.l.id)); keep(); },
    edit(id) { el('library').classList.add('hidden'); editComp(id); }
  };
  function keep() { if (L.busy) return; const y = scrollY; render(); scrollTo(0, y); }
})();
