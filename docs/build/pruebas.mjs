// Ejecuta la batería con cobertura y guarda la salida real que consume el capítulo de pruebas.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', '--experimental-test-coverage', 'backend/test/api.test.js', 'backend/test/dominio.test.js'], { cwd: raiz, encoding: 'utf8' });
writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'datos/salida-pruebas.txt'), (r.stdout ?? '') + (r.stderr ?? ''));
console.log('pruebas ejecutadas, código de salida', r.status);
