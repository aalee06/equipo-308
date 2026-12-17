// Lee la salida real de `node --test --test-reporter=spec --experimental-test-coverage` (datos/salida-pruebas.txt)
// y la estructura para el capítulo de pruebas. Regenerar con: npm run pruebas
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const texto = readFileSync(path.join(aqui, 'salida-pruebas.txt'), 'utf8').replace(/\r/g, '').split('\n');

// Componente y batería de cada suite (≥ 2 baterías por componente)
const COMPONENTES = [
  { id: 'C1', nombre: 'Usuarios y acceso', desc: 'Registro, autenticación, roles y solicitudes de acceso (RF-01, RF-02, RNF-02, RNF-03).', suites: ['Acceso y roles', 'SolicitudRegistro'] },
  { id: 'C2', nombre: 'Catálogo', desc: 'Consulta de equipos, disponibilidad, rendimiento y gestión del catálogo (RF-03, RF-15, RNF-01).', suites: ['Catálogo (RF-03', 'Catálogo: gestión'] },
  { id: 'C3', nombre: 'Reservas', desc: 'Franjas, antelación, prioridad UCO, supervisión, cancelación y concurrencia (RF-04 a RF-07, RNF-05).', suites: ['Reservas (RF-04', 'Reserva: antelación', 'Prioridad UCO', 'Franja'] },
  { id: 'C4', nombre: 'Mantenimiento y averías', desc: 'Estado de equipos, zonas, revisiones, partes, bloqueo y aviso de reparación (RF-08 a RF-12, RF-16).', suites: ['Averías', 'Equipo y Zona'] },
  { id: 'C5', nombre: 'Facturación e informes', desc: 'Cargos, facturas, informes de uso y de actividad (RF-13, RF-14).', suites: ['Facturación (RF-13, RF-14, CU-18', 'Facturación (RF-13)'] },
];
export const COMPONENTES_PRUEBAS = COMPONENTES;
const componenteDe = (suite) => COMPONENTES.find((c) => c.suites.some((s) => suite.startsWith(s))) ?? { id: '?', nombre: '?' };

const tipoDe = (n) => {
  if (/^nominal/i.test(n)) return 'Nominal';
  if (/^l[ií]mite/i.test(n)) return 'Límite';
  if (/^excepci[oó]n/i.test(n)) return 'Excepción';
  if (/→ 40[1-9]|→ 422|→ 409|401|403|404|rechaz|no puede|no se puede|exige|no admite|inv[aá]lid|abstract|no aparece|prohib/i.test(n)) return 'Excepción';
  if (/exactamente|sin cargos|sin uso|vac[ií]o|2000|contiguas|ms\b/i.test(n)) return 'Límite';
  return 'Nominal';
};

// Ajustes manuales de la clasificación automática (nominal / límite / excepción)
const AJUSTES = { 'PU-07': 'Nominal', 'PU-12': 'Excepción', 'PU-13': 'Excepción', 'PU-16': 'Límite', 'PU-18': 'Límite', 'PU-19': 'Nominal', 'PU-38': 'Excepción', 'PU-04': 'Excepción' };

export const PRUEBAS = [];
let suite = null;
for (const l of texto) {
  let m;
  if ((m = /^▶ (.+)$/.exec(l))) suite = m[1];
  else if ((m = /^ {2}✔ (.+?) \([\d.]+ms\)$/.exec(l)) && suite) {
    const nombre = m[1];
    const c = componenteDe(suite);
    PRUEBAS.push({ id: `PU-${String(PRUEBAS.length + 1).padStart(2, '0')}`, suite, nombre, tipo: tipoDe(nombre), comp: c.id, compNombre: c.nombre, ok: true });
  } else if ((m = /^ {2}✖ (.+?) \(/.exec(l)) && suite) {
    PRUEBAS.push({ id: `PU-${String(PRUEBAS.length + 1).padStart(2, '0')}`, suite, nombre: m[1], tipo: tipoDe(m[1]), comp: componenteDe(suite).id, ok: false });
  }
}

for (const p of PRUEBAS) if (AJUSTES[p.id]) p.tipo = AJUSTES[p.id];

export const RESUMEN = Object.fromEntries(
  ['tests', 'suites', 'pass', 'fail', 'duration_ms'].map((k) => {
    const m = new RegExp(`^ℹ ${k} ([\\d.]+)`, 'm').exec(texto.join('\n'));
    return [k, m ? Number(m[1]) : null];
  }),
);

// Cobertura
export const COBERTURA = [];
{
  const pila = [];
  let dentro = false;
  for (const l of texto) {
    if (l.includes('start of coverage report')) dentro = true;
    if (l.includes('end of coverage report')) dentro = false;
    if (!dentro) continue;
    const m = /^ℹ( +)(\S+)\s*\|\s*([\d.]*)\s*\|\s*([\d.]*)\s*\|\s*([\d.]*)\s*\|/.exec(l);
    if (!m) continue;
    const [, ind, nombre, lin, ram, fun] = m;
    if (lin === '') {
      while (pila.length && pila.at(-1).ind >= ind.length) pila.pop();
      pila.push({ ind: ind.length, nombre });
    } else {
      while (pila.length && pila.at(-1).ind >= ind.length) pila.pop();
      const ruta = nombre === 'all' ? 'Total' : [...pila.map((p) => p.nombre), nombre].join('/');
      COBERTURA.push({ archivo: ruta, lineas: Number(lin), ramas: Number(ram), funciones: Number(fun) });
    }
  }
  const total = /all files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/.exec(texto.join('\n'));
  if (total) COBERTURA.push({ archivo: 'TOTAL (todos los ficheros)', lineas: Number(total[1]), ramas: Number(total[2]), funciones: Number(total[3]) });
}

// Rango de identificadores de una suite
export const rangoSuite = (prefijo) => {
  const ids = PRUEBAS.filter((p) => p.suite.startsWith(prefijo)).map((p) => p.id);
  if (!ids.length) return '—';
  return ids.length === 1 ? ids[0] : `${ids[0]}…${ids.at(-1)}`;
};
