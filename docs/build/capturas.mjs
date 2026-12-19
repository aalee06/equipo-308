// Genera las capturas de pantalla de la aplicación (img/capturas/*.png) con datos demo en memoria.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '../..');
const salida = path.join(aqui, 'img/capturas');
mkdirSync(salida, { recursive: true });

const PUERTO = 3100;
const BASE = `http://localhost:${PUERTO}`;
import { CHROME as EDGE, TEMP } from './chrome.mjs';

const servidor = spawn('node', ['backend/src/server.js'], {
  cwd: raiz,
  env: { ...process.env, PORT: String(PUERTO), STORE: 'memoria', DEMO: 'true', NODE_ENV: 'development' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
await new Promise((res) => servidor.stdout.on('data', (d) => String(d).includes('escuchando') && res()));

const navegador = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  userDataDir: path.join(TEMP, 'sgcict-chrome-' + Date.now()),
  args: ['--no-sandbox', '--lang=es-ES', '--disable-gpu'],
}).catch((e) => {
  servidor.kill();
  throw e;
});
const pagina = await navegador.newPage();
await pagina.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1.5 });
await pagina.emulateTimezone('Europe/Madrid');

const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const api = (token, metodo, ruta, cuerpo) =>
  pagina.evaluate(
    async (t, m, r, c) => {
      const resp = await fetch('/api' + r, { method: m, headers: { 'content-type': 'application/json', ...(t ? { authorization: 'Bearer ' + t } : {}) }, body: c ? JSON.stringify(c) : undefined });
      const txt = await resp.text();
      return { estado: resp.status, cuerpo: txt ? JSON.parse(txt) : null };
    },
    token, metodo, ruta, cuerpo,
  );

const tokens = {};
const sesion = async (email) => {
  await pagina.goto(`${BASE}/#/login`, { waitUntil: 'networkidle0' });
  await pagina.evaluate(() => sessionStorage.clear());
  await pagina.reload({ waitUntil: 'networkidle0' });
  const r = await api(null, 'POST', '/auth/login', { email, contrasena: 'Demo1234' });
  tokens[email] = r.cuerpo.token;
  await pagina.evaluate((t) => sessionStorage.setItem('sgcict.token', t), r.cuerpo.token);
};
const ir = async (hash, ms = 900) => {
  await pagina.evaluate((h) => { location.hash = h; }, hash);
  await pagina.reload({ waitUntil: 'networkidle0' });
  await espera(ms);
};
const NOTAS = {
  '01-login': [['#email', 'Correo electrónico de tu cuenta'], ['#contrasena', 'Contraseña'], ['#form-login button[type=submit]', 'Botón «Entrar»'], ['a[href="#/registro"]', 'Enlace para solicitar acceso si aún no tienes cuenta'], ['.demo', 'Atajos de las cuentas de demostración (solo en el entorno de pruebas)']],
  '02-registro-institucional': [['.opcion-tipo', 'Tipo de acceso: institucional (UCO) o de empresa'], ['#nombre', 'Datos personales'], ['#email', 'Correo @uco.es (obligatorio en el acceso institucional)'], ['#contrasena', 'Contraseña: mínimo 8 caracteres con letras y números'], ['#departamento', 'Departamento al que perteneces'], ['#form-registro button[type=submit]', 'Envía la solicitud al administrador']],
  '03-registro-empresa': [['.opcion-tipo', 'Acceso de empresa seleccionado'], ['#entidad', 'Nombre de la empresa o institución'], ['#cif', 'CIF o identificación fiscal'], ['#tipoCliente', 'Empresa o institución externa'], ['#form-registro button[type=submit]', 'Envía la solicitud']],
  '04-registro-errores': [['#error-reg', 'Aviso general: revisa los campos marcados'], ['#email + .ayuda, #email', 'Campo con error (correo no institucional)'], ['#contrasena', 'Campo con error (contraseña débil)']],
  '05-catalogo': [['#q', 'Buscador por nombre, tipo o laboratorio'], ['#zonaId', 'Filtro por laboratorio o zona'], ['.en-linea', 'Mostrar solo equipos disponibles'], ['#resumen', 'Número de equipos y tiempo de respuesta'], ['.equipo-tarjeta', 'Tarjeta de equipo: pulsa para ver su ficha'], ['.equipo-tarjeta .insignia', 'Disponibilidad en tiempo real']],
  '06-catalogo-filtrado': [['#q', 'Texto buscado'], ['#resumen', 'Resultados que cumplen el filtro'], ['.equipo-tarjeta', 'Equipos encontrados']],
  '07-equipo-detalle': [['.cabecera .insignia', 'Disponibilidad actual del equipo'], ['.etiqueta', 'Características: tipo y supervisión'], ['#panel-reserva', 'Panel de reserva'], ['#inicio', 'Inicio de la franja (mínimo 7 días desde hoy)'], ['[name=solicitarTecnico]', 'Solicitar técnico (solo en equipos supervisados)'], ['#form-reserva button[type=submit]', 'Confirmar la reserva']],
  '08-equipo-zona-bloqueada': [['.aviso-caja.error', 'Motivo del bloqueo: avería en la zona'], ['#form-reserva button[type=submit]', 'Reserva desactivada mientras dure el bloqueo']],
  '09-reserva-no-concedida': [['#resultado-reserva .aviso-caja', 'Motivo por el que no se concede y sugerencia'], ['#inicio', 'Elige otra franja'], ['#form-reserva button[type=submit]', 'Vuelve a intentar la reserva']],
  '12-reserva-formulario': [['#inicio', 'Inicio de la franja'], ['#fin', 'Fin de la franja'], ['[name=solicitarTecnico]', 'Marca esta casilla para pedir un técnico'], ['#form-reserva button[type=submit]', 'Confirmar reserva']],
  '13-mis-reservas': [['a.btn.primario', 'Ir al catálogo para reservar otro equipo'], ['.etiqueta', 'Indica que se ha solicitado técnico'], ['tbody .insignia', 'Estado de la reserva'], ['[data-cancelar]', 'Cancelar (solo con 7 días o más de antelación)']],
  '15-tecnico-equipo': [['#form-estado', 'Cambio de estado del equipo'], ['#estado', 'Disponible, en mantenimiento o averiado'], ['a[href^="#/averias"]', 'Registrar un parte de avería'], ['#form-revision', 'Registro de revisiones periódicas'], ['#lista-revisiones', 'Historial de revisiones']],
  '16-supervision': [['table', 'Reservas con solicitud de técnico'], ['[data-asignar]', 'Asignarte la supervisión']],
  '17-averias': [['#equipoId', 'Equipo averiado'], ['#zonaId', 'Zona cuyas reservas se bloquean'], ['#descripcion', 'Descripción de la avería'], ['#form-averia button[type=submit]', 'Registrar parte y bloquear la zona'], ['.tabs', 'Partes abiertos y resueltos'], ['[data-resolver]', 'Marcar como resuelta']],
  '20-admin-solicitudes': [['.tarjeta .insignia', 'Tipo de acceso solicitado'], ['[data-aprobar]', 'Aprobar: activa la cuenta'], ['[data-rechazar]', 'Rechazar con motivo']],
  '21-admin-usuarios': [['[data-rol]', 'Rol del usuario'], ['[data-cliente]', 'Departamento o empresa (solo investigadores)'], ['[data-guardar]', 'Guardar el cambio']],
  '22-admin-equipos': [['[data-zona]', 'Crear una zona'], ['[data-nuevo]', 'Dar de alta un equipo'], ['[data-editar]', 'Editar el equipo'], ['[data-retirar]', 'Retirar del catálogo']],
  '25-informe-uso': [['#mes', 'Mes del informe (cerrado)'], ['#clienteId', 'Departamento o cliente'], ['#form-uso button[type=submit]', 'Generar el informe'], ['section.tarjeta', 'Equipos utilizados, reservas y horas']],
  '26-informe-actividad': [['.kpi', 'Indicadores del mes'], ['.rejilla.dos', 'Uso por equipo y por cliente']],
  '28-facturas': [['#form-emitir button', 'Emitir las facturas del mes'], ['details.factura summary', 'Factura: número, cliente y total'], ['details.factura table', 'Cargos que componen la factura']],
};
const notasGuardadas = {};
const foto = async (nombre, opciones = {}) => {
  await espera(250);
  const aplicadas = [];
  const notas = NOTAS[nombre] ?? [];
  if (notas.length) {
    const colocadas = await pagina.evaluate((lista) => {
      const hechas = [];
      lista.forEach(([sel, texto]) => {
        let el = null;
        for (const s of sel.split(',')) { el = document.querySelector(s.trim()); if (el) break; }
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        const n = hechas.length + 1;
        const b = document.createElement('div');
        b.className = '__nota';
        b.textContent = String(n);
        Object.assign(b.style, { position: 'absolute', left: `${r.left + window.scrollX - 15}px`, top: `${r.top + window.scrollY - 15}px`, width: '24px', height: '24px', borderRadius: '50%', background: '#d9480f', color: '#fff', font: 'bold 13px Arial', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #fff', boxShadow: '0 1px 4px rgba(0,0,0,.5)', zIndex: 99999 });
        document.body.appendChild(b);
        hechas.push([n, texto]);
      });
      return hechas;
    }, notas);
    aplicadas.push(...colocadas);
    notasGuardadas[nombre] = colocadas;
  }
  await pagina.screenshot({ path: path.join(salida, `${nombre}.png`), fullPage: opciones.completa ?? true });
  if (aplicadas.length) await pagina.evaluate(() => document.querySelectorAll('.__nota').forEach((n) => n.remove()));
  console.log('captura', nombre, aplicadas.length ? `(${aplicadas.length} notas)` : '');
};
const local = (dias, h, m = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(h, m, 0, 0);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

// ---- Acceso -----------------------------------------------------------------------------------
await pagina.goto(`${BASE}/#/login`, { waitUntil: 'networkidle0' });
await espera(500);
await foto('01-login', { completa: false });
await pagina.evaluate(() => { location.hash = '#/registro'; });
await espera(700);
await foto('02-registro-institucional', { completa: false });
await pagina.click('input[name=tipoAcceso][value=EMPRESA]');
await espera(300);
await foto('03-registro-empresa', { completa: false });
// Error de validación
await pagina.type('#nombre', 'Ana');
await pagina.type('#apellidos', 'Prueba');
await pagina.type('#email', 'ana@gmail.com');
await pagina.type('#contrasena', '123');
await pagina.click('input[name=tipoAcceso][value=INSTITUCIONAL]');
await pagina.click('#form-registro button[type=submit]');
await espera(700);
await foto('04-registro-errores', { completa: false });

// ---- Investigador UCO ---------------------------------------------------------------------------
await sesion('lucia.moreno@uco.es');
await ir('#/catalogo');
await foto('05-catalogo');
await pagina.type('#q', 'microscopio');
await espera(700);
await foto('06-catalogo-filtrado');
await ir('#/equipos/1');
await foto('07-equipo-detalle');
await ir('#/equipos/9');
await foto('08-equipo-zona-bloqueada');

// ---- Investigador externo: conflicto de prioridad ------------------------------------------------------
await sesion('carlos@biolab.example.com');
await ir('#/equipos/1');
await pagina.$eval('#inicio', (e, v) => (e.value = v), local(10, 11));
await pagina.$eval('#fin', (e, v) => (e.value = v), local(10, 12));
await pagina.click('#form-reserva button[type=submit]');
await espera(900);
await foto('09-reserva-no-concedida');
// Reserva correcta del externo
await ir('#/equipos/3');
await pagina.$eval('#inicio', (e, v) => (e.value = v), local(14, 9));
await pagina.$eval('#fin', (e, v) => (e.value = v), local(14, 11));
await pagina.click('#form-reserva button[type=submit]');
await espera(1200);
await foto('10-mis-reservas-externo');
await ir('#/notificaciones');
await foto('11-notificaciones');

// ---- Investigador UCO: reserva con técnico y cancelación ---------------------------------------------
await sesion('lucia.moreno@uco.es');
await ir('#/equipos/2');
await pagina.$eval('#inicio', (e, v) => (e.value = v), local(20, 9));
await pagina.$eval('#fin', (e, v) => (e.value = v), local(20, 12));
await pagina.click('[name=solicitarTecnico]');
await foto('12-reserva-formulario');
await pagina.click('#form-reserva button[type=submit]');
await espera(1200);
await foto('13-mis-reservas');
await pagina.click('[data-cancelar]');
await espera(500);
await foto('14-cancelar-confirmacion', { completa: false });
await pagina.keyboard.press('Escape');

// ---- Técnico ------------------------------------------------------------------------------------------------
await sesion('tecnico@cict.uco.es');
await ir('#/equipos/1');
await foto('15-tecnico-equipo');
await ir('#/supervision');
await foto('16-supervision');
await ir('#/averias');
await foto('17-averias');
await pagina.click('[data-resolver]');
await espera(500);
await foto('18-resolver-averia', { completa: false });
await pagina.keyboard.press('Escape');
// Registrar una avería nueva en la zona de microscopía para mostrar el bloqueo en el catálogo
await api(tokens['tecnico@cict.uco.es'], 'POST', '/averias', { equipoId: 3, descripcion: 'Fallo del láser de 488 nm: no emite potencia.' });
await ir('#/catalogo');
await foto('19-catalogo-averia');
// Resolver la avería del HPLC para generar los correos de aviso
const partes = await api(tokens['tecnico@cict.uco.es'], 'GET', '/averias?estado=ABIERTO');
const hplc = partes.cuerpo.partes.find((p) => p.equipo.includes('HPLC'));
await api(tokens['tecnico@cict.uco.es'], 'POST', `/averias/${hplc.id}/resolver`, { notas: 'Sustitución de la bomba de alta presión.' });

// ---- Administrador ---------------------------------------------------------------------------------------------
await sesion('admin@cict.uco.es');
await ir('#/admin/solicitudes');
await foto('20-admin-solicitudes');
await ir('#/admin/usuarios');
await foto('21-admin-usuarios');
await ir('#/admin/equipos');
await foto('22-admin-equipos');
await pagina.click('[data-nuevo]');
await espera(500);
await foto('23-admin-nuevo-equipo', { completa: false });
await pagina.keyboard.press('Escape');
await ir('#/admin/correo');
await foto('24-admin-correo');

// ---- Facturación ----------------------------------------------------------------------------------------------------
await sesion('facturacion@cict.uco.es');
await ir('#/facturacion/uso');
await foto('25-informe-uso');
await ir('#/facturacion/actividad');
await foto('26-informe-actividad');
await ir('#/facturacion/facturas');
await foto('27-facturas-vacio', { completa: false });
const d = new Date();
const anterior = new Date(d.getFullYear(), d.getMonth() - 1, 1);
await api(tokens['facturacion@cict.uco.es'], 'POST', '/facturas/emitir', { mes: anterior.getMonth() + 1, anio: anterior.getFullYear() });
await ir('#/facturacion/facturas');
await pagina.click('details.factura summary');
await foto('28-facturas');

import('node:fs').then(({ writeFileSync }) => writeFileSync(path.join(aqui, 'datos/notas-capturas.json'), JSON.stringify(notasGuardadas, null, 1)));
await navegador.close();
servidor.kill();
console.log('Capturas completadas');
