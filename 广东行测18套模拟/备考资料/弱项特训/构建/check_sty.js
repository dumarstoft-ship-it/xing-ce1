// 独立复核样式运算：16种二元黑白规则 × 按行/按列，凡是和完整组一致的，都算出问号处，看是否只指向答案那一项。
const G = require("./gen.js");
const FN = Array.from({ length: 16 }, (_, m) => (a, b) => (m >> (a * 2 + b)) & 1);
let bad = 0, tot = 0;
for (let s = 1; s <= Number(process.argv[2] || 3000); s++) {
  const q = G.GENS.sty(s); if (!q) continue; tot++;
  const { n, fmt, M, opts } = q.fig, rows = fmt === "two" ? 2 : 3;
  const key = (g) => g.flat().join("");
  const preds = new Set();
  const dirs = fmt === "two" ? ["row"] : ["row", "col"];
  for (const d of dirs) for (const f of FN) {
    let ok = true;
    const grp = d === "row" ? Array.from({ length: rows - 1 }, (_, r) => [M[r][0], M[r][1], M[r][2]]) : [0, 1].map((c) => [M[0][c], M[1][c], M[2][c]]);
    for (const [A, B, C] of grp) for (let i = 0; i < n && ok; i++) for (let j = 0; j < n; j++) if (f(A[i][j], B[i][j]) !== C[i][j]) { ok = false; break; }
    if (!ok) continue;
    const [A, B] = d === "row" ? [M[rows - 1][0], M[rows - 1][1]] : [M[0][2], M[1][2]];
    preds.add(key(A.map((row, i) => row.map((v, j) => f(v, B[i][j])))));
  }
  const ansKey = key(opts[q.answer.charCodeAt(0) - 65]);
  const hitOther = opts.filter((o, i) => LETTER(i) !== q.answer && preds.has(key(o))).length;
  if (preds.size !== 1 || !preds.has(ansKey) || hitOther) { bad++; if (bad < 5) console.log("seed", s, q.tag, "preds", preds.size, "ans in", preds.has(ansKey)); }
}
function LETTER(i) { return "ABCD"[i]; }
console.log(`共${tot}题，复核不过${bad}题`);
