// Localiza un navegador Chromium (Chrome, Chromium, Brave o Edge) en Windows, macOS o Linux.
// Puedes forzar uno con la variable de entorno CHROME_PATH.
import fs from 'node:fs';
import os from 'node:os';

const candidatos = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/snap/bin/chromium', '/opt/brave.com/brave/brave', '/usr/bin/brave-browser', '/usr/bin/microsoft-edge',
];

export const CHROME = candidatos.find((c) => c && fs.existsSync(c));
if (!CHROME) throw new Error('No se encontró Chrome/Chromium/Brave. Instálalo o define CHROME_PATH con la ruta del ejecutable.');
export const TEMP = process.env.TEMP ?? os.tmpdir();
export const PYTHON = process.platform === 'win32' ? 'python' : 'python3';
