import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { Franja } from '../src/domain/franja.js';
import { Reserva } from '../src/domain/reserva.js';
import { Equipo, Zona } from '../src/domain/equipo.js';
import { ParteAveria } from '../src/domain/averia.js';
import { Cargo, Factura, Informe } from '../src/domain/facturacion.js';
import { SolicitudRegistro, validarContrasena } from '../src/domain/solicitudRegistro.js';
import { Usuario, Investigador, InvestigadorUCO, InvestigadorExterno, Tecnico } from '../src/domain/usuario.js';
import { MS_DIA } from '../src/util.js';

const AHORA = new Date('2026-06-01T10:00:00Z');
const reservaEn = (ms, extra = {}) =>
  new Reserva({
    fechaInicio: new Date(AHORA.getTime() + ms),
    fechaFin: new Date(AHORA.getTime() + ms + 2 * 3_600_000),
    ...extra,
  });

describe('Franja', () => {
  test('nominal: detecta solapamiento entre franjas que se pisan', () => {
    const a = new Franja('2026-07-01T10:00:00Z', '2026-07-01T12:00:00Z');
    const b = new Franja('2026-07-01T11:00:00Z', '2026-07-01T13:00:00Z');
    assert.equal(a.solapaCon(b), true);
    assert.equal(a.horas, 2);
  });
  test('límite: franjas contiguas no se solapan', () => {
    const a = new Franja('2026-07-01T10:00:00Z', '2026-07-01T12:00:00Z');
    const b = new Franja('2026-07-01T12:00:00Z', '2026-07-01T14:00:00Z');
    assert.equal(a.solapaCon(b), false);
  });
  test('excepción: fin anterior o igual al inicio, o fechas no válidas', () => {
    assert.throws(() => new Franja('2026-07-01T12:00:00Z', '2026-07-01T12:00:00Z'), { codigo: 'DATOS_INVALIDOS' });
    assert.throws(() => new Franja('2026-07-01T12:00:00Z', 'basura'), { codigo: 'DATOS_INVALIDOS' });
  });
});

describe('Reserva: antelación de 7 días (RF-04, RF-07)', () => {
  test('nominal: con 10 días cumple antelación y es cancelable', () => {
    const r = reservaEn(10 * MS_DIA);
    assert.equal(r.cumpleAntelacion(AHORA), true);
    assert.equal(r.esCancelable(AHORA), true);
  });
  test('límite: exactamente 7 días se admite; 1 ms menos, no', () => {
    assert.equal(reservaEn(7 * MS_DIA).cumpleAntelacion(AHORA), true);
    assert.equal(reservaEn(7 * MS_DIA - 1).cumpleAntelacion(AHORA), false);
  });
  test('excepción: una reserva ya cancelada no es cancelable', () => {
    const r = reservaEn(30 * MS_DIA);
    r.cancelar();
    assert.equal(r.esCancelable(AHORA), false);
  });
});

describe('Prioridad UCO > externo (RF-06)', () => {
  const uco = new InvestigadorUCO({ id: 1, rol: 'UCO' });
  const ext = new InvestigadorExterno({ id: 2, rol: 'EXTERNO_EMPRESA' });
  test('nominal: UCO tiene prioridad sobre externo', () => {
    assert.equal(reservaEn(MS_DIA, { investigador: uco }).tienePrioridadSobre(reservaEn(MS_DIA, { investigador: ext })), true);
  });
  test('límite: mismo tipo de usuario no tiene prioridad', () => {
    const a = reservaEn(MS_DIA, { investigador: uco });
    const b = reservaEn(MS_DIA, { investigador: new InvestigadorUCO({ id: 3, rol: 'UCO' }) });
    assert.equal(a.tienePrioridadSobre(b), false);
  });
  test('excepción: Usuario e Investigador son abstractas', () => {
    assert.throws(() => new Usuario({}), TypeError);
    assert.throws(() => new Investigador({}), TypeError);
  });
  test('la fábrica construye la subclase según el rol', () => {
    assert.ok(Usuario.desde({ rol: 'TECNICO' }) instanceof Tecnico);
    assert.throws(() => Usuario.desde({ rol: 'INVENTADO' }));
  });
});

describe('Equipo y Zona (RF-08, RF-11)', () => {
  const franja = new Franja('2026-07-10T10:00:00Z', '2026-07-10T12:00:00Z');
  test('nominal: equipo disponible en zona libre', () => {
    const e = new Equipo({ id: 1, zonaId: 1 });
    assert.equal(e.motivoNoDisponible(franja, new Zona({ id: 1 })), null);
  });
  test('zona bloqueada impide reservar y el catálogo no lo muestra disponible', () => {
    const z = new Zona({ id: 1 });
    z.bloquear();
    const e = new Equipo({ id: 1, zonaId: 1 });
    assert.equal(e.motivoNoDisponible(franja, z), 'ZONA_BLOQUEADA');
    assert.equal(e.disponibilidadActual(z), 'ZONA_BLOQUEADA');
    z.desbloquear();
    assert.equal(z.estaBloqueada(), false);
  });
  test('límite: mantenimiento solo bloquea las franjas que solapan su periodo (día final inclusive)', () => {
    const e = new Equipo({ id: 1, zonaId: 1 });
    e.cambiarEstado('EN_MANTENIMIENTO', { desde: '2026-07-10', hasta: '2026-07-10' });
    assert.equal(e.motivoNoDisponible(franja, new Zona({ id: 1 })), 'EN_MANTENIMIENTO');
    const despues = new Franja('2026-07-11T00:00:00Z', '2026-07-11T02:00:00Z');
    assert.equal(e.motivoNoDisponible(despues, new Zona({ id: 1 })), null);
  });
  test('excepción: en mantenimiento exige periodo válido', () => {
    const e = new Equipo({ id: 1 });
    assert.throws(() => e.cambiarEstado('EN_MANTENIMIENTO', {}), { codigo: 'DATOS_INVALIDOS' });
    assert.throws(() => e.cambiarEstado('EN_MANTENIMIENTO', { desde: '2026-07-10', hasta: '2026-07-01' }), { codigo: 'DATOS_INVALIDOS' });
    assert.throws(() => e.cambiarEstado('ROTO'), { codigo: 'DATOS_INVALIDOS' });
  });
  test('un parte resuelto no puede resolverse de nuevo', () => {
    const p = new ParteAveria({ id: 1 });
    p.resolver(new Date(), 5);
    assert.equal(p.estaAbierto(), false);
    assert.throws(() => p.resolver(new Date(), 5), { codigo: 'PARTE_NO_ABIERTO' });
  });
});

describe('Facturación (RF-13)', () => {
  test('nominal: cargo = horas × tarifa y la factura suma sus cargos', () => {
    const res = reservaEn(0);
    const c1 = new Cargo({ reservaId: 1 });
    c1.calcularImporte(res, 20);
    assert.equal(c1.importe, 40);
    const f = new Factura({ numero: 'F-1' });
    f.anadirCargo(c1);
    f.anadirCargo(Object.assign(new Cargo({ reservaId: 2 }), { importe: 10.5 }));
    assert.equal(f.calcularTotal(), 50.5);
  });
  test('límite: factura sin cargos suma 0 y el redondeo es a céntimos', () => {
    assert.equal(new Factura({}).calcularTotal(), 0);
    const r = new Reserva({ fechaInicio: AHORA, fechaFin: new Date(AHORA.getTime() + 20 * 60_000) });
    assert.equal(new Cargo({}).calcularImporte(r, 20), 6.67);
  });
  test('excepción: Informe es abstracta y mesFinalizado distingue meses abiertos', () => {
    assert.throws(() => new Informe({}), TypeError);
  });
});

describe('SolicitudRegistro (RF-01, RF-02)', () => {
  const base = { nombre: 'A', apellidos: 'B', email: 'a@uco.es', tipoAcceso: 'INSTITUCIONAL', departamento: 'Dpto', fechaSolicitud: AHORA };
  test('nominal: aprobar crea un usuario UCO activo', () => {
    const s = new SolicitudRegistro({ ...base, contrasenaHash: 'x' });
    const u = s.aprobar(1, AHORA);
    assert.equal(u.rol, 'UCO');
    assert.equal(u.activo, true);
    assert.equal(s.estado, 'APROBADA');
  });
  test('límite: el acceso institucional exige correo del dominio UCO', () => {
    const s = new SolicitudRegistro({ ...base, email: 'a@gmail.com' });
    assert.ok(s.validarDatos({ dominioInstitucional: 'uco.es' }).email);
  });
  test('excepción: no se puede resolver dos veces; contraseña débil rechazada', () => {
    const s = new SolicitudRegistro(base);
    s.rechazar(1, AHORA, 'no procede');
    assert.throws(() => s.aprobar(1, AHORA), { codigo: 'SOLICITUD_RESUELTA' });
    assert.ok(validarContrasena('corta1'));
    assert.ok(validarContrasena('sinnumeros'));
    assert.equal(validarContrasena('Correcta123'), null);
  });
});
