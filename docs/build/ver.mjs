import puppeteer from 'puppeteer-core';
import { readFileSync, mkdirSync } from 'node:fs';
const nombres = process.argv.slice(2);
mkdirSync('img/previa', { recursive: true });
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, userDataDir: process.env.TEMP + '/sgcict-ver-' + Date.now(), args: ['--no-sandbox','--disable-gpu'] });
const p = await b.newPage();
for (const n of nombres) {
  await p.setViewport({ width: 900, height: 600, deviceScaleFactor: 1.3 });
  await p.setContent(`<body style="margin:0;background:#fff">${readFileSync(`img/diagramas/${n}.svg`, 'utf8')}</body>`);
  await p.evaluate(() => { const s = document.querySelector('svg'); s.style.width = '900px'; s.style.height = 'auto'; s.style.maxWidth = '900px'; });
  await p.screenshot({ path: `img/previa/${n}.png`, fullPage: true });
}
await b.close();
