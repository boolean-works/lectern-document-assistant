// Renders each sample's HTML to an A4 PDF with Chrome, page numbers in the footer.
import { chromium } from '/private/tmp/claude-501/s/195505699293/scratchpad/pw/node_modules/playwright-core/index.mjs';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
const here = resolve('.');
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
const p = await b.newPage();
for (const f of readdirSync('src').filter((x) => x.endsWith('.html'))) {
  await p.goto(`file://${here}/src/${f}`);
  const out = `${f.replace(/\.html$/, '')}.pdf`;
  await p.pdf({
    path: out, format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<span></span>',
    footerTemplate: '<div style="width:100%;font:8px Helvetica;color:#666;padding:0 20mm;display:flex;justify-content:space-between"><span>Sample document — fictional business, for demonstration only</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>',
    margin: { top: '22mm', bottom: '24mm', left: '20mm', right: '20mm' },
  });
  console.log('  ✓', out);
}
await b.close();
