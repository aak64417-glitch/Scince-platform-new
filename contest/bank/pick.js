/* اختيار أسئلة نشاط من بنك الدرس: k=1 اختيار من متعدد، 2 مصطلح من تعريفه، 3 تعريف المصطلح، 0 صواب وخطأ */
(function () {
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function toQ(q) {
    if (!q.k) return { section: '', text: q.t, options: ['✅ صواب', '❌ خطأ'], correct: q.c, points: 1, layout: 'two' };
    const o = { section: '', text: q.t, options: q.o.slice(), correct: q.c, points: 1 };
    if (q.f) o.layout = 'two'; // فيه «جميع ما سبق»: لا يُخلط ترتيب خياراته
    return o;
  }
  /** يعيد قائمة نماذج، كل نموذج قائمة أسئلة غير مكررة بين النماذج. opts: {random, models} */
  function questions(pool, count, opts) {
    opts = opts || {};
    const kinds = { 0: [], 1: [], 2: [], 3: [] };
    pool.forEach(q => kinds[q.k].push(q));
    if (opts.random) Object.values(kinds).forEach(shuffle);
    // المصطلح وتعريفه لا يجتمعان في النموذج نفسه ما أمكن، حتى لا يكشف أحدهما إجابة الآخر
    const termOf = q => q.k === 2 ? q.o[q.c] : q.k === 3 ? (q.t.match(/«(.+?)»/) || [])[1] || '' : '';
    const terms = [], half = Math.ceil(kinds[3].length / 2);
    for (let i = 0; i < Math.max(kinds[2].length, kinds[3].length); i++) { if (kinds[2][i]) terms.push(kinds[2][i]); if (i < kinds[3].length) terms.push(kinds[3][(i + half) % kinds[3].length]); }
    const mc = kinds[1].slice(), tf = kinds[0].slice();
    const models = Math.max(1, Math.min(opts.models || 1, Math.floor(pool.length / count) || 1));
    const out = Array.from({ length: models }, () => ({ mc: [], tm: [], tf: [] }));
    const size = m => m.mc.length + m.tm.length + m.tf.length;
    const deal = (src, key, cap, loose) => {
      let moved = true;
      while (src.length && moved) {
        moved = false;
        for (const m of out) {
          if (size(m) >= count || m[key].length >= cap) continue;
          const i = src.findIndex(q => loose || !termOf(q) || !m.tm.some(x => termOf(x) === termOf(q)));
          if (i >= 0) { m[key].push(src.splice(i, 1)[0]); moved = true; }
        }
      }
    };
    deal(tf, 'tf', Math.max(1, Math.round(count * 0.2)));
    deal(mc, 'mc', Math.max(1, Math.round(count * 0.6)));
    deal(terms, 'tm', Math.max(1, Math.round(count * 0.2)));
    deal(mc, 'mc', count); deal(terms, 'tm', count); deal(tf, 'tf', count); deal(terms, 'tm', count, true);
    return out.map(m => {
      const a = m.mc.concat(m.tm).map(toQ), b = m.tf.map(toQ);
      if (a.length) a[0].section = 'أولًا: اختر الإجابة الصحيحة';
      if (b.length) b[0].section = (a.length ? 'ثانيًا: ' : '') + 'صواب أم خطأ';
      return a.concat(b);
    });
  }
  window.BankPick = { questions: questions, toQ: toQ };
})();
