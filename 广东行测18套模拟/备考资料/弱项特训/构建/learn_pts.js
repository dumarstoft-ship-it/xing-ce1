// 数交点图解：示意图的线条由本文件给出，交点由程序算出（不手填），输出 learn_pts.json 给页面画图。
// 交点种类：交叉＝十字交叉点，T形，拐角，多线＝几条线交于一点，曲直＝直线与圆的交点，切点，曲曲＝两圆的交点。
const fs = require("fs");
const G = require("./gen.js");

function lineLine(p, q) {
  const [x1, y1, x2, y2] = p, [x3, y3, x4, y4] = q;
  const d = (x2 - x1) * (y4 - y3) - (y2 - y1) * (x4 - x3);
  if (Math.abs(d) < 1e-9) return null;
  const tp = ((x3 - x1) * (y4 - y3) - (y3 - y1) * (x4 - x3)) / d, tq = ((x3 - x1) * (y2 - y1) - (y3 - y1) * (x2 - x1)) / d;
  const e = 1e-6;
  if (tp < -e || tp > 1 + e || tq < -e || tq > 1 + e) return null;
  return { x: x1 + tp * (x2 - x1), y: y1 + tp * (y2 - y1), endP: tp < 1e-4 || tp > 1 - 1e-4, endQ: tq < 1e-4 || tq > 1 - 1e-4 };
}
function compute(fig) {
  const segs = fig.segs || [], circles = fig.circles || [];
  const raw = [];        // {x,y,kind,lines:Set}
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const r = lineLine(segs[i], segs[j]); if (!r) continue;
    raw.push({ x: r.x, y: r.y, kind: r.endP && r.endQ ? "拐角" : r.endP || r.endQ ? "T形" : "交叉", lines: new Set(["s" + i, "s" + j]) });
  }
  for (let c = 0; c < circles.length; c++) {
    const C = circles[c];
    for (let i = 0; i < segs.length; i++) {
      const [x1, y1, x2, y2] = segs[i], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy;
      const t0 = ((C.x - x1) * dx + (C.y - y1) * dy) / L2, px = x1 + t0 * dx, py = y1 + t0 * dy, dist = Math.hypot(C.x - px, C.y - py);
      if (Math.abs(dist - C.r) < 0.05) { if (t0 > -1e-6 && t0 < 1 + 1e-6) raw.push({ x: px, y: py, kind: "切点", lines: new Set(["s" + i, "c" + c]) }); continue; }
      if (dist > C.r) continue;
      const h = Math.sqrt(C.r * C.r - dist * dist) / Math.sqrt(L2);
      for (const t of [t0 - h, t0 + h]) if (t > -1e-4 && t < 1 + 1e-4) raw.push({ x: x1 + t * dx, y: y1 + t * dy, kind: "曲直", lines: new Set(["s" + i, "c" + c]) });
    }
    for (let k = c + 1; k < circles.length; k++) {
      const D = circles[k], d = Math.hypot(D.x - C.x, D.y - C.y);
      if (d > C.r + D.r || d < Math.abs(C.r - D.r)) continue;
      const a = (C.r * C.r - D.r * D.r + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, C.r * C.r - a * a)), mx = C.x + a * (D.x - C.x) / d, my = C.y + a * (D.y - C.y) / d;
      for (const sg of [-1, 1]) raw.push({ x: mx + sg * hh * (D.y - C.y) / d, y: my - sg * hh * (D.x - C.x) / d, kind: "曲曲", lines: new Set(["c" + c, "c" + k]) });
    }
  }
  const pts = [];
  for (const r of raw) {
    const m = pts.find((p) => Math.hypot(p.x - r.x, p.y - r.y) < 0.8);
    if (m) { for (const l of r.lines) m.lines.add(l); if (m.kind !== r.kind) m.mixed = true; } else pts.push({ ...r, lines: new Set(r.lines) });
  }
  for (const p of pts) if (p.lines.size >= 3 && !["曲直", "切点", "曲曲"].includes(p.kind)) p.kind = "多线";
  for (const p of pts) if (p.kind === "曲直") p.end = segs.some((sg) => Math.hypot(sg[0] - p.x, sg[1] - p.y) < 0.8 || Math.hypot(sg[2] - p.x, sg[3] - p.y) < 0.8);
  // 悬空的线头（不在任何交点上）
  const free = [];
  for (const s of segs) for (const [ex, ey] of [[s[0], s[1]], [s[2], s[3]]]) if (!pts.some((p) => Math.hypot(p.x - ex, p.y - ey) < 0.8)) free.push({ x: ex, y: ey });
  const out = { w: fig.w || 100, h: fig.h || 70, segs, circles, pts: pts.map((p) => ({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), kind: p.kind, n: p.lines.size, end: p.end ? 1 : 0 })), free: fig.showFree === false ? [] : free, notes: fig.notes || [], dot: fig.dot || null };
  if (fig.frame) out.frame = fig.frame;       // 外框的线段序号，用来区分框上、框内
  if (fig.frame) for (const p of out.pts) p.onFrame = fig.frame.some((i) => { const [x1, y1, x2, y2] = segs[i]; const dx = x2 - x1, dy = y2 - y1, t = ((p.x - x1) * dx + (p.y - y1) * dy) / (dx * dx + dy * dy); return t > -1e-3 && t < 1 + 1e-3 && Math.hypot(x1 + t * dx - p.x, y1 + t * dy - p.y) < 0.5; });
  return out;
}
const cnt = (f, kinds) => f.pts.filter((p) => kinds.includes(p.kind)).length;
const R = {};

// ---------- 一、交点长什么样 ----------
R.kinds = [
  { title: "十字交叉点", fig: { segs: [[18, 14, 82, 56], [18, 56, 82, 14]] }, text: "两条线互相穿过，四个方向都有线伸出去。数1个。" },
  { title: "T形点", fig: { segs: [[12, 20, 88, 20], [50, 20, 50, 60]] }, text: "一条线的线头落在另一条线的中间。数1个。竖线下面那个线头是悬空的，不算。" },
  { title: "拐角", fig: { segs: [[50, 8, 86, 62], [86, 62, 14, 62], [14, 62, 50, 8]] }, text: "两条线的线头碰在一起。三角形有3个拐角，数3个。" },
  { title: "几条线交于一点", fig: { segs: [[12, 35, 88, 35], [32, 8, 68, 62], [68, 8, 32, 62]] }, text: "三条线交在同一点，只数1个，不是3个。" },
  { title: "直线穿过圆", fig: { segs: [[8, 44, 92, 26]], circles: [{ x: 50, y: 35, r: 20 }] }, text: "一进一出，数2个（曲直交点）。" },
  { title: "线头搭在圆上", fig: { segs: [[8, 35, 30, 35]], circles: [{ x: 50, y: 35, r: 20 }] }, text: "线头正好落在圆上，数1个（曲直交点）。" },
  { title: "切点", fig: { segs: [[8, 16, 92, 16]], circles: [{ x: 50, y: 37, r: 21 }] }, text: "直线只碰圆一下、不穿过。数交点时也算1个；题目专门考切点时，只数这种点。" },
  { title: "两个圆相交", fig: { segs: [], circles: [{ x: 38, y: 35, r: 19 }, { x: 62, y: 35, r: 19 }] }, text: "两个圆交出2个点。圆、椭圆自己身上没有交点。" },
  { title: "这些都不算", fig: { segs: [[10, 22, 58, 22], [64, 8, 64, 62], [14, 40, 40, 60]] }, text: "左上横线的右端离竖线还差一点，没碰到，不算；悬空的线头（灰色小圆圈）都不算。真题图里离得很近的地方要看仔细。" },
];
for (const k of R.kinds) k.fig = compute(k.fig);

// ---------- 二、四步数法 ----------
const demo = compute({ w: 120, h: 90, segs: [[10, 10, 110, 10], [110, 10, 110, 80], [110, 80, 10, 80], [10, 80, 10, 10], [10, 10, 110, 80], [60, 10, 60, 80], [10, 60, 60, 60], [86, 26, 110, 40]] });
R.demo = { fig: demo, steps: [
  { kinds: ["拐角"], title: "① 先数拐角", text: `两条线的线头碰在一起的点：右上角、左下角，共${cnt(demo, ["拐角"])}个。左上角、右下角还连着那条斜线，是三条线交于一点，放到第④步。` },
  { kinds: ["T形"], title: "② 再数T形点", text: `每条线走到它的两个线头：落在别的线中间就记1个。竖线上下两头、短横线左右两头、右边短斜线的右端，共${cnt(demo, ["T形"])}个。短斜线左上那个线头是悬空的，不算。` },
  { kinds: ["交叉"], title: "③ 再数十字交叉点", text: `线和线互相穿过的点：竖线和长斜线交叉，${cnt(demo, ["交叉"])}个。` },
  { kinds: ["多线"], title: "④ 几条线交于一点", text: `左上角、右下角各有三条线（两条边和斜线），每处只数1个，共${cnt(demo, ["多线"])}个。` },
  { kinds: ["拐角", "T形", "交叉", "多线"], title: "⑤ 合起来", text: `${cnt(demo, ["拐角"])}＋${cnt(demo, ["T形"])}＋${cnt(demo, ["交叉"])}＋${cnt(demo, ["多线"])}＝${demo.pts.length}个。数完在图上点一遍复核。` },
] };

// ---------- 三、七种考法 ----------
const tri = [[50, 8, 86, 66], [86, 66, 14, 66], [14, 66, 50, 8]];
const f3 = compute({ w: 100, h: 74, segs: tri });
const f4 = compute({ w: 100, h: 74, segs: [...tri, [50, 8, 50, 66]] });
const f5 = compute({ w: 100, h: 74, segs: [...tri, [50, 8, 50, 66], [68, 37, 56, 50]] });
const cl = compute({ w: 100, h: 74, segs: [[6, 30, 94, 44], [40, 70, 46, 56.15], [70, 6, 94, 70]], circles: [{ x: 50, y: 37, r: 20 }] });
const fr = compute({ w: 100, h: 74, segs: [[14, 10, 86, 10], [86, 10, 86, 64], [86, 64, 14, 64], [14, 64, 14, 10], [14, 30, 70, 64], [30, 10, 96, 50], [50, 10, 50, 40]], frame: [0, 1, 2, 3] });
const body = compute({ w: 100, h: 74, segs: [[20, 60, 50, 10], [50, 10, 80, 60], [80, 60, 20, 60], [6, 20, 30, 20]], circles: [{ x: 50, y: 40, r: 18 }] });
const tanA = compute({ w: 100, h: 74, segs: [[8, 14, 92, 14]], circles: [{ x: 50, y: 38, r: 24 }] });
const tanB = compute({ w: 100, h: 74, segs: [[8, 24, 92, 24]], circles: [{ x: 50, y: 38, r: 24 }] });
const dotX = compute({ w: 100, h: 74, segs: [[14, 14, 86, 60], [14, 60, 86, 14]], dot: { x: 50, y: 37 } });
const dotT = compute({ w: 100, h: 74, segs: [[12, 20, 88, 20], [50, 20, 50, 64]], dot: { x: 50, y: 20 } });
const sq = compute({ w: 100, h: 74, segs: [[20, 12, 80, 12], [80, 12, 80, 62], [80, 62, 20, 62], [20, 62, 20, 12]] });
const sq2 = compute({ w: 100, h: 74, segs: [[20, 12, 80, 12], [80, 12, 80, 62], [80, 62, 20, 62], [20, 62, 20, 12], [20, 12, 80, 62]] });
const onC = (f) => f.pts.filter((p) => ["曲直", "切点"].includes(p.kind)).length;
R.forms = [
  { title: "1. 交点总数相同或依次加1", figs: [f3, f4, f5], show: [["拐角", "T形", "交叉", "多线"]], caps: [`${f3.pts.length}个`, `${f4.pts.length}个`, `${f5.pts.length}个`], text: "最常见的考法。M10第47题四幅图都是7个；江苏2020年是3、4、5、6、7个。第2幅顶上是三条线交于一点，只数1个；第3幅新加的短线一头搭在右边（T形），另一头悬空。" },
  { title: "2. 只数曲直交点", figs: [cl], show: [["曲直", "切点"]], caps: [`曲直交点${onC(cl)}个`], text: `只数直线与曲线相遇的点：穿过圆的横线2个，线头搭在圆上的短线1个。右边那条斜线没碰到圆；它和横线的交点是直线与直线的交点，不算。国考2020年：曲直交点＝曲线条数×2；浙江2024年：每幅都是3个。` },
  { title: "3. 分区域数：框上、框内", figs: [fr], show: [["拐角", "T形", "交叉", "多线"]], caps: [`框上${fr.pts.filter((p) => p.onFrame).length}个，框内${fr.pts.filter((p) => !p.onFrame).length}个`], text: "先沿外框描一圈，外框的拐角和别的线碰到、穿出外框的点都在框上；剩下的是框内的点。国考2018年只数圆内的交点（0、1、2、3、4）；广东2023年乡镇卷第53题只数框上的交点（0、1、2、3）。", frameMode: true },
  { title: "4. 只数某个主体和别的线的交点", figs: [body], show: [["曲直", "切点"]], caps: [`圆与别的线的交点${onC(body)}个`], text: "图里有一个明显的主体（这里是圆），只数它和其他元素的交点，三角形自己的拐角、左上短线都不管。国考2016年就是只数圆与其他元素的交点。" },
  { title: "5. 切点：只碰一下", figs: [tanA, tanB], show: [["切点", "曲直"], ["切点", "曲直"]], caps: ["切点1个", "交点2个，切点0个"], text: "左图直线贴着圆，只碰一下，是切点；右图直线穿过圆，是两个交点。题目可能单独数切点（深圳2023年：0、1、2），或者按相切、相交分两组（国考2022年）。" },
  { title: "6. 交点的种类", figs: [dotX, dotT], show: [["无"], ["无"]], caps: ["黑点在十字交叉点上", "黑点在T形点上"], text: "图上画了小黑点、小方块时，看它标在什么样的点上：十字交叉点、T形点、拐角，还是只在线上。广东事业编2025年：小方块都标在十字交叉点上；国考2017年：黑点在交点上还是在线上分两组。", dots: true },
  { title: "7. 和别的数量搭配", figs: [sq, sq2], show: [["拐角", "T形", "交叉", "多线"]], caps: ["4条线，4个交点", "5条线，4个交点"], text: "交点数可能和线条数、边数、面数一起考：比如“交点数＝线条数”，左图符合，右图加了一条对角线，线变5条，交点还是4个（对角线的两头落在角上，那里变成三条线交于一点）。" },
];

// ---------- 四、例题 ----------
const ex1 = compute({ w: 120, h: 90, segs: [[30, 10, 90, 10], [90, 10, 112, 80], [112, 80, 8, 80], [8, 80, 30, 10], [30, 10, 112, 80], [60, 10, 60, 80], [17.4286, 50, 60, 50], [74, 66, 118, 30], [100, 20, 104, 28]] });
const k1 = (k) => cnt(ex1, k);
R.examples = [];
R.examples.push({ title: "例1 综合：这个图一共有几个交点？", fig: ex1, steps: [
  { kinds: ["拐角"], title: "① 拐角", text: `只有两条线的线头相碰的角：右上角、左下角，共${k1(["拐角"])}个。左上角、右下角还连着那条长斜线，放到第④步。` },
  { kinds: ["T形"], title: "② T形点", text: `竖线的上下两头落在上底、下底上；短横线的左头落在左边的斜边上、右头落在竖线上，共${k1(["T形"])}个。右边长线左下那个线头悬空，右上角外面的小短线两头都悬空，都不算。` },
  { kinds: ["交叉"], title: "③ 十字交叉点", text: `竖线穿过长斜线；右边长线穿过长斜线，又穿出右边框，共${k1(["交叉"])}个。穿出外框的那一处也是十字交叉点，最容易漏。` },
  { kinds: ["多线"], title: "④ 几条线交于一点", text: `左上角、右下角各有三条线（两条边加长斜线），每处只数1个，共${k1(["多线"])}个。` },
  { kinds: ["拐角", "T形", "交叉", "多线"], title: "⑤ 合计", text: `${k1(["拐角"])}＋${k1(["T形"])}＋${k1(["交叉"])}＋${k1(["多线"])}＝${ex1.pts.length}个。最容易错的三处：左上角、右下角当成两三个点重复数；穿出外框的那一点漏掉；悬空的线头当成交点。` },
] });
const ex2 = compute({ w: 120, h: 90, segs: [[6, 40, 114, 52], [20, 12, 43.0294, 31.0294], [30, 24, 100, 24], [100, 84, 76.9706, 64.9706], [52, 52, 58, 60], [100, 30, 112, 70]], circles: [{ x: 60, y: 48, r: 24 }] });
R.examples.push({ title: "例2 曲直交点与切点：直线和圆一共有几个交点？", fig: ex2, steps: [
  { kinds: ["曲直"], only: "cross", title: "① 穿过圆的线", text: `那条长线从左到右穿过整个圆：一进一出，2个。` },
  { kinds: ["曲直"], only: "end", title: "② 线头搭在圆上", text: `左上那条斜线的下端、右下那条斜线的上端，都正好落在圆上，各1个，共2个。` },
  { kinds: ["切点"], title: "③ 切点", text: `上面那条横线只贴着圆顶碰一下、没有穿进去，是切点，${cnt(ex2, ["切点"])}个。` },
  { kinds: ["交叉", "T形", "拐角", "多线"], title: "④ 直线和直线的交点不算", text: `左上斜线和上面横线的交点、右边竖斜线和长线的交点，都是直线与直线相交，不是曲直交点，这题不数。圆里那条小短线两头都悬空，也没碰圆。` },
  { kinds: ["曲直", "切点"], title: "⑤ 合计", text: `曲直交点${cnt(ex2, ["曲直"])}个，加切点${cnt(ex2, ["切点"])}个，共${cnt(ex2, ["曲直", "切点"])}个。如果题目只问切点，就是${cnt(ex2, ["切点"])}个。` },
] });
const ex3 = compute({ w: 120, h: 90, segs: [[14, 10, 104, 10], [104, 10, 104, 80], [104, 80, 14, 80], [14, 80, 14, 10], [14, 10, 104, 80], [14, 62, 60, 10], [40, 80, 118, 30], [70, 10, 70, 53.5556]], frame: [0, 1, 2, 3] });
const onF = ex3.pts.filter((p) => p.onFrame).length, inF = ex3.pts.length - onF;
R.examples.push({ title: "例3 分区域：框内有几个交点？框上有几个？", fig: ex3, frameMode: true, steps: [
  { region: "on", title: "① 先描外框", text: `沿外框走一圈：4个角（左上、右下还连着对角线，算三条线交于一点），再加上别的线碰到、穿出外框的点，框上共${onF}个。` },
  { region: "in", title: "② 再看框里", text: `外框以内的交点：对角线被左上斜线、右下斜线各穿过一次（2个十字交叉点），竖线下端落在对角线上（1个T形点），共${inF}个。` },
  { region: "all", title: "③ 合计", text: `框上${onF}个，框内${inF}个，一共${ex3.pts.length}个。题目只问框内，就答${inF}；只问框上，就答${onF}。右下那条线穿出外框的点在框上。` },
] });
// 例4：一道完整的题（自编，交点数依次加1）
function findPanel(n, used) {
  for (let s = 100; s < 200000; s++) {
    const q = G.GENS.pts(s); if (!q || used.has(s)) continue;
    const kinds = new Set(q.fig.pts.map((p) => p.kind));
    if (q.fig.pts.length === n && kinds.has("T形") && kinds.has("交叉") && kinds.has("拐角")) { used.add(s); return q.fig; }
  }
  throw new Error("no panel " + n);
}
const used = new Set();
const panels = [5, 6, 7, 8, 9].map((n) => findPanel(n, used));
const optN = [9, 10, 11, 12], optFigs = optN.map((n) => findPanel(n, used));
const toLearn = (f) => ({ w: 100, h: 100, segs: f.segs, circles: [], pts: f.pts.map((p) => ({ x: p.x, y: p.y, kind: p.kind })),
  free: f.segs.flatMap((sg) => [[sg[0], sg[1]], [sg[2], sg[3]]]).filter(([x, y]) => !f.pts.some((p) => Math.hypot(p.x - x, p.y - y) < 1.2)).map(([x, y]) => ({ x, y })), notes: [], dot: null });
R.examples.push({ title: "例4 一道完整的题：从四个选项中选出最合适的一个填入问号处", panels: panels.map(toLearn), opts: optFigs.map(toLearn), answer: "A",
  text: "五幅图线条杂乱，线条数、面数都不成规律，交叉、T形接头很多，提示数交点。依次数下来是5、6、7、8、9个，问号处应有10个。A项10个，B项11个，C项12个，D项9个……点“显示交点”逐幅核对。" });
for (const p of R.examples[3].panels) if (!p.pts.length) throw new Error("empty");
// 例4的选项说明按真实个数写
{ const e = R.examples[3]; const ns = e.panels.map((f) => f.pts.length), os = e.opts.map((f) => f.pts.length);
  // 把正确选项（个数＝题干最后一个+1）排到A，其余按个数排
  const target = ns[ns.length - 1] + 1;
  const order = os.map((n, i) => [n, i]).sort((a, b) => (a[0] === target ? -1 : b[0] === target ? 1 : a[0] - b[0]));
  e.opts = order.map(([, i]) => e.opts[i]); const on = e.opts.map((f) => f.pts.length);
  if (on.filter((n) => n === target).length !== 1) throw new Error("answer not unique");
  e.text = `五幅图线条杂乱，线条数、面数都不成规律，交叉、T形接头很多，提示数交点。依次数下来是${ns.join("、")}个，每幅多1个，问号处应有${target}个。A项${on[0]}个，B项${on[1]}个，C项${on[2]}个，D项${on[3]}个，只有A项符合。点“显示交点”逐幅核对，每幅都按“拐角→T形→十字→几线共点”的顺序数。`; }
// 例5：M10第47题（原题图，解析见页面）
R.examples.push({ title: "例5 真题：M10第47题（2018年广东卷第39题）", real: "M10-Q47" });

fs.writeFileSync(__dirname + "/learn_pts.json", JSON.stringify(R));
console.log("demo", demo.pts.length, "ex1", ex1.pts.length, JSON.stringify(Object.fromEntries(["拐角", "T形", "交叉", "多线"].map((k) => [k, k1([k])]))), "ex2", cnt(ex2, ["曲直"]), cnt(ex2, ["切点"]), "ex3", onF, inF, "ex4", R.examples[3].panels.map((f) => f.pts.length), R.examples[3].opts.map((f) => f.pts.length));
for (const f of R.forms) console.log(f.title, f.caps.join(" / "));
for (const k of R.kinds) console.log(k.title, k.fig.pts.map((p) => p.kind).join(","), "free", k.fig.free.length);
