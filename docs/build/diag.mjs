import puppeteer from 'puppeteer-core';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const b = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, userDataDir: process.env.TEMP + '/sgcict-diag-' + Date.now(), args: ['--no-sandbox','--disable-gpu'] });
const p = await b.newPage();
await p.setViewport({ width: 800, height: 900 });
await p.goto(pathToFileURL(path.resolve('tmp/Manual_Tecnico-final.html')).href, { waitUntil: 'networkidle0' });
for (const media of ['screen', 'print']) {
  await p.emulateMediaType(media);
  const el = await p.$('#fig-clases-fact');
  await el.screenshot({ path: `img/previa/diag-${media}.png` });
}
const info = await p.evaluate(() => {
  const svg = document.querySelector('#fig-clases-fact svg');
  const r = svg.querySelector('rect');
  return { id: svg.id, nested: svg.querySelectorAll('svg').length, fill: getComputedStyle(r).fill, cls: r.getAttribute('class'), styleTags: svg.querySelectorAll('style').length, firstRule: svg.querySelector('style')?.textContent.slice(0, 160) };
});
console.log(info);
await b.close();
