// ---------- 自编速练生成器（三项关系、数交点、灰格计数） ----------
// 每道题由 {k: 生成器名, s: 种子} 完全确定：同一个种子永远生成同一道题，错题本只存这两项。
const GEN_VER = 1;
function rng(seed) {            // mulberry32
  let a = seed >>> 0;
  const f = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.shuffle = (arr) => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; };
  return f;
}
const LET = ["A", "B", "C", "D"];
function optionsFrom(R, ans, cands) {     // 正确值＋候选干扰值 → 四个不同的选项
  const set = [ans];
  for (const v of cands) { if (set.length >= 4) break; if (Number.isFinite(v) && Number.isInteger(v) && !set.includes(v)) set.push(v); }
  let d = 1;
  while (set.length < 4) { for (const v of [ans + d, ans - d]) if (set.length < 4 && !set.includes(v)) set.push(v); d++; }
  const shown = set.slice().sort((x, y) => x - y);
  return { opts: shown.map(String), answer: LET[shown.indexOf(ans)] };
}

// ===== 1. 三项关系 =====
// 递推：c 由前两项 a、b 算出（少数用前三项）；数表：每行 a、b、c，c 由 a、b 算出，或 b、c 都由 a 算出。
const fmt = (x) => (x < 0 ? "（" + x + "）" : String(x));
const REC = [      // id, 名称, f(a,b,k,i) , 说明（给解析用）, 题眼提示, 难度
  { id: "sum", name: "前两项之和", f: (a, b) => a + b, say: () => "前两项之和", eye: "数列平稳增长，作差后差列和原数列“长得像”，先试前两项相加。", lv: 1 },
  { id: "sumk", name: "前两项之和加常数", f: (a, b, k) => a + b + k, say: (k) => "前两项之和" + (k > 0 ? "再加" + k : "再减" + -k), eye: "前两项相加后和下一项总差同一个数，先算“和”，再看差。", lv: 1, ks: [-3, -2, -1, 1, 2, 3] },
  { id: "sumi", name: "前两项之和加递增数", f: (a, b, k, i) => a + b + i, say: () => "前两项之和再依次加1、2、3……", eye: "前两项之和与下一项的差越来越大，差本身成等差。", lv: 2 },
  { id: "dbl", name: "前项×2＋后项", f: (a, b) => 2 * a + b, say: () => "前一项（隔一项的那个）×2再加后一项", eye: "相邻两项相加差一点，再试“某一项×2”。", lv: 2 },
  { id: "dbl2", name: "前项＋后项×2", f: (a, b) => a + 2 * b, say: () => "前一项加后一项的2倍", eye: "下一项约为前一项的两倍多，试“后项×2＋前项”。", lv: 2 },
  { id: "diff", name: "后项减前项", f: (a, b) => b - a, say: () => "后一项减前一项", eye: "数列忽大忽小、有正有负，试相邻两项相减。", lv: 2 },
  { id: "prod", name: "前两项之积", f: (a, b) => a * b, say: () => "前两项之积", eye: "前几项很小、后面陡增，试前两项相乘。", lv: 1 },
  { id: "prodk", name: "前两项之积加常数", f: (a, b, k) => a * b + k, say: (k) => "前两项之积" + (k > 0 ? "再加" + k : "再减" + -k), eye: "相乘后与下一项总差同一个数，先算“积”，再看差。", lv: 2, ks: [-3, -2, -1, 1, 2, 3] },
  { id: "proda", name: "前两项之积加前项", f: (a, b) => a * b + a, say: () => "前两项之积再加前一项（即前项×(后项＋1)）", eye: "积与下一项的差恰好是前面的某一项，把差和前两项比一比。", lv: 3 },
  { id: "prodb", name: "前两项之积减前项", f: (a, b) => a * b - a, say: () => "前两项之积再减前一项（即前项×(后项－1)）", eye: "积比下一项多一点，多出的恰好是前面的某一项。", lv: 3 },
  { id: "suma", name: "前两项之和×前项", f: (a, b) => (a + b) * a, say: () => "前两项之和×前一项（＝前两项之积＋前项的平方）", eye: "下一项比前两项之积多出的部分是平方数，把“积＋平方”合并成“和×前项”。", lv: 3 },
  { id: "sqa", name: "前项平方＋后项", f: (a, b) => a * a + b, say: () => "前一项的平方加后一项", eye: "增长很快但不像乘积那么整齐，试把前面某一项平方。", lv: 3 },
  { id: "sqb", name: "前项＋后项平方", f: (a, b) => a + b * b, say: () => "后一项的平方加前一项", eye: "下一项接近后一项的平方，差的是前一项。", lv: 3 },
  { id: "sqd", name: "后项平方减前项", f: (a, b) => b * b - a, say: () => "后一项的平方减前一项", eye: "下一项比后一项的平方小一点，小的恰好是前一项。", lv: 3 },
  { id: "tri", name: "前三项之和", f: null, say: () => "前三项之和", eye: "数列平稳增长，前两项相加不够、差的恰好是再往前一项，试前三项相加。", lv: 2 },
  { id: "mid", name: "相邻三项：（首＋尾）×2＝中", f: null, say: () => "每相邻三项中，第一项与第三项之和的2倍等于中间项", eye: "数列有正有负、忽大忽小，作差作商都乱，试相邻三项“首尾和”与中间项的关系。", lv: 3 },
];
const TAB = [      // 数表每行 a、b → c
  { id: "t_sumk", name: "c＝a＋b±k", f: (a, b, k) => a + b + k, say: (k) => "第三个数＝前两个数之和" + (k ? (k > 0 ? "再加" + k : "再减" + -k) : ""), eye: "每行第三个数比前两数之和多（少）同一个数。", lv: 1, ks: [-3, -2, -1, 0, 1, 2, 3] },
  { id: "t_prod", name: "c＝a×b±k", f: (a, b, k) => a * b + k, say: (k) => "第三个数＝前两个数之积" + (k ? (k > 0 ? "再加" + k : "再减" + -k) : ""), eye: "第三个数和前两数之积接近，先乘再看差。", lv: 1, ks: [-3, -2, -1, 0, 1, 2, 3] },
  { id: "t_proda", name: "c＝a×b－a", f: (a, b) => a * b - a, say: () => "第三个数＝前两个数之积减第一个数（即a×(b－1)）", eye: "第三个数比前两数之积小，小的恰好是第一个数。", lv: 2 },
  { id: "t_prodb", name: "c＝a×b＋b", f: (a, b) => a * b + b, say: () => "第三个数＝前两个数之积加第二个数（即(a＋1)×b）", eye: "第三个数比前两数之积大，大的恰好是第二个数。", lv: 2 },
  { id: "t_sqa", name: "c＝a²＋b", f: (a, b) => a * a + b, say: () => "第三个数＝第一个数的平方加第二个数", eye: "第三个数比第一个数的平方大一点，大的是第二个数。", lv: 2 },
  { id: "t_sqb", name: "c＝a＋b²", f: (a, b) => a + b * b, say: () => "第三个数＝第二个数的平方加第一个数", eye: "第三个数接近第二个数的平方。", lv: 2 },
  { id: "t_sqd", name: "c＝a²－b", f: (a, b) => a * a - b, say: () => "第三个数＝第一个数的平方减第二个数", eye: "第三个数比第一个数的平方小，小的是第二个数。", lv: 2 },
  { id: "t_sum2", name: "c＝(a＋b)²", f: (a, b) => (a + b) * (a + b), say: () => "第三个数＝前两个数之和的平方", eye: "第三个数都是平方数，开方看和前两个数的关系。", lv: 2 },
  { id: "t_dif2", name: "c＝(a－b)²", f: (a, b) => (a - b) * (a - b), say: () => "第三个数＝前两个数之差的平方", eye: "第三个数都是平方数，开方后等于两数之差。", lv: 2 },
  { id: "t_sumx", name: "c＝(a＋b)×k", f: (a, b, k) => (a + b) * k, say: (k) => "第三个数＝前两个数之和的" + k + "倍", eye: "第三个数都是前两数之和的整数倍。", lv: 1, ks: [2, 3, 4] },
  { id: "t_2ab", name: "c＝2a＋b", f: (a, b) => 2 * a + b, say: () => "第三个数＝第一个数×2再加第二个数", eye: "和不够、积太大，试“某个数×2再相加”。", lv: 2 },
  { id: "t_rowsum", name: "每行三数之和成等差", f: null, say: () => "每行三个数之和依次成等差", eye: "单看行内运算凑不出，试每行三数相加，看和的规律。", lv: 3 },
  { id: "t_pow", name: "b＝a²＋m，c＝a³＋n", f: null, say: () => "第二个数＝第一个数的平方加常数，第三个数＝第一个数的立方加常数", eye: "第二列比第一列的平方多同一个数，第三列增长更快，试立方。", lv: 3 },
];
function recFits(kind, t, kTry) {   // 递推模板能否解释给出的各项（返回 k 或 null）
  const T = REC.find((x) => x.id === kind);
  if (kind === "tri") { for (let i = 3; i < t.length; i++) if (t[i] !== t[i - 1] + t[i - 2] + t[i - 3]) return null; return 0; }
  if (kind === "mid") { for (let i = 2; i < t.length; i++) if (t[i - 1] !== 2 * (t[i - 2] + t[i])) return null; return 0; }
  for (const k of (T.ks || [0])) {
    let ok = true;
    for (let i = 2; i < t.length && ok; i++) if (T.f(t[i - 2], t[i - 1], k, i - 1) !== t[i]) ok = false;
    if (ok) return k;
  }
  return null;
}
function recNext(kind, t, k) {
  const n = t.length, T = REC.find((x) => x.id === kind);
  if (kind === "tri") return t[n - 1] + t[n - 2] + t[n - 3];
  if (kind === "mid") return t[n - 1] / 2 - t[n - 2];
  return T.f(t[n - 2], t[n - 1], k, n - 1);
}
function genRec(seed) {
  const R = rng(seed);
  for (let tries = 0; tries < 400; tries++) {
    const T = R.pick(REC);
    const k = T.ks ? R.pick(T.ks) : 0;
    let t;
    if (T.id === "tri") t = [R.int(0, 3), R.int(1, 4), R.int(1, 5)];
    else if (T.id === "mid") { const a = R.int(-6, 9), c = R.int(-12, 12); t = [a, 2 * (a + c), c]; }
    else if (["prod", "prodk", "proda", "prodb", "suma"].includes(T.id)) t = [R.int(1, 3), R.int(1, 4)];
    else if (["sqa", "sqb", "sqd"].includes(T.id)) t = [R.int(0, 3), R.int(1, 3)];
    else if (T.id === "diff") t = [R.int(2, 15), R.int(2, 25)];
    else t = [R.int(1, 9), R.int(1, 12)];
    const total = T.id === "mid" ? 7 : (["prod", "prodk", "proda", "prodb", "suma", "sqa", "sqb", "sqd"].includes(T.id) ? 6 : R.pick([6, 7]));
    let bad = false;
    while (t.length < total) {
      let v;
      if (T.id === "mid") { if (t[t.length - 1] % 2) { bad = true; break; } v = t[t.length - 1] / 2 - t[t.length - 2]; }
      else v = recNext(T.id, t, k);
      if (!Number.isInteger(v) || Math.abs(v) > 3000) { bad = true; break; }
      t.push(v);
    }
    if (bad) continue;
    const shown = t.slice(0, -1), ans = t[t.length - 1];
    if (new Set(shown).size < shown.length - 1) continue;       // 太多重复项，像常数列，不要
    if (shown.every((x, i) => i === 0 || x > shown[i - 1]) && T.id === "sum" && shown[1] - shown[0] === shown[2] - shown[1]) continue;
    // 唯一性：别的模板也能解释给出的项、却指向另一个答案 → 换一道
    const fits = REC.map((X) => [X, recFits(X.id, shown)]).filter(([, kk]) => kk !== null);
    const preds = new Set(fits.map(([X, kk]) => recNext(X.id, shown, kk)));
    if (preds.size !== 1 || !preds.has(ans)) continue;
    // 干扰项：漏掉修正项、错用相近模板、±1/±2
    const near = [];
    const a = shown[shown.length - 2], b = shown[shown.length - 1];
    for (const X of REC) if (X.f && X.id !== T.id) near.push(X.f(a, b, k || 1, shown.length - 1));
    near.push(a + b, a * b, ans + k, ans - k);
    const cands = R.shuffle(near.filter((v) => v !== ans && Math.abs(v - ans) <= Math.max(12, Math.abs(ans) * 0.5)));
    const { opts, answer } = optionsFrom(R, ans, cands.concat([ans + 1, ans - 1, ans + 2, ans - 2]));
    // 解析
    const say = T.say(k);
    const lines = [];
    if (T.id === "tri") for (let i = 3; i < shown.length; i++) lines.push(`${fmt(shown[i - 3])}＋${fmt(shown[i - 2])}＋${fmt(shown[i - 1])}＝${shown[i]}`);
    else if (T.id === "mid") for (let i = 2; i < shown.length; i++) lines.push(`(${fmt(shown[i - 2])}＋${fmt(shown[i])})×2＝${shown[i - 1]}`);
    else for (let i = 2; i < shown.length; i++) lines.push(recFormula(T.id, shown[i - 2], shown[i - 1], k, i - 1) + "＝" + shown[i]);
    const last = T.id === "tri" ? `${fmt(shown[shown.length - 3])}＋${fmt(a)}＋${fmt(b)}＝${ans}`
      : T.id === "mid" ? `(${fmt(a)}＋？)×2＝${b}，？＝${b}÷2－${fmt(a)}＝${ans}` : recFormula(T.id, a, b, k, shown.length - 1) + "＝" + ans;
    const wrongV = T.id === "prodk" || T.id === "proda" || T.id === "prodb" || T.id === "suma" ? a * b : (T.id === "sumk" || T.id === "sumi" ? a + b : null);
    const trap = wrongV !== null && opts.includes(String(wrongV)) ? `只做“${T.id.startsWith("sum") ? "前两项相加" : "前两项相乘"}”得${wrongV}，会误选${LET[opts.indexOf(String(wrongV))]}；规律要用前面每一组都验证一遍。`
      : "找到一组关系后，至少再验证两组；只凑上一组就选，很容易掉进相近的干扰项。";
    return { k: "rec", s: seed, v: GEN_VER, type: "数推", sub: "递推", tag: T.name, lv: T.lv,
      stem: shown.map(fmt).join("，") + "，（　　）", opts, answer,
      exp: { 题眼: T.eye, 推导: `从第${T.id === "tri" ? 4 : 3}项起，每一项＝${say}：\n${lines.join("；\n")}。\n所求项：${last}。`, 易错: trap } };
  }
  return null;
}
function recFormula(id, a, b, k, i) {
  const A = fmt(a), B = fmt(b);
  switch (id) {
    case "sum": return `${A}＋${B}`;
    case "sumk": return `${A}＋${B}${k > 0 ? "＋" + k : "－" + -k}`;
    case "sumi": return `${A}＋${B}＋${i}`;
    case "dbl": return `${A}×2＋${B}`;
    case "dbl2": return `${A}＋${B}×2`;
    case "diff": return `${B}－${A}`;
    case "prod": return `${A}×${B}`;
    case "prodk": return `${A}×${B}${k > 0 ? "＋" + k : "－" + -k}`;
    case "proda": return `${A}×${B}＋${A}`;
    case "prodb": return `${A}×${B}－${A}`;
    case "suma": return `(${A}＋${B})×${A}`;
    case "sqa": return `${A}²＋${B}`;
    case "sqb": return `${A}＋${B}²`;
    case "sqd": return `${B}²－${A}`;
  }
  return "";
}
function tabFits(id, rows) {        // 数表模板能否解释给出的完整行（返回参数或 null）
  const T = TAB.find((x) => x.id === id);
  if (id === "t_rowsum") { const s = rows.map((r) => r[0] + r[1] + r[2]); const d = s[1] - s[0]; if (d === 0) return null; for (let i = 2; i < s.length; i++) if (s[i] - s[i - 1] !== d) return null; return d; }
  if (id === "t_pow") { const m = rows[0][1] - rows[0][0] ** 2, n = rows[0][2] - rows[0][0] ** 3; for (const r of rows) if (r[1] !== r[0] ** 2 + m || r[2] !== r[0] ** 3 + n) return null; return [m, n]; }
  for (const k of (T.ks || [0])) if (rows.every((r) => T.f(r[0], r[1], k) === r[2])) return k;
  return null;
}
function tabNext(id, rows, last, k) {
  if (id === "t_rowsum") { const s = rows.map((r) => r[0] + r[1] + r[2]); return s[s.length - 1] + k - last[0] - last[1]; }
  if (id === "t_pow") return last[0] ** 3 + k[1];
  return TAB.find((x) => x.id === id).f(last[0], last[1], k);
}
function genTab(seed) {
  const R = rng(seed);
  for (let tries = 0; tries < 400; tries++) {
    const T = R.pick(TAB);
    const k = T.ks ? R.pick(T.ks) : 0;
    const rows = [];
    let ok = true;
    if (T.id === "t_pow") {
      const m = R.int(-2, 3), n = R.int(-3, 4), start = R.int(1, 2);
      for (let i = 0; i < 4; i++) { const a = start + i; rows.push([a, a * a + m, a ** 3 + n]); }
    } else if (T.id === "t_rowsum") {
      const s0 = R.int(10, 25), d = R.pick([4, 5, 6, 8, 10, 12, 16]);
      for (let i = 0; i < 4; i++) { const S = s0 + d * i; const a = R.int(1, Math.max(2, Math.floor(S / 3))), b = R.int(1, Math.max(2, Math.floor(S / 3))); if (S - a - b < 1) { ok = false; break; } rows.push([a, b, S - a - b]); }
    } else {
      const small = ["t_prod", "t_proda", "t_prodb", "t_sqa", "t_sqb", "t_sqd", "t_sum2"].includes(T.id);
      const used = new Set();
      for (let i = 0; i < 4; i++) {
        let a, b, g = 0;
        do { a = small ? R.int(1, 9) : R.int(1, 20); b = small ? R.int(1, 9) : R.int(1, 20); g++; } while ((used.has(a + "," + b) || a === b) && g < 30);
        used.add(a + "," + b);
        const c = T.f(a, b, k);
        if (!Number.isInteger(c) || c < 0 || c > 999) { ok = false; break; }
        rows.push([a, b, c]);
      }
    }
    if (!ok) continue;
    const given = rows.slice(0, 3), last = rows[3], ans = last[2];
    if (ans < 0 || ans > 999) continue;
    const fits = TAB.map((X) => [X, tabFits(X.id, given)]).filter(([, kk]) => kk !== null);
    const preds = new Set(fits.map(([X, kk]) => tabNext(X.id, given, last, kk)));
    if (preds.size !== 1 || !preds.has(ans)) continue;
    const near = [];
    for (const X of TAB) if (X.f && X.id !== T.id) near.push(X.f(last[0], last[1], k || 1));
    near.push(last[0] * last[1], last[0] + last[1]);
    const cands = R.shuffle(near.filter((v) => v !== ans && v > 0 && Math.abs(v - ans) <= Math.max(12, ans * 0.5)));
    const { opts, answer } = optionsFrom(R, ans, cands.concat([ans + 1, ans - 1, ans + 2, ans - 2]));
    const say = T.say(k);
    let lines;
    if (T.id === "t_rowsum") { const s = given.map((r) => r[0] + r[1] + r[2]); lines = given.map((r, i) => `第${i + 1}行：${r[0]}＋${r[1]}＋${r[2]}＝${s[i]}`).join("；\n") + `。\n三行之和${s.join("、")}，每次加${s[1] - s[0]}，第4行之和应为${s[2] + s[1] - s[0]}`; }
    else if (T.id === "t_pow") { const [pm, pn] = tabFits("t_pow", given); lines = given.map((r, i) => `第${i + 1}行：${r[0]}²${pm >= 0 ? "＋" + pm : "－" + -pm}＝${r[1]}，${r[0]}³${pn >= 0 ? "＋" + pn : "－" + -pn}＝${r[2]}`).join("；\n"); }
    else lines = given.map((r, i) => `第${i + 1}行：${tabFormula(T.id, r[0], r[1], k)}＝${r[2]}`).join("；\n");
    const lastLine = T.id === "t_rowsum" ? `${tabNext(T.id, given, last, tabFits(T.id, given)) + last[0] + last[1]}－${last[0]}－${last[1]}＝${ans}`
      : T.id === "t_pow" ? (() => { const pn = tabFits("t_pow", given)[1]; return `${last[0]}³${pn >= 0 ? "＋" + pn : "－" + -pn}＝${ans}`; })() : `${tabFormula(T.id, last[0], last[1], k)}＝${ans}`;
    const plain = last[0] * last[1], plus = last[0] + last[1];
    let trap = "一条规律要在每一行都成立；只凑通一行就选，最容易错。";
    if ((T.id === "t_prod" && k) && opts.includes(String(plain))) trap = `只算两数之积${plain}、忘了${k > 0 ? "加" : "减"}${Math.abs(k)}，会误选${LET[opts.indexOf(String(plain))]}。`;
    else if ((T.id === "t_sumk" && k) && opts.includes(String(plus))) trap = `只算两数之和${plus}、忘了${k > 0 ? "加" : "减"}${Math.abs(k)}，会误选${LET[opts.indexOf(String(plus))]}。`;
    else if (!["t_prod", "t_sumk"].includes(T.id) && opts.includes(String(plain)) && plain !== ans) trap = `只看第4行凑“两数相乘”得${plain}，会误选${LET[opts.indexOf(String(plain))]}；这条在前三行不成立。`;
    return { k: "tab", s: seed, v: GEN_VER, type: "数推", sub: "数表", tag: T.name, lv: T.lv,
      rows: rows.map((r, i) => (i === 3 ? [r[0], r[1], null] : r)), stem: "", opts, answer,
      exp: { 题眼: T.eye, 推导: `横着看，每行三个数：${say}。\n${lines}。\n第4行：${lastLine}。`, 易错: trap } };
  }
  return null;
}
function tabFormula(id, a, b, k) {
  switch (id) {
    case "t_sumk": return `${a}＋${b}${k ? (k > 0 ? "＋" + k : "－" + -k) : ""}`;
    case "t_prod": return `${a}×${b}${k ? (k > 0 ? "＋" + k : "－" + -k) : ""}`;
    case "t_proda": return `${a}×${b}－${a}`;
    case "t_prodb": return `${a}×${b}＋${b}`;
    case "t_sqa": return `${a}²＋${b}`;
    case "t_sqb": return `${a}＋${b}²`;
    case "t_sqd": return `${a}²－${b}`;
    case "t_sum2": return `(${a}＋${b})²`;
    case "t_dif2": return `(${a}－${b})²`;
    case "t_sumx": return `(${a}＋${b})×${k}`;
    case "t_2ab": return `${a}×2＋${b}`;
  }
  return "";
}

// ===== 2. 数交点 =====
// 图由一个外框（矩形、三角形、梯形）和若干条内部线段组成；可选加一个圆（只数“曲直交点”时用）。
// 交点：两条（或几条）线相交、相接的位置，包括交叉、T形（一条线的端点落在另一条线上）和拐角；几条线交于一点只算一个。
const EPS = 1e-6;
function segInter(p, q) {     // 线段 p=[x1,y1,x2,y2]、q 的公共点（不平行时），返回 {x,y,tp,tq} 或 null
  const [x1, y1, x2, y2] = p, [x3, y3, x4, y4] = q;
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(d) < EPS) return null;
  const tp = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d;
  const tq = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  if (tp < -1e-9 || tp > 1 + 1e-9 || tq < -1e-9 || tq > 1 + 1e-9) return null;
  return { x: x1 + tp * (x2 - x1), y: y1 + tp * (y2 - y1), tp, tq };
}
function distPtSeg(px, py, s) {
  const [x1, y1, x2, y2] = s, dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
  let t = L ? ((px - x1) * dx + (py - y1) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
  const cx = x1 + t * dx, cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}
function angleBetween(p, q) {
  const a1 = Math.atan2(p[3] - p[1], p[2] - p[0]), a2 = Math.atan2(q[3] - q[1], q[2] - q[0]);
  let d = Math.abs(a1 - a2) % Math.PI; if (d > Math.PI / 2) d = Math.PI - d;
  return d * 180 / Math.PI;
}
function circleSeg(c, s) {    // 圆 c={x,y,r} 与线段的交点
  const [x1, y1, x2, y2] = s, dx = x2 - x1, dy = y2 - y1;
  const A = dx * dx + dy * dy, B = 2 * (dx * (x1 - c.x) + dy * (y1 - c.y)), C = (x1 - c.x) ** 2 + (y1 - c.y) ** 2 - c.r * c.r;
  const disc = B * B - 4 * A * C;
  if (disc < 0) return { pts: [], disc };
  const out = [];
  for (const sg of [-1, 1]) { const t = (-B + sg * Math.sqrt(disc)) / (2 * A); if (t >= -1e-9 && t <= 1 + 1e-9) out.push({ x: x1 + t * dx, y: y1 + t * dy, t }); }
  return { pts: out, disc };
}
function analyze(segs, circle) {   // 返回 {ok, pts:[{x,y,kind}], cpts, why}
  const raw = [];
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const p = segs[i], q = segs[j];
    // 共线重叠：不允许
    const cr = (p[2] - p[0]) * (q[3] - q[1]) - (p[3] - p[1]) * (q[2] - q[0]);
    if (Math.abs(cr) < 1e-6) { if (distPtSeg(q[0], q[1], p) < 1 || distPtSeg(q[2], q[3], p) < 1 || distPtSeg(p[0], p[1], q) < 1) return { ok: false, why: "共线" }; continue; }
    const r = segInter(p, q);
    if (r) {
      if (angleBetween(p, q) < 22) return { ok: false, why: "夹角太小" };
      const endP = r.tp < 1e-6 || r.tp > 1 - 1e-6, endQ = r.tq < 1e-6 || r.tq > 1 - 1e-6;
      raw.push({ x: r.x, y: r.y, kind: endP && endQ ? "拐角" : (endP || endQ ? "T形" : "交叉") });
    }
  }
  // 合并同一位置
  const pts = [];
  for (const r of raw) { const m = pts.find((p) => Math.hypot(p.x - r.x, p.y - r.y) < 0.6); if (m) { m.n = (m.n || 1) + 1; if (r.kind !== m.kind) m.kind = "多线"; } else pts.push({ ...r }); }
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) < 7) return { ok: false, why: "两个交点太近" };
  // 悬空的端点不能“看起来碰到”别的线
  for (let i = 0; i < segs.length; i++) for (const [ex, ey] of [[segs[i][0], segs[i][1]], [segs[i][2], segs[i][3]]]) {
    const onPt = pts.some((p) => Math.hypot(p.x - ex, p.y - ey) < 0.6);
    if (onPt) continue;
    for (let j = 0; j < segs.length; j++) if (j !== i && distPtSeg(ex, ey, segs[j]) < 6) return { ok: false, why: "端点贴近别的线" };
  }
  let cpts = [];
  if (circle) {
    for (const s of segs) {
      const { pts: cp, disc } = circleSeg(circle, s);
      const L = Math.hypot(s[2] - s[0], s[3] - s[1]);
      const dmin = distPtSeg(circle.x, circle.y, s);
      if (Math.abs(dmin - circle.r) < 5) return { ok: false, why: "圆与线近乎相切" };
      for (const c of cp) {
        if (c.t < 0.02 || c.t > 0.98) return { ok: false, why: "圆刚好落在端点" };
        if (pts.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 7)) return { ok: false, why: "曲直交点贴近直线交点" };
        cpts.push({ x: c.x, y: c.y, kind: "曲直" });
      }
      for (const [ex, ey] of [[s[0], s[1]], [s[2], s[3]]]) if (Math.abs(Math.hypot(ex - circle.x, ey - circle.y) - circle.r) < 6) return { ok: false, why: "端点贴近圆" };
      if (L < 1) return { ok: false };
    }
    for (let i = 0; i < cpts.length; i++) for (let j = i + 1; j < cpts.length; j++) if (Math.hypot(cpts[i].x - cpts[j].x, cpts[i].y - cpts[j].y) < 7) return { ok: false, why: "曲直交点太近" };
    for (const p of pts) if (Math.abs(Math.hypot(p.x - circle.x, p.y - circle.y) - circle.r) < 6) return { ok: false, why: "直线交点贴近圆" };
  }
  return { ok: true, pts, cpts };
}
// 数交点的几种练法：all 全部交点；cl 只数曲直交点；T 只数T形点；X 只数十字交叉点；in 只数框内的交点；fr 只数外框上的交点
const PTS_MODE = {
  all: { k: "pts", tag: "全部交点", stem: "图中一共有几个交点？（十字交叉、T形相接、拐角都算；几条线交于一点只算一个）" },
  cl: { k: "ptscl", tag: "曲直交点", stem: "图中直线与圆一共有几个交点（只数曲直交点）？" },
  T: { k: "ptsT", tag: "T形点", stem: "图中有几个T形点？（一条线的线头落在另一条线的中间；十字交叉、拐角都不算）" },
  X: { k: "ptsX", tag: "十字交叉点", stem: "图中有几个十字交叉点？（两条线互相穿过；T形点、拐角都不算）" },
  in: { k: "ptsIn", tag: "框内交点", stem: "外框里面（不含外框上）有几个交点？" },
  fr: { k: "ptsFr", tag: "框上交点", stem: "外框上有几个交点？（外框的拐角，以及别的线碰到、穿过外框的点）" },
};
const KIND_COLOR = { 交叉: "#d23c2a", T形: "#1f5fbf", 拐角: "#2e8b3d", 多线: "#8a3fb0", 曲直: "#e07b00" };
const KIND_NAME = { 交叉: "十字交叉点", T形: "T形点", 拐角: "拐角", 多线: "几条线交于一点" };
function genPts(seed, mode) {
  const M = PTS_MODE[mode], R = rng(seed);
  for (let tries = 0; tries < 2000; tries++) {
    const segs = [];
    const shape = mode === "in" || mode === "fr" ? R.pick(["rect", "rect", "tri", "trap"]) : R.pick(["rect", "rect", "tri", "trap", "none"]);
    const P = (x, y) => [Math.round(x), Math.round(y)];
    let poly = null;
    if (shape === "rect") { const x0 = R.int(10, 30), y0 = R.int(12, 30), x1 = R.int(70, 90), y1 = R.int(70, 88); poly = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)]; }
    else if (shape === "tri") { poly = [P(R.int(35, 65), R.int(8, 18)), P(R.int(78, 92), R.int(80, 90)), P(R.int(8, 22), R.int(80, 90))]; }
    else if (shape === "trap") { const t = R.int(25, 40); poly = [P(t, R.int(12, 22)), P(100 - t + R.int(-8, 8), R.int(12, 22)), P(R.int(82, 92), R.int(80, 90)), P(R.int(8, 18), R.int(80, 90))]; }
    if (poly) for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; segs.push([a[0], a[1], b[0], b[1]]); }
    const nFrame = segs.length;
    const busy = mode === "X" || mode === "in";        // 数十字交叉点、框内交点：线多一些、自由线头多一些，交叉才多
    const m = poly ? (busy ? R.int(3, 5) : R.int(2, 4)) : (busy ? R.int(5, 7) : R.int(4, 6));
    const pT = busy ? 0.3 : 0.5, pC = busy ? 0.34 : 0.62;
    const lo0 = poly ? Math.min(...poly.map((q) => Math.min(q[0], q[1]))) : 8, hi0 = poly ? Math.max(...poly.map((q) => Math.max(q[0], q[1]))) : 92;
    for (let s = 0; s < m; s++) {
      const end = () => {          // 端点：落在已有线上（T形）、取已有顶点（拐角）、或自由
        const r = R();
        if (segs.length && r < pT) { const sg = R.pick(segs), t = 0.2 + R() * 0.6; return [sg[0] + t * (sg[2] - sg[0]), sg[1] + t * (sg[3] - sg[1])]; }
        if (segs.length && r < pC) { const sg = R.pick(segs); return R() < 0.5 ? [sg[0], sg[1]] : [sg[2], sg[3]]; }
        return busy && poly && mode === "in" ? [R.int(lo0 + 4, hi0 - 4), R.int(lo0 + 4, hi0 - 4)] : [R.int(8, 92), R.int(8, 92)];
      };
      const a = end(), b = end();
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 22) { s--; if (segs.length > 40) break; continue; }
      segs.push([a[0], a[1], b[0], b[1]]);
    }
    let circle = null;
    if (mode === "cl") circle = { x: R.int(30, 70), y: R.int(30, 70), r: R.int(16, 30) };
    const res = analyze(segs, circle);
    if (!res.ok) continue;
    const onFrame = (p) => poly && segs.slice(0, nFrame).some((sg) => distPtSeg(p.x, p.y, sg) < 0.6);
    if ((mode === "T" || mode === "X") && res.pts.some((p) => p.kind === "多线")) continue;     // 认点练习不要几条线交于一点的情况
    const pick = { all: () => res.pts, cl: () => res.cpts, T: () => res.pts.filter((p) => p.kind === "T形"), X: () => res.pts.filter((p) => p.kind === "交叉"),
      in: () => res.pts.filter((p) => !onFrame(p)), fr: () => res.pts.filter((p) => onFrame(p)) }[mode];
    const target = pick();
    const n = target.length;
    if (mode === "all" && (n < 4 || n > 12)) continue;
    if (mode === "cl" && (n < 2 || n > 8)) continue;
    if (mode === "T" && (n < 1 || n > 7 || res.pts.length - n < 2)) continue;
    if (mode === "X" && (n < 2 || n > 7 || res.pts.length - n < 2)) continue;
    if (mode === "in" && (n < 2 || n > 8 || res.pts.length - n < 2 || (n === 2 && R() < 0.5))) continue;
    if (mode === "fr" && (n < 4 || n > 10 || res.pts.length - n < 1)) continue;
    let lo = n - R.int(0, 3); if (lo < 0) lo = 0;
    const opts = [lo, lo + 1, lo + 2, lo + 3].map(String), answer = LET[n - lo];
    const kinds = {}; for (const p of res.pts) kinds[p.kind] = (kinds[p.kind] || 0) + 1;
    const kindsSay = Object.entries(kinds).map(([k2, v]) => `${KIND_NAME[k2]}${v}个`).join("、");
    const tk = new Set(target.map((p) => `${p.x},${p.y}`));
    const figPts = (mode === "cl" ? res.cpts : res.pts).map((p) => ({ x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, kind: p.kind, t: tk.has(`${p.x},${p.y}`) ? 1 : 0 }));
    const legend = "答完后图上的点按种类上色：红＝十字交叉点，蓝＝T形点，绿＝拐角，紫＝几条线交于一点" + (mode === "cl" ? "，橙＝曲直交点" : "") + "；这次要数的点画得大，不数的画成小圆圈。";
    const say = {
      all: `共${n}个：${kindsSay}。`,
      cl: `直线与圆相交的点共${n}个（直线与直线的交点不算）。`,
      T: `T形点（一条线的线头落在另一条线中间）共${n}个；图里还有${res.pts.length - n}个别的交点（${Object.entries(kinds).filter(([k2]) => k2 !== "T形").map(([k2, v]) => KIND_NAME[k2] + v + "个").join("、")}），这次不数。`,
      X: `十字交叉点（两条线互相穿过）共${n}个；图里还有${res.pts.length - n}个别的交点（${Object.entries(kinds).filter(([k2]) => k2 !== "交叉").map(([k2, v]) => KIND_NAME[k2] + v + "个").join("、")}），这次不数。`,
      in: `外框里面的交点共${n}个；外框上另有${res.pts.length - n}个（拐角和别的线碰到外框的点），这次不数。`,
      fr: `外框上的交点共${n}个（外框的拐角，加上别的线碰到、穿过外框的点）；外框里面另有${res.pts.length - n}个，这次不数。`,
    }[mode];
    const eye = {
      all: "线条交叉、相接的地方多，线条数和面数又没有规律时，数交点。按顺序数：先拐角，再T形点，再十字交叉点，最后合起来。",
      cl: "有直线又有曲线时，先单独数“曲直交点”，再看它和别的量（曲线数、直线数）的关系。",
      T: "T形点认法：顺着每条线走到它的两个线头，线头落在另一条线的中间（不是另一条线的线头），就是一个T形点。",
      X: "十字交叉点认法：两条线都穿过了这个点，四个方向都有线伸出去。线头停在别的线上的是T形点，不算。",
      in: "分区域数交点时，先把外框描一圈，框上的点（拐角、碰到外框的点）全部划掉，剩下的才是框内交点。",
      fr: "先沿着外框走一圈：外框每个拐角算一个，再看有哪些线碰到或穿过外框，每碰一处算一个。",
    }[mode];
    const trap = {
      all: "最容易漏的是T形点（线的端头接在另一条线上）和外框的拐角；几条线交在同一点只算一个。",
      cl: "直线与直线的交点、直线端点落在圆内都不算曲直交点；一条直线穿过圆要数两个。",
      T: "拐角是两条线的线头碰在一起，不是T形点；十字交叉点两条线都穿过去，也不是T形点。",
      X: "线头停在别的线上（T形）看起来也是“交”，但只有一边有线，不算十字交叉点。",
      in: "外框上的点再多也不算框内交点；框内的十字交叉点、T形点、拐角都要算。",
      fr: "外框自己的拐角最容易漏；线头落在外框上的T形点也算框上的交点。",
    }[mode];
    return { k: M.k, s: seed, v: GEN_VER, type: "图推", sub: "数交点", tag: M.tag,
      fig: { segs: segs.map((x) => x.map((v) => Math.round(v * 10) / 10)), circle, pts: figPts, mode, nFrame: poly ? nFrame : 0 },
      stem: M.stem, opts, answer, exp: { 题眼: eye, 推导: say + legend, 易错: trap } };
  }
  return null;
}

// ===== 3. 灰格计数（按行、按列、按整体） =====
const GRULES = [
  { id: "rowd1", name: "上下两行灰格数相差1", rows: 2, test: (g) => Math.abs(cnt(g[0]) - cnt(g[1])) === 1 },
  { id: "roweq", name: "每行灰格数相同", test: (g) => g.every((r) => cnt(r) === cnt(g[0])) },
  { id: "coleq", name: "每列灰格数相同", test: (g) => cols(g).every((c) => cnt(c) === cnt(cols(g)[0])) },
  { id: "top", name: "上行灰格比下行多", rows: 2, test: (g) => cnt(g[0]) > cnt(g[1]) },
  { id: "bw", name: "灰格与白格一样多", even: true, test: (g) => tot(g) * 2 === g.length * g[0].length },
  { id: "lr", name: "最左列与最右列灰格数相同", test: (g) => { const c = cols(g); return cnt(c[0]) === cnt(c[c.length - 1]); } },
  { id: "tot", name: "灰格总数都相同", seq: "same", test: () => true },
];
const cnt = (arr) => arr.filter(Boolean).length;
const tot = (g) => g.reduce((s, r) => s + cnt(r), 0);
const cols = (g) => g[0].map((_, j) => g.map((r) => r[j]));
function genGrid(seed) {
  const R = rng(seed);
  for (let tries = 0; tries < 3000; tries++) {
    const rows = R.pick([2, 2, 3]), ncol = R.pick([3, 3, 4]);
    const usable = GRULES.filter((r) => (!r.rows || r.rows === rows) && (!r.even || (rows * ncol) % 2 === 0));
    const rule = R.pick(usable);
    const rand = () => Array.from({ length: rows }, () => Array.from({ length: ncol }, () => R() < 0.5));
    const sat = (g) => (rule.id === "tot" ? true : rule.test(g));
    let K = null;
    const mk = (want) => { for (let i = 0; i < 400; i++) { const g = rand(); if (tot(g) === 0 || tot(g) === rows * ncol) continue; if (rule.id === "tot") { if ((tot(g) === K) === want) return g; } else if (sat(g) === want) return g; } return null; };
    if (rule.id === "tot") K = R.int(2, rows * ncol - 2);
    const stem = []; for (let i = 0; i < 5; i++) { const g = mk(true); if (!g) break; stem.push(g); }
    if (stem.length < 5) continue;
    // 题干五幅不能都相同、不能有两幅一模一样
    const keyOf = (g) => g.map((r) => r.map((x) => (x ? 1 : 0)).join("")).join("/");
    if (new Set(stem.map(keyOf)).size < 5) continue;
    // 与题干相符的规律（可能不止目标规律一条，例如“每列相同”也意味着“左右两列相同”）
    const consistent = usable.filter((o) => (o.id === "tot" ? stem.every((g) => tot(g) === tot(stem[0])) : stem.every((g) => o.test(g))));
    // 总数依次加1之类的顺带规律不允许出现
    const T = stem.map(tot);
    if (T.every((v, i) => i === 0 || v === T[i - 1] + 1) || T.every((v, i) => i === 0 || v === T[i - 1] - 1)) continue;
    const okFor = (o, g) => (o.id === "tot" ? tot(g) === tot(stem[0]) : o.test(g));
    const right = mk(true); if (!right) continue;
    const wrong = []; for (let i = 0; i < 3; i++) { const g = mk(false); if (g) wrong.push(g); }
    if (wrong.length < 3) continue;
    const all = [right, ...wrong].map((g) => ({ g, key: keyOf(g) }));
    if (new Set(all.map((x) => x.key)).size < 4) continue;
    // 每一条与题干相符的规律都只能认出同一个选项（正确项）
    if (!consistent.every((o) => okFor(o, right) && wrong.every((g) => !okFor(o, g)))) continue;
    const order = R.shuffle([0, 1, 2, 3]);
    const opts = order.map((i) => all[i].g), answer = LET[order.indexOf(0)];
    const desc = (g) => {
      if (["rowd1", "roweq", "top"].includes(rule.id)) return g.map((r, i) => (rows === 2 ? (i ? "下" : "上") : "第" + (i + 1)) + "行" + cnt(r)).join("、");
      if (["coleq", "lr"].includes(rule.id)) return cols(g).map((c, i) => "第" + (i + 1) + "列" + cnt(c)).join("、");
      if (rule.id === "bw") return `灰${tot(g)}白${rows * ncol - tot(g)}`;
      return `共${tot(g)}格`;
    };
    const firstGroup = stem.slice(0, 3).map((g, i) => `图${i + 1}：${desc(g)}`).join("；"), second = stem.slice(3).map((g, i) => `图${i + 4}：${desc(g)}`).join("；");
    const optsDesc = opts.map((g, i) => `${LET[i]}项${desc(g)}`).join("；");
    const also = consistent.filter((o) => o.id !== rule.id).map((o) => o.name);
    return { k: "grid", s: seed, v: GEN_VER, type: "图推", sub: "灰格计数", tag: rule.name, also,
      fig: { rows, cols: ncol, stem, opts }, stem: "两组图，第一组三幅图有一个共同规律，第二组也有同样的规律。从四个选项中选出最合适的一个填入问号处：", opts: LET.slice(), answer,
      exp: { 题眼: "格子位置看不出平移、旋转、叠加时，数灰格：先数总数；总数没规律，就分行、分列、分上下左右数，或者比灰格和白格。", 推导: `规律：${rule.name}${also.length ? "（同时也满足：" + also.join("、") + "）" : ""}。\n第一组 ${firstGroup}。\n第二组 ${second}。\n${optsDesc}，只有${answer}项符合。`, 易错: "只数灰格总数会觉得“乱”；总数看不出规律时，要拆成行、列分别数，再比较各部分。" } };
  }
  return null;
}
// ===== 4. 分数数列 =====
// 每道题先按模板造出“统一形式”的分子 N、分母 D，再约分后给出（有的项约成整数或更简的分数，练反约分）。
// 唯一性：所有模板（含作商、作差）都拿给出的项去拟合，凡能解释的都必须指向同一个答案，否则换一道。
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = a % b; a = b; b = t; } return a; };
const fred = (p, q) => { const g = gcd(p, q) || 1; return [p / g, q / g]; };
const fstr = (p, q) => { const [a, b] = fred(p, q); return b === 1 ? String(a) : `${a}/${b}`; };
const feq = (x, y) => x[0] * y[1] === x[1] * y[0];
const FK = 6;                       // 反约分最多乘到6倍
const isArith = (arr) => arr.every((v, i) => i < 2 || v - arr[i - 1] === arr[1] - arr[0]);
function fitSeq(sh, mk) {           // 通用：枚举前两项的倍数，由 mk(N0,D0,N1,D1) 给出整列（含下一项）；返回所有合格预测
  const out = [], n = sh.length;
  for (let k0 = 1; k0 <= FK; k0++) for (let k1 = 1; k1 <= FK; k1++) {
    const seq = mk(k0 * sh[0][0], k0 * sh[0][1], k1 * sh[1][0], k1 * sh[1][1], n);
    if (!seq) continue;
    let ok = true;
    for (let i = 0; i <= n && ok; i++) { const [N, D] = seq[i]; if (!(N > 0 && D > 0 && Number.isInteger(N) && Number.isInteger(D))) ok = false; else if (i < n && !feq([N, D], sh[i])) ok = false; }
    if (ok) out.push(seq[n]);
  }
  return out;
}
const FRAC = [
  { id: "ad", name: "分子、分母各成等差",
    eye: "分子、分母都在平稳变化，先把各项还原成统一形式，再分开看分子、分母是不是各成等差。",
    gen(R) { const a = R.int(1, 9), d = R.int(1, 5), one = R() < 0.3, b = one ? 1 : R.int(2, 12), e = one ? 1 : R.int(1, 6); return { N: (i) => a + i * d, D: (i) => b + i * e, par: { a, d, b, e } }; },
    fit: (sh) => fitSeq(sh, (N0, D0, N1, D1, n) => { const d = N1 - N0, e = D1 - D0; if (d === 0 && e === 0) return null; return Array.from({ length: n + 1 }, (_, i) => [N0 + i * d, D0 + i * e]); }),
    say: (N, D) => `分子${N.join("、")}，每次加${N[1] - N[0]}；分母${D.join("、")}，每次加${D[1] - D[0]}` },
  { id: "pow", name: "分子是平方（立方）数，分母等差",
    eye: "分子里有平方数（1、4、9……）或立方数（1、8、27……），提示把分子凑成连续的平方（立方）数，约过分或是整数的项要反约分。",
    gen(R) { const m = R() < 0.72 ? 2 : 3, s = m === 2 ? R.int(1, 3) : R.int(1, 2), b = R.int(2, 9), e = R.int(1, 4); return { N: (i) => (s + i) ** m, D: (i) => b + i * e, par: { m, s, b, e } }; },
    fit(sh) { const out = [], n = sh.length; for (const m of [2, 3]) for (let s = 1; s <= 6; s++) { const N = Array.from({ length: n + 1 }, (_, i) => (s + i) ** m); const D = []; let ok = true; for (let i = 0; i < n; i++) { const v = N[i] * sh[i][1] / sh[i][0]; if (!Number.isInteger(v)) { ok = false; break; } D.push(v); } if (!ok || !isArith(D)) continue; const nd = D[n - 1] + (D[1] - D[0]); if (nd > 0) out.push([N[n], nd]); } return out; },
    say: (N, D, par) => `分子${N.join("、")}，即${N.map((_, i) => `${par.s + i}${par.m === 2 ? "²" : "³"}`).join("、")}；分母${D.join("、")}，每次加${D[1] - D[0]}` },
  { id: "powD", name: "分母是平方数（或平方数＋1），分子等差",
    eye: "分母里有平方数（4、9、16……）或平方数加1（2、5、10、17……），提示把分母凑成平方数列，再看分子。",
    gen(R) { const s = R.int(1, 4), c = R.pick([0, 1]), a = R.int(1, 6), d = R.int(1, 3); return { N: (i) => a + i * d, D: (i) => (s + i) ** 2 + c, par: { s, c } }; },
    fit(sh) { const out = [], n = sh.length; for (const c of [-1, 0, 1]) for (let s = 1; s <= 7; s++) { const D = Array.from({ length: n + 1 }, (_, i) => (s + i) ** 2 + c); if (D[0] <= 0) continue; const N = []; let ok = true; for (let i = 0; i < n; i++) { const v = D[i] * sh[i][0] / sh[i][1]; if (!Number.isInteger(v)) { ok = false; break; } N.push(v); } if (!ok || !isArith(N)) continue; const nn = N[n - 1] + (N[1] - N[0]); if (nn > 0) out.push([nn, D[n]]); } return out; },
    say: (N, D, par) => `分母${D.join("、")}，即${D.map((_, i) => `${par.s + i}²${par.c ? "＋1" : ""}`).join("、")}；分子${N.join("、")}，每次加${N[1] - N[0]}` },
  { id: "sqc", name: "分母＝分子²＋常数",
    eye: "分母都比分子的平方多（或少）一点，提示看分子、分母之间的关系：分母＝分子²＋常数。",
    gen(R) { const a = R.int(1, 4), d = R.int(1, 2), c = R.pick([1, 1, -1, 2]); return { N: (i) => a + i * d, D: (i) => (a + i * d) ** 2 + c, par: { c } }; },
    fit: (sh) => fitSeq(sh, (N0, D0, N1, D1, n) => { const c = D0 - N0 * N0; if (D1 !== N1 * N1 + c || N1 === N0) return null; const d = N1 - N0; return Array.from({ length: n + 1 }, (_, i) => { const N = N0 + i * d; return [N, N * N + c]; }); }),
    say: (N, D, par) => `分子${N.join("、")}，每次加${N[1] - N[0]}；分母${D.join("、")}，正好是分子的平方${par.c > 0 ? "加" + par.c : "减" + -par.c}` },
  { id: "chain", name: "前项分母＝后项分子，分母－分子成等差",
    eye: "前一项的分母和后一项的分子相同（还原后看），分数首尾相连，提示再看每项分母比分子多几。",
    gen(R) { const N0 = R.int(1, 5), g0 = R.int(1, 3), h = R.int(1, 2); const N = [N0], D = [N0 + g0]; for (let i = 1; i < 8; i++) { N.push(D[i - 1]); D.push(N[i] + g0 + i * h); } return { N: (i) => N[i], D: (i) => D[i], par: { g0, h } }; },
    fit(sh) { const out = [], n = sh.length; for (let k0 = 1; k0 <= FK; k0++) { const N = [k0 * sh[0][0]], D = [k0 * sh[0][1]]; let ok = true; for (let i = 1; i < n; i++) { const k = D[i - 1] / sh[i][0]; if (!Number.isInteger(k)) { ok = false; break; } N.push(D[i - 1]); D.push(k * sh[i][1]); } if (!ok) continue; const g = D.map((v, i) => v - N[i]); if (!isArith(g) || g[1] === g[0]) continue; const gn = g[n - 1] + (g[1] - g[0]); out.push([D[n - 1], D[n - 1] + gn]); } return out; },
    say: (N, D) => { const g = D.map((v, i) => v - N[i]); return `前一项的分母就是后一项的分子；每项分母比分子多${g.join("、")}，每次多加${g[1] - g[0]}`; } },
  { id: "fibA", name: "后项分子＝前项分母，后项分母＝前项分子＋分母",
    eye: "前一项的分母就是后一项的分子，后一项的分母又比分子大不少，提示看前一项分子、分母的和。",
    gen(R) { const N0 = R.int(1, 3), D0 = N0 + R.int(1, 3); const N = [N0], D = [D0]; for (let i = 1; i < 8; i++) { N.push(D[i - 1]); D.push(N[i - 1] + D[i - 1]); } return { N: (i) => N[i], D: (i) => D[i], par: {} }; },
    fit(sh) { const out = [], n = sh.length; for (let k0 = 1; k0 <= FK; k0++) { const N = [k0 * sh[0][0]], D = [k0 * sh[0][1]]; for (let i = 1; i <= n; i++) { N.push(D[i - 1]); D.push(N[i - 1] + D[i - 1]); } if (sh.every((x, i) => feq([N[i], D[i]], x))) out.push([N[n], D[n]]); } return out; },
    say: () => "后一项的分子＝前一项的分母，后一项的分母＝前一项的分子＋分母" },
  { id: "fibB", name: "后项分子＝前项分子＋分母，分母＝新分子＋前项分母",
    eye: "分子、分母增长都很快，后一项的分子正好等于前一项分子、分母之和，提示分子分母交叉递推。",
    gen(R) { const N0 = R.int(1, 2), D0 = N0 + R.int(1, 2); const N = [N0], D = [D0]; for (let i = 1; i < 8; i++) { N.push(N[i - 1] + D[i - 1]); D.push(N[i] + D[i - 1]); } return { N: (i) => N[i], D: (i) => D[i], par: {} }; },
    fit(sh) { const out = [], n = sh.length; for (let k0 = 1; k0 <= FK; k0++) { const N = [k0 * sh[0][0]], D = [k0 * sh[0][1]]; for (let i = 1; i <= n; i++) { N.push(N[i - 1] + D[i - 1]); D.push(N[i] + D[i - 1]); } if (sh.every((x, i) => feq([N[i], D[i]], x))) out.push([N[n], D[n]]); } return out; },
    say: () => "后一项的分子＝前一项的分子＋分母，后一项的分母＝这个新分子＋前一项的分母" },
  { id: "geo", name: "分子等比，分母等差（或分母＝分子＋常数）",
    eye: "分子1、2、4、8（或1、3、9）成倍增长，分母变化平缓，提示分子、分母分开看。",
    gen(R) { const N0 = R.int(1, 3), r = R.pick([2, 2, 3]), plus = R() < 0.4, b = R.int(2, 9), e = R.int(1, 4), c = R.int(1, 5); return { N: (i) => N0 * r ** i, D: (i) => (plus ? N0 * r ** i + c : b + i * e), par: { r, plus, c } }; },
    fit: (sh) => fitSeq(sh, (N0, D0, N1, D1, n) => { const r = N1 / N0; if (r !== 2 && r !== 3) return null; const a = Array.from({ length: n + 1 }, (_, i) => [N0 * r ** i, D0 + i * (D1 - D0)]); return a; }).concat(fitSeq(sh, (N0, D0, N1, D1, n) => { const r = N1 / N0, c = D0 - N0; if ((r !== 2 && r !== 3) || D1 - N1 !== c) return null; return Array.from({ length: n + 1 }, (_, i) => [N0 * r ** i, N0 * r ** i + c]); })),
    say: (N, D, par) => `分子${N.join("、")}，每次乘${par.r}；分母${D.join("、")}，` + (par.plus ? `每项都比分子多${par.c}` : `每次加${D[1] - D[0]}`) },
  { id: "quot", name: "后项÷前项成等差（作商）",
    eye: "相邻两项之间的倍数关系明显（有的变大、有的不变），整数、分数混在一起，提示作商：后项÷前项。",
    gen(R) { const v0 = R.int(1, 9), r0 = R.pick([[1, 3], [1, 2], [2, 3], [1, 1], [3, 2], [2, 1], [4, 3]]), dr = R.pick([[1, 2], [1, 2], [1, 3], [1, 1], [1, 6]]); const V = [[v0, 1]]; let r = r0; for (let i = 1; i < 8; i++) { const p = V[i - 1]; V.push(fred(p[0] * r[0], p[1] * r[1])); r = fred(r[0] * dr[1] + dr[0] * r[1], r[1] * dr[1]); } return { N: (i) => V[i][0], D: (i) => V[i][1], par: { r0, dr } }; },
    fit(sh) { const n = sh.length; if (n < 4) return []; const r = []; for (let i = 1; i < n; i++) r.push(fred(sh[i][0] * sh[i - 1][1], sh[i][1] * sh[i - 1][0])); const dd = []; for (let i = 1; i < r.length; i++) dd.push(fred(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1], r[i][1] * r[i - 1][1])); if (!dd.every((x) => feq(x, dd[0])) || dd[0][0] === 0) return []; const last = r[r.length - 1], nr = fred(last[0] * dd[0][1] + dd[0][0] * last[1], last[1] * dd[0][1]); if (nr[0] <= 0) return []; return [fred(sh[n - 1][0] * nr[0], sh[n - 1][1] * nr[1])]; },
    say: null },
];
function fitDiff(sh) {               // 防误判：数值本身等差、或一次差成等差，也算一种解释
  const n = sh.length, sub = (x, y) => fred(x[0] * y[1] - y[0] * x[1], x[1] * y[1]), add = (x, y) => fred(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
  const d1 = []; for (let i = 1; i < n; i++) d1.push(sub(sh[i], sh[i - 1]));
  if (d1.every((x) => feq(x, d1[0]))) return [add(sh[n - 1], d1[0])];
  const d2 = []; for (let i = 1; i < d1.length; i++) d2.push(sub(d1[i], d1[i - 1]));
  if (d2.length >= 2 && d2.every((x) => feq(x, d2[0])) && d2[0][0] !== 0) return [add(sh[n - 1], add(d1[d1.length - 1], d2[0]))];
  return [];
}
function fitQuad(sh) {               // 防误判：反约分后分子、分母各是一次或二次数列（二级等差）也算一种解释
  const out = [], n = sh.length;
  for (let k0 = 1; k0 <= FK; k0++) for (let k1 = 1; k1 <= FK; k1++) for (let k2 = 1; k2 <= FK; k2++) {
    const N = [k0 * sh[0][0], k1 * sh[1][0], k2 * sh[2][0]], D = [k0 * sh[0][1], k1 * sh[1][1], k2 * sh[2][1]];
    for (let i = 3; i <= n; i++) { N.push(3 * N[i - 1] - 3 * N[i - 2] + N[i - 3]); D.push(3 * D[i - 1] - 3 * D[i - 2] + D[i - 3]); }
    let ok = true;
    for (let i = 0; i <= n && ok; i++) { if (!(N[i] > 0 && D[i] > 0)) ok = false; else if (i < n && !feq([N[i], D[i]], sh[i])) ok = false; }
    if (ok) out.push([N[n], D[n]]);
  }
  return out;
}
const FRAC_W = { ad: 13, pow: 15, powD: 10, sqc: 19, chain: 10, fibA: 3.5, fibB: 4, geo: 18, quot: 22 };
function genFrac(seed) {
  const R = rng(seed);
  const pickT = () => { const tot = FRAC.reduce((s, X) => s + FRAC_W[X.id], 0); let x = R() * tot; for (const X of FRAC) { x -= FRAC_W[X.id]; if (x < 0) return X; } return FRAC[0]; };
  for (let tries = 0; tries < 300; tries++) {
    const T = pickT();
    const g = T.gen(R);
    const n = T.id === "fibB" ? 4 : T.id === "quot" ? 5 : R.pick([4, 5, 5, 5, 5]);
    const N = [], D = [];
    let bad = false;
    for (let i = 0; i <= n + 1; i++) { const a = g.N(i), b = g.D(i); if (!(a > 0 && b > 0) || a > 600 || b > 600) { bad = true; break; } N.push(a); D.push(b); }
    if (bad) continue;
    const sh = N.slice(0, n).map((a, i) => fred(a, D[i]));
    const ans = fred(N[n], D[n]);
    if (Math.max(ans[0], ans[1]) > 999) continue;
    const disp = sh.map(([a, b]) => (b === 1 ? String(a) : `${a}/${b}`));
    if (new Set(disp).size < n - 1) continue;                                 // 重复项太多
    if (N.slice(0, n).some((a, i) => gcd(a, D[i]) > FK)) continue;            // 反约分只乘到6倍，像真题
    const reduced = N.slice(0, n).filter((a, i) => gcd(a, D[i]) > 1).length;
    if (T.id !== "quot" && T.id !== "fibA" && T.id !== "fibB") { if (reduced > 2) continue; if (reduced === 0 && R() < 0.8) continue; }
    if (sh.every(([, b]) => b === 1)) continue;                              // 全是整数就不是分数数列了
    // 唯一性
    const preds = FRAC.flatMap((X) => X.fit(sh)).concat(fitDiff(sh), n >= 5 ? fitQuad(sh) : []);   // 只给4项时二次拟合自由度太大，容易凑出怪解，不用
    if (!preds.some((p) => feq(p, ans))) continue;                          // 自己的模板也要能拟合出来
    if (!preds.every((p) => feq(p, ans))) continue;
    // 干扰项
    const step = (arr) => arr[n] - arr[n - 1];
    const qd = [];                                                           // 作商题的干扰项：重复上一个商、把商当答案
    if (T.id === "quot") {
      const rr = (i) => fred(N[i] * D[i - 1], D[i] * N[i - 1]); const r1 = rr(n - 1), r2 = rr(n), dr = g.par.dr, r3 = fred(r2[0] * dr[1] + dr[0] * r2[1], r2[1] * dr[1]);
      qd.push(fred(N[n - 1] * r1[0], D[n - 1] * r1[1]), r2, fred(N[n - 1] * r3[0], D[n - 1] * r3[1]), fred(N[n - 1] * r2[1] + r2[0] * D[n - 1], D[n - 1] * r2[1]));
    }
    const cands = qd.concat([[N[n] + step(N), D[n]], [N[n], D[n] + step(D)], [N[n] - step(N), D[n]], [N[n], D[n] - step(D)], [N[n] + 1, D[n] + 1], [N[n] - 1, D[n] - 1], [N[n + 1], D[n + 1]], [D[n], N[n]], [N[n] + step(N), D[n] + step(D)], [N[n] + 2, D[n]], [N[n], D[n] + 2]]);
    const opts = [ans];
    for (const c of (T.id === "quot" ? R.shuffle(qd).concat(R.shuffle(cands.slice(qd.length))) : R.shuffle(cands))) {
      if (opts.length >= 4) break;
      if (!(c[0] > 0 && c[1] > 0) || Math.max(c[0], c[1]) > 999) continue;
      const v = fred(c[0], c[1]);
      if (v[1] === 1 && ans[1] !== 1 && R() < 0.7) continue;               // 答案是分数时，少给整数干扰项
      if (opts.some((o) => feq(o, v))) continue;
      opts.push(v);
    }
    if (opts.length < 4) continue;
    opts.sort((x, y) => x[0] * y[1] - y[0] * x[1]);
    const optStr = opts.map(([a, b]) => (b === 1 ? String(a) : `${a}/${b}`));
    const answer = LET[opts.findIndex((o) => feq(o, ans))];
    // 解析
    const uni = N.slice(0, n).map((a, i) => `${a}/${D[i]}`);
    const changed = N.slice(0, n).map((a, i) => (gcd(a, D[i]) > 1 ? `${disp[i]}＝${a}/${D[i]}` : null)).filter(Boolean);
    const hasInt = sh.some(([, b]) => b === 1);
    let eye = T.eye, deriv;
    if (T.id === "quot") {
      const r = []; for (let i = 1; i <= n; i++) r.push(fred(N[i] * D[i - 1], D[i] * N[i - 1]));
      const rs = r.map(([a, b]) => (b === 1 ? String(a) : `${a}/${b}`));
      deriv = `后项÷前项依次为：${rs.slice(0, n - 1).join("、")}，是公差为${fstr(g.par.dr[0], g.par.dr[1])}的等差数列，下一个商是${rs[n - 1]}。\n所求项＝${disp[n - 1]}×${rs[n - 1]}＝${fstr(N[n], D[n])}。故选${answer}。`;
    } else {
      const Nn = N.slice(0, n), Dn = D.slice(0, n);
      deriv = (changed.length ? `先把各项还原成统一形式（${changed.join("，")}）：` : "各项写成分数：") + `${uni.join("，")}。\n${T.say(Nn, Dn, g.par)}。\n所求项为${N[n]}/${D[n]}` + (gcd(N[n], D[n]) > 1 ? `＝${fstr(N[n], D[n])}` : "") + `。故选${answer}。`;
      if (changed.length || hasInt) eye = (hasInt ? "数列里整数、分数混在一起，整数要先写成分数；" : "有的项是约过分的；") + T.eye;
    }
    const trapOpt = (val) => { const i = opts.findIndex((o) => feq(o, val)); return i >= 0 ? LET[i] : null; };
    const half = trapOpt([N[n] + step(N), D[n]]) || trapOpt([N[n], D[n] + step(D)]) || trapOpt([N[n] - step(N), D[n]]) || trapOpt([N[n], D[n] - step(D)]);
    const SPEC = {
      ad: "分子、分母要分开各推一步，再合起来。",
      pow: `分子是${g.par && g.par.m === 3 ? "立方" : "平方"}数时先写出底数，底数接着加1再${g.par && g.par.m === 3 ? "立方" : "平方"}。`,
      powD: "分母写成平方数（加1）时先写出底数，底数接着加1。",
      sqc: "分母要和本项的分子比（分子²＋常数），不是和前一项比。",
      chain: "分母比分子多的数是逐项递增的，要接着加，不能当成固定差。",
      fibA: "后一项的分母是“前一项分子＋分母”，先定分子（＝前一项分母），再算分母。",
      fibB: "先算新分子（前一项分子＋分母），再用“新分子＋前一项分母”算分母，顺序不能乱。",
      geo: "分子按倍数增长、分母按差增长，两边规律不同，要分开推。" };
    let trap;
    if (T.id === "quot") trap = "整数、分数混在一起时，分子分母分开看往往找不到规律；倍数关系明显就作商。商算出来后要乘回去，别把下一个商当成答案" + (trapOpt(fred(N[n] * D[n - 1], D[n] * N[n - 1])) ? `（${trapOpt(fred(N[n] * D[n - 1], D[n] * N[n - 1]))}项就是下一个商）` : "") + "。";
    else trap = (changed.length ? `不还原直接看约分后的样子（${disp.join("，")}），分子、分母都乱；反约分时乘几，要以“让分子或分母接上规律”为准。` : "") + SPEC[T.id] + (half ? `分子、分母只推对一个，会误选${half}。` : "");
    if (T.id !== "quot" && gcd(N[n], D[n]) > 1) trap += `所求项${N[n]}/${D[n]}要约成最简分数${fstr(N[n], D[n])}再对选项。`;
    return { k: "frac", s: seed, v: GEN_VER, type: "数推", sub: "分数数列", tag: T.name,
      stem: disp.join("，") + "，（　　）", opts: optStr, answer, exp: { 题眼: eye, 推导: deriv, 易错: trap } };
  }
  return null;
}
// ===== 5. 样式运算：三幅图的关系（叠加、去同存异、求同、黑白运算） =====
// 两组图：第一组 A、B、C＝A∘B，第二组 D、E、？；九宫格：前两行给出规律（按行，少数按列），第三行求问号。
// 规则必须由给出的完整组唯一确定：四种组合（黑黑、黑白、白黑、白白）都要在完整组里出现过；九宫格还要排除“换个方向也说得通”。
const STY = [
  { id: "xor", w: 3, name: "去同存异（相同消去、不同留下）", f: (a, b) => a ^ b },
  { id: "or", w: 2, name: "叠加（有一幅黑就黑）", f: (a, b) => a | b },
  { id: "and", w: 2, name: "求同（两幅都黑才黑）", f: (a, b) => a & b },
  { id: "xnor", w: 1.5, name: "同则黑、异则白", f: (a, b) => 1 - (a ^ b) },
  { id: "nor", w: 1, name: "都白才黑", f: (a, b) => 1 - (a | b) },
  { id: "sub", w: 1, name: "第一幅去掉第二幅的黑格", f: (a, b) => a & (1 - b) },
];
const CN = (v) => (v ? "黑" : "白");
function styTable(pairs) {               // pairs: [[a,b,c]…]，一致就返回 {"00":c…}，矛盾返回 null
  const t = {};
  for (const [a, b, c] of pairs) { const k = `${a}${b}`; if (k in t && t[k] !== c) return null; t[k] = c; }
  return t;
}
function genSty(seed) {
  const R = rng(seed);
  const pickRule = () => { const tot = STY.reduce((x, r) => x + r.w, 0); let v = R() * tot; for (const r of STY) { v -= r.w; if (v < 0) return r; } return STY[0]; };
  for (let tries = 0; tries < 500; tries++) {
    const n = R.pick([3, 3, 4]), fmt = R.pick(["two", "nine", "nine"]), dir = fmt === "nine" && R() < 0.3 ? "col" : "row";
    const rule = pickRule();
    const rnd = () => Array.from({ length: n }, () => Array.from({ length: n }, () => (R() < 0.5 ? 1 : 0)));
    const op = (A, B) => A.map((row, i) => row.map((v, j) => rule.f(v, B[i][j])));
    const dens = (g) => g.flat().reduce((x, v) => x + v, 0) / (n * n);
    // M[r][c]：九宫格第 r 行第 c 幅（两组图只用第0、1行，各3幅）
    const rows = fmt === "two" ? 2 : 3, M = [];
    for (let r = 0; r < rows; r++) M.push([rnd(), rnd(), null]);
    if (dir === "row") for (let r = 0; r < rows; r++) M[r][2] = op(M[r][0], M[r][1]);
    else { for (let c = 0; c < 3; c++) { if (c === 2) { M[0][2] = rnd(); M[1][2] = rnd(); } M[2][c] = op(M[0][c], M[1][c]); } }
    const ans = dir === "row" ? M[rows - 1][2] : M[2][2];
    const all = M.flat();
    if (all.some((g) => dens(g) < 0.2 || dens(g) > 0.8)) continue;
    // 完整组里的组合
    const pairs = [];
    if (dir === "row") { for (let r = 0; r < rows - 1; r++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pairs.push([M[r][0][i][j], M[r][1][i][j], M[r][2][i][j]]); }
    else { for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) pairs.push([M[0][c][i][j], M[1][c][i][j], M[2][c][i][j]]); }
    const tb = styTable(pairs);
    if (!tb || Object.keys(tb).length < 4) continue;                     // 四种组合都要出现，规则才唯一
    // 换个方向也说得通的，换一道
    if (fmt === "nine") {
      const alt = [];
      if (dir === "row") { for (let c = 0; c < 2; c++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) alt.push([M[0][c][i][j], M[1][c][i][j], M[2][c][i][j]]); }
      else { for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) alt.push([M[r][0][i][j], M[r][1][i][j], M[r][2] ? M[r][2][i][j] : 0]); }
      if (styTable(alt)) continue;
    }
    // 选项：正确图＋用错规则的图＋改一两格的图
    const key = (g) => g.flat().join("");
    const [Q1, Q2] = dir === "row" ? [M[rows - 1][0], M[rows - 1][1]] : [M[0][2], M[1][2]];
    const cand = [];
    for (const r2 of R.shuffle(STY)) if (r2.id !== rule.id) { const g = Q1.map((row, i) => row.map((v, j) => r2.f(v, Q2[i][j]))); cand.push({ g, why: `用的是“${r2.name}”` }); }
    const flip = (g, k) => { const h2 = g.map((row) => row.slice()); const idx = R.shuffle(Array.from({ length: n * n }, (_, q) => q)).slice(0, k); for (const q of idx) h2[Math.floor(q / n)][q % n] ^= 1; return h2; };
    const opts = [{ g: ans, why: "" }];
    const pool = [cand[0], { g: flip(ans, 1), why: "" }, cand[1], { g: flip(ans, 2), why: "" }, cand[2], { g: flip(ans, 1), why: "" }];
    for (const c of pool) { if (opts.length >= 4) break; if (!c || opts.some((o) => key(o.g) === key(c.g)) || dens(c.g) === 0 || dens(c.g) === 1) continue; opts.push(c); }
    if (opts.length < 4) continue;
    const order = R.shuffle([0, 1, 2, 3]), O = order.map((k) => opts[k]), answer = LET[order.indexOf(0)];
    const diffSay = (g) => { const d = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (g[i][j] !== ans[i][j]) d.push(`第${i + 1}行第${j + 1}格应为${CN(ans[i][j])}`); return d.slice(0, 2).join("、"); };
    const optSay = O.map((o, k) => (k === order.indexOf(0) ? null : `${LET[k]}项${o.why ? o.why + "，" : ""}${diffSay(o.g)}`)).filter(Boolean).join("；");
    const tableSay = ["11", "10", "01", "00"].map((k) => `${CN(+k[0])}＋${CN(+k[1])}＝${CN(tb[k])}`).join("，");
    const where = fmt === "two" ? "第一组三幅图" : dir === "row" ? "第一行" : "第一列";
    const verify = fmt === "two" ? "" : dir === "row" ? "第二行照样成立。" : "第二列照样成立。";
    const colNote = dir === "col" ? "先按行看，第一行前两幅叠起来得不到第三幅（逐格一对就有矛盾）；换成按列看（上＋中＝下）。" : "";
    const nBlack = ans.flat().reduce((x, v) => x + v, 0);
    return { k: "sty", s: seed, v: GEN_VER, type: "图推", sub: "样式运算", tag: rule.name + (dir === "col" ? "（按列）" : ""),
      fig: { n, fmt, dir, M: M.map((row) => row.map((g) => g)), opts: O.map((o) => o.g) },
      stem: fmt === "two" ? "左边一组三幅图有一个规律，右边一组照同样的规律。从四个选项中选出最合适的一个填入问号处：" : "从四个选项中选出最合适的一个填入问号处，使九宫格呈现一定的规律性：",
      opts: LET.slice(), answer,
      exp: { 题眼: "每幅图都是同样的方格，轮廓完全相同，只有黑白不同，黑格个数又没有规律，提示样式运算：把前两幅同一位置的格子叠起来，看第三幅这一格变成什么颜色。",
        推导: `${colNote}${where}逐格对照：${tableSay}，即${rule.name}。${verify}\n问号处按同样的规则逐格算：${dir === "row" ? (fmt === "two" ? "右边一组前两幅" : "第三行前两幅") : "第三列上、中两幅"}叠起来，得到${nBlack}个黑格的图，${answer}项符合。${optSay}。`,
        易错: rule.id === "xor" ? "去同存异是“相同的消去”：黑＋黑也变白，别当成叠加；白＋白始终是白。" : rule.id === "or" ? "叠加时只要有一幅是黑就是黑，黑＋黑仍是黑，别当成去同存异把它消掉。" : rule.id === "and" ? "求同只留两幅都黑的格子，黑＋白要变白；第三幅明显比前两幅都少黑格，就先试求同、去同存异。" : rule.id === "xnor" ? "白＋白也会变黑，只盯黑格会看漏；四种组合（黑黑、黑白、白黑、白白）要逐一核对。" : rule.id === "nor" ? "黑格出现在前两幅都没涂的位置，是“都白才黑”；四种组合逐一核对，别只看黑格。" : "这条规则分前后：第一幅的黑格去掉第二幅也黑的部分，顺序换了答案就变，所以要分清哪幅在前。" } };
  }
  return null;
}
const GENS = { rec: genRec, tab: genTab, pts: (s) => genPts(s, "all"), ptscl: (s) => genPts(s, "cl"), ptsT: (s) => genPts(s, "T"), ptsX: (s) => genPts(s, "X"), ptsIn: (s) => genPts(s, "in"), ptsFr: (s) => genPts(s, "fr"), grid: genGrid, frac: genFrac, sty: genSty };
if (typeof module !== "undefined") module.exports = { GENS, rng, analyze, REC, TAB, recFits, tabFits, FRAC, fitDiff, fitQuad, fred };
