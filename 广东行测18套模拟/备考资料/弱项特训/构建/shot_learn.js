const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const SITE = path.resolve('site');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
  await ctx.route('**/*', (r) => { const u = new URL(r.request().url()); if (u.hostname !== 'xc.local') return r.abort(); const f = path.join(SITE, decodeURIComponent(u.pathname)); if (f.endsWith('.html')) return r.fulfill({ body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>' + fs.readFileSync(f, 'utf8') + '</body></html>', contentType: 'text/html; charset=utf-8' }); return r.fulfill({ path: f }); });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://xc.local/index.html#' + (process.argv[2] || 'learn')); await pg.waitForSelector(process.argv[2] === 'three' ? '.trow' : '.lgrid'); await pg.waitForTimeout(300);
  await pg.screenshot({ path: 'shot_learn0.png', fullPage: true });
  // 点每个分步的最后一步，例4显示交点，例5看解析
  const n = await pg.evaluate(() => { const groups = [...document.querySelectorAll('.lsteps')]; let c = 0; for (const g of groups) { const bs = g.querySelectorAll('button'); if (bs.length > 1 && !/重做/.test(bs[1].textContent)) { bs[bs.length - 1].click(); c++; } else bs[0].click(); } return c; });
  await pg.waitForTimeout(200);
  await pg.screenshot({ path: 'shot_learn1.png', fullPage: true });
  const h = await pg.evaluate(() => document.body.scrollHeight);
  console.log('steppers', n, 'height', h, 'errs', errs);
  await b.close();
})();
