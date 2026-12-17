import test, { describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { arrancar, enDias, idEquipo } from './ayudas.js';

let t;
let tokens;
before(async () => {
  t = await arrancar();
  tokens = {
    admin: await t.entrar('admin@cict.uco.es'),
    uco1: await t.entrar('lucia.moreno@uco.es'),
    uco2: await t.entrar('daniel.cabrera@uco.es'),
    ext1: await t.entrar('carlos@biolab.example.com'),
    tec: await t.entrar('tecnico@cict.uco.es'),
    fac: await t.entrar('facturacion@cict.uco.es'),
    cict: await t.entrar('usuario.cict@cict.uco.es'),
  };
});
after(() => t.cerrar());

const reservar = (token, equipoId, inicio, fin, extra = {}) =>
  t.llamar('POST', '/reservas', { token, cuerpo: { equipoId, inicio: inicio.toISOString(), fin: fin.toISOString(), ...extra } });

describe('Acceso y roles (RF-01, RF-02, RNF-02, HU-24)', () => {
  test('login correcto devuelve token y permisos, sin hash de contraseña', async () => {
    const r = await t.llamar('POST', '/auth/login', { cuerpo: { email: 'lucia.moreno@uco.es', contrasena: 'Demo1234' } });
    assert.equal(r.estado, 200);
    assert.ok(r.cuerpo.token);
    assert.ok(r.cuerpo.usuario.permisos.includes('reservas.reservar'));
    assert.equal(JSON.stringify(r.cuerpo).includes('contrasenaHash'), false);
  });
  test('credenciales incorrectas → 401 con mensaje genérico', async () => {
    const r = await t.llamar('POST', '/auth/login', { cuerpo: { email: 'lucia.moreno@uco.es', contrasena: 'mala' } });
    assert.equal(r.estado, 401);
    assert.equal(r.cuerpo.error.codigo, 'NO_AUTENTICADO');
  });
  test('sin token → 401; con rol sin permiso → 403', async () => {
    assert.equal((await t.llamar('GET', '/equipos')).estado, 401);
    assert.equal((await t.llamar('GET', '/solicitudes', { token: tokens.uco1 })).estado, 403);
    assert.equal((await t.llamar('POST', '/facturas/emitir', { token: tokens.tec, cuerpo: { mes: 1, anio: 2020 } })).estado, 403);
  });
  test('el rol «usuario CICT» solo puede consultar el catálogo (Q11)', async () => {
    assert.equal((await t.llamar('GET', '/equipos', { token: tokens.cict })).estado, 200);
    assert.equal((await t.llamar('GET', '/reservas/mias', { token: tokens.cict })).estado, 403);
  });
  test('registro: validación, duplicado y aprobación por el administrador', async () => {
    const malo = await t.llamar('POST', '/registro', { cuerpo: { nombre: 'X', apellidos: 'Y', email: 'x@gmail.com', contrasena: '123', tipoAcceso: 'INSTITUCIONAL' } });
    assert.equal(malo.estado, 422);
    assert.ok(malo.cuerpo.error.detalles.contrasena);
    assert.ok(malo.cuerpo.error.detalles.email);

    const datos = { nombre: 'Ana', apellidos: 'Prueba Sol', email: 'ana.prueba@uco.es', contrasena: 'Segura1234', tipoAcceso: 'INSTITUCIONAL', departamento: 'Dpto. de Botánica' };
    assert.equal((await t.llamar('POST', '/registro', { cuerpo: datos })).estado, 201);
    assert.equal((await t.llamar('POST', '/registro', { cuerpo: datos })).estado, 409);

    // Aún no puede entrar: solicitud pendiente
    const pendiente = await t.llamar('POST', '/auth/login', { cuerpo: { email: datos.email, contrasena: datos.contrasena } });
    assert.equal(pendiente.cuerpo.error.codigo, 'SOLICITUD_PENDIENTE');

    const lista = await t.llamar('GET', '/solicitudes?estado=PENDIENTE', { token: tokens.admin });
    const sol = lista.cuerpo.solicitudes.find((s) => s.email === datos.email);
    assert.equal(JSON.stringify(lista.cuerpo).includes('contrasenaHash'), false);
    const ok = await t.llamar('POST', `/solicitudes/${sol.id}/aprobar`, { token: tokens.admin });
    assert.equal(ok.cuerpo.usuario.rol, 'UCO');
    assert.equal((await t.llamar('POST', '/auth/login', { cuerpo: { email: datos.email, contrasena: datos.contrasena } })).estado, 200);
    assert.equal((await t.llamar('POST', `/solicitudes/${sol.id}/aprobar`, { token: tokens.admin })).estado, 409);
  });
  test('el administrador no puede cambiarse su propio rol y exige cliente para investigadores', async () => {
    const usuarios = (await t.llamar('GET', '/usuarios', { token: tokens.admin })).cuerpo.usuarios;
    const admin = usuarios.find((u) => u.rol === 'ADMINISTRADOR');
    assert.equal((await t.llamar('PATCH', `/usuarios/${admin.id}/rol`, { token: tokens.admin, cuerpo: { rol: 'TECNICO' } })).estado, 403);
    const cict = usuarios.find((u) => u.rol === 'USUARIO_CICT');
    assert.equal((await t.llamar('PATCH', `/usuarios/${cict.id}/rol`, { token: tokens.admin, cuerpo: { rol: 'UCO' } })).estado, 422);
  });
});

describe('Catálogo (RF-03, RF-04, RNF-01)', () => {
  test('muestra ubicación y disponibilidad; zona bloqueada no aparece disponible', async () => {
    const r = await t.llamar('GET', '/equipos', { token: tokens.uco1 });
    const gcms = r.cuerpo.equipos.find((e) => e.nombre.includes('GC-MS'));
    assert.equal(gcms.estado, 'DISPONIBLE');
    assert.equal(gcms.disponibilidad, 'ZONA_BLOQUEADA');
    assert.equal(gcms.reservable, false);
    assert.ok(gcms.ubicacion);
  });
  test('búsqueda tolerante a tildes y filtro de solo disponibles', async () => {
    const r = await t.llamar('GET', '/equipos?q=espectrometro&soloDisponibles=true', { token: tokens.uco1 });
    assert.ok(r.cuerpo.equipos.length > 0);
    assert.ok(r.cuerpo.equipos.every((e) => e.reservable));
    assert.equal((await t.llamar('GET', '/equipos?q=zzzz', { token: tokens.uco1 })).cuerpo.total, 0);
  });
  test('RNF-01: la búsqueda responde en menos de 2 s con un catálogo de 2000 equipos', async () => {
    const zona = await t.store.buscarUno('zonas', {});
    for (let i = 0; i < 2000; i++) {
      await t.store.crear('equipos', { nombre: `Equipo carga ${i}`, categoria: 'Prueba', ubicacion: 'Rabanales', zonaId: zona.id, estado: 'DISPONIBLE', requiereSupervision: false, retirado: false });
    }
    const t0 = performance.now();
    const r = await t.llamar('GET', '/equipos?q=carga%2019', { token: tokens.uco1 });
    assert.ok(performance.now() - t0 < 2000);
    assert.ok(r.cuerpo.total > 0);
    for (const e of await t.store.buscar('equipos', { categoria: 'Prueba' })) await t.store.actualizar('equipos', e.id, { retirado: true });
  });
});

describe('Reservas (RF-04..RF-07, CU-06..CU-10)', () => {
  test('nominal: reserva confirmada con 10 días de antelación y notificación (RF-17)', async () => {
    const eq = await idEquipo(t.store, 'Difractómetro de rayos X (polvo)');
    const r = await reservar(tokens.uco1, eq, enDias(20, 9), enDias(20, 11));
    assert.equal(r.estado, 201);
    assert.equal(r.cuerpo.reserva.estado, 'CONFIRMADA');
    const n = await t.llamar('GET', '/notificaciones', { token: tokens.uco1 });
    assert.ok(n.cuerpo.notificaciones.some((x) => x.tipo === 'RESERVA_CONFIRMADA'));
  });
  test('límite: 6 días 23 h de antelación se rechaza; exactamente 7 días se admite', async () => {
    const eq = await idEquipo(t.store, 'Microscopio confocal láser');
    const justo = new Date(Date.now() + 7 * 86_400_000 + 60_000);
    const poco = new Date(Date.now() + 7 * 86_400_000 - 3_600_000);
    const mal = await reservar(tokens.uco1, eq, poco, new Date(poco.getTime() + 3_600_000));
    assert.equal(mal.estado, 422);
    assert.equal(mal.cuerpo.error.codigo, 'ANTELACION_INSUFICIENTE');
    const bien = await reservar(tokens.uco1, eq, justo, new Date(justo.getTime() + 3_600_000));
    assert.equal(bien.estado, 201);
  });
  test('solapamiento entre usuarios del mismo tipo → franja no disponible', async () => {
    const eq = await idEquipo(t.store, 'Espectrómetro RMN 400 MHz');
    assert.equal((await reservar(tokens.uco1, eq, enDias(25, 9), enDias(25, 12))).estado, 201);
    const r = await reservar(tokens.uco2, eq, enDias(25, 11), enDias(25, 14));
    assert.equal(r.estado, 409);
    assert.equal(r.cuerpo.error.codigo, 'FRANJA_NO_DISPONIBLE');
  });
  test('CU-09: el externo pierde ante un UCO, queda «no concedida» y puede elegir otra franja', async () => {
    const eq = await idEquipo(t.store, 'Difractómetro de monocristal');
    assert.equal((await reservar(tokens.uco1, eq, enDias(30, 9), enDias(30, 12))).estado, 201);
    const r = await reservar(tokens.ext1, eq, enDias(30, 10), enDias(30, 11));
    assert.equal(r.estado, 409);
    assert.equal(r.cuerpo.error.codigo, 'RESERVA_NO_CONCEDIDA');
    assert.equal(r.cuerpo.error.reserva.estado, 'NO_CONCEDIDA');
    const mias = await t.llamar('GET', '/reservas/mias', { token: tokens.ext1 });
    assert.ok(mias.cuerpo.reservas.some((x) => x.estado === 'NO_CONCEDIDA' && x.motivoNoConcedida));
    assert.equal((await reservar(tokens.ext1, eq, enDias(31, 10), enDias(31, 11))).estado, 201);
  });
  test('CU-07 (diagrama 6.1): una solicitud UCO desplaza a una reserva externa ya confirmada', async () => {
    const eq = await idEquipo(t.store, 'Microscopio electrónico de transmisión (TEM)');
    assert.equal((await reservar(tokens.ext1, eq, enDias(40, 9), enDias(40, 12))).estado, 201);
    const r = await reservar(tokens.uco1, eq, enDias(40, 10), enDias(40, 11));
    assert.equal(r.estado, 201);
    assert.equal(r.cuerpo.desplazadas, 1);
    const n = await t.llamar('GET', '/notificaciones', { token: tokens.ext1 });
    assert.ok(n.cuerpo.notificaciones.some((x) => x.titulo.includes('desplazada')));
  });
  test('supervisión (CU-08): solo se puede solicitar técnico si el equipo lo requiere', async () => {
    const sem = await idEquipo(t.store, 'Microscopio electrónico de barrido (SEM)');
    const conf = await idEquipo(t.store, 'Microscopio confocal láser');
    const ok = await reservar(tokens.uco2, sem, enDias(50, 9), enDias(50, 11), { solicitarTecnico: true });
    assert.equal(ok.estado, 201);
    assert.ok(ok.cuerpo.solicitudTecnico);
    const no = await reservar(tokens.uco2, conf, enDias(51, 9), enDias(51, 11), { solicitarTecnico: true });
    assert.equal(no.estado, 422);
    // El técnico la ve y se la asigna (CU-11)
    const lista = await t.llamar('GET', '/supervision', { token: tokens.tec });
    const item = lista.cuerpo.reservas.find((x) => x.reservaId === ok.cuerpo.reserva.id);
    assert.ok(item);
    assert.equal((await t.llamar('POST', `/supervision/${item.solicitudId}/asignar`, { token: tokens.tec })).estado, 200);
    assert.equal((await t.llamar('POST', `/supervision/${item.solicitudId}/asignar`, { token: tokens.tec })).estado, 409);
  });
  test('cancelación (CU-10): ≥ 7 días permitida; < 7 días prohibida incluso a un usuario UCO', async () => {
    const eq = await idEquipo(t.store, 'Espectrómetro de masas ICP-MS');
    const larga = await reservar(tokens.uco1, eq, enDias(60, 9), enDias(60, 11));
    assert.equal((await t.llamar('POST', `/reservas/${larga.cuerpo.reserva.id}/cancelar`, { token: tokens.uco1 })).estado, 200);
    assert.equal((await t.llamar('POST', `/reservas/${larga.cuerpo.reserva.id}/cancelar`, { token: tokens.uco1 })).estado, 409);

    const uco = await t.store.buscarUno('usuarios', { email: 'lucia.moreno@uco.es' });
    const corta = await t.store.crear('reservas', { equipoId: eq, investigadorId: uco.id, clienteId: uco.clienteId, fechaInicio: enDias(3, 9), fechaFin: enDias(3, 11), fechaSolicitud: new Date(), estado: 'CONFIRMADA', motivoNoConcedida: null });
    const r = await t.llamar('POST', `/reservas/${corta.id}/cancelar`, { token: tokens.uco1 });
    assert.equal(r.estado, 422);
    assert.equal(r.cuerpo.error.codigo, 'CANCELACION_FUERA_DE_PLAZO');
    // y nadie puede cancelar la reserva de otro
    assert.equal((await t.llamar('POST', `/reservas/${corta.id}/cancelar`, { token: tokens.uco2 })).estado, 404);
  });
  test('excepción: datos incompletos o franja invertida → 422; equipo inexistente → 404', async () => {
    assert.equal((await t.llamar('POST', '/reservas', { token: tokens.uco1, cuerpo: {} })).estado, 422);
    const eq = await idEquipo(t.store, 'Microscopio confocal láser');
    assert.equal((await reservar(tokens.uco1, eq, enDias(70, 12), enDias(70, 10))).estado, 422);
    assert.equal((await reservar(tokens.uco1, 99999, enDias(70, 10), enDias(70, 12))).estado, 404);
  });
  test('concurrencia: dos solicitudes simultáneas a la misma franja → solo una se confirma', async () => {
    const eq = await idEquipo(t.store, 'Difractómetro de rayos X (polvo)');
    const [a, b] = await Promise.all([
      reservar(tokens.uco1, eq, enDias(80, 9), enDias(80, 12)),
      reservar(tokens.uco2, eq, enDias(80, 9), enDias(80, 12)),
    ]);
    assert.deepEqual([a.estado, b.estado].sort(), [201, 409]);
  });
});

describe('Averías (RF-08..RF-12, CU-12..CU-17)', () => {
  test('ciclo completo: parte → zona bloqueada → reserva rechazada → resolución → correo y reapertura', async () => {
    const sem = await idEquipo(t.store, 'Microscopio electrónico de barrido (SEM)');
    const conf = await idEquipo(t.store, 'Microscopio confocal láser');
    const futura = await reservar(tokens.ext1, conf, enDias(90, 9), enDias(90, 11));
    assert.equal(futura.estado, 201);

    const parte = await t.llamar('POST', '/averias', { token: tokens.tec, cuerpo: { equipoId: sem, descripcion: 'Fallo en el cañón de electrones' } });
    assert.equal(parte.estado, 201);
    assert.equal(parte.cuerpo.zona.bloqueada, true);
    assert.ok(parte.cuerpo.reservasAfectadas >= 1);

    // Catálogo: todos los equipos de la zona se muestran no disponibles
    const cat = (await t.llamar('GET', '/equipos', { token: tokens.uco1 })).cuerpo.equipos;
    assert.equal(cat.find((e) => e.id === sem).disponibilidad, 'AVERIADO');
    assert.equal(cat.find((e) => e.id === conf).disponibilidad, 'ZONA_BLOQUEADA');
    // Reservar en la zona bloqueada → 409
    const bloqueada = await reservar(tokens.uco1, conf, enDias(95, 9), enDias(95, 11));
    assert.equal(bloqueada.cuerpo.error.codigo, 'EQUIPO_BLOQUEADO');
    // El equipo con parte abierto no puede volver a «disponible» a mano
    assert.equal((await t.llamar('PATCH', `/equipos/${sem}/estado`, { token: tokens.tec, cuerpo: { estado: 'DISPONIBLE' } })).estado, 409);
    // Un segundo parte sobre el mismo equipo se rechaza
    assert.equal((await t.llamar('POST', '/averias', { token: tokens.tec, cuerpo: { equipoId: sem, descripcion: 'otro fallo cualquiera' } })).estado, 409);

    const antes = (await t.llamar('GET', '/correo', { token: tokens.admin })).cuerpo.correos.length;
    const res = await t.llamar('POST', `/averias/${parte.cuerpo.parte.id}/resolver`, { token: tokens.tec, cuerpo: { notas: 'Cañón sustituido' } });
    assert.equal(res.estado, 200);
    assert.ok(res.cuerpo.correosEnviados >= 1);
    const despues = (await t.llamar('GET', '/correo', { token: tokens.admin })).cuerpo.correos;
    assert.equal(despues.length, antes + res.cuerpo.correosEnviados);
    assert.ok(despues[0].asunto.startsWith('Equipo reparado'));

    const cat2 = (await t.llamar('GET', '/equipos', { token: tokens.uco1 })).cuerpo.equipos;
    assert.equal(cat2.find((e) => e.id === conf).disponibilidad, 'DISPONIBLE');
    assert.equal((await reservar(tokens.uco1, conf, enDias(95, 9), enDias(95, 11))).estado, 201);
    // resolver dos veces → 409
    assert.equal((await t.llamar('POST', `/averias/${parte.cuerpo.parte.id}/resolver`, { token: tokens.tec, cuerpo: {} })).estado, 409);
    // y todo queda en el historial del equipo (RF-16)
    const h = (await t.llamar('GET', `/equipos/${sem}/historial`, { token: tokens.tec })).cuerpo.eventos;
    assert.ok(h.some((x) => x.tipo === 'AVERIA_REGISTRADA') && h.some((x) => x.tipo === 'AVERIA_RESUELTA'));
  });
  test('estado en mantenimiento exige periodo (HU-14); datos del parte obligatorios (CU-14 3a)', async () => {
    const eq = await idEquipo(t.store, 'Espectrómetro RMN 400 MHz');
    assert.equal((await t.llamar('PATCH', `/equipos/${eq}/estado`, { token: tokens.tec, cuerpo: { estado: 'EN_MANTENIMIENTO' } })).estado, 422);
    const ok = await t.llamar('PATCH', `/equipos/${eq}/estado`, { token: tokens.tec, cuerpo: { estado: 'EN_MANTENIMIENTO', desde: '2030-01-10', hasta: '2030-01-12' } });
    assert.equal(ok.estado, 200);
    await t.llamar('PATCH', `/equipos/${eq}/estado`, { token: tokens.tec, cuerpo: { estado: 'DISPONIBLE' } });
    assert.equal((await t.llamar('POST', '/averias', { token: tokens.tec, cuerpo: { equipoId: eq } })).estado, 422);
  });
  test('revisiones periódicas: registro e historial por equipo (CU-13)', async () => {
    const eq = await idEquipo(t.store, 'Espectrómetro RMN 400 MHz');
    assert.equal((await t.llamar('POST', `/equipos/${eq}/revisiones`, { token: tokens.tec, cuerpo: { fecha: '2026-05-01' } })).estado, 422);
    assert.equal((await t.llamar('POST', `/equipos/${eq}/revisiones`, { token: tokens.tec, cuerpo: { fecha: '2026-05-01', resultado: 'Todo correcto' } })).estado, 201);
    const l = await t.llamar('GET', `/equipos/${eq}/revisiones`, { token: tokens.tec });
    assert.equal(l.cuerpo.revisiones[0].resultado, 'Todo correcto');
  });
});

describe('Catálogo: gestión por el administrador (CU-04)', () => {
  test('alta, edición y retirada; no se retira un equipo con reservas pendientes', async () => {
    const zona = (await t.llamar('GET', '/zonas', { token: tokens.admin })).cuerpo.zonas.find((z) => !z.bloqueada);
    const nuevo = await t.llamar('POST', '/equipos', { token: tokens.admin, cuerpo: { nombre: 'Nano-indentador', ubicacion: 'Rabanales · Planta 3', zonaId: zona.id, requiereSupervision: true } });
    assert.equal(nuevo.estado, 201);
    const id = nuevo.cuerpo.equipo.id;
    assert.equal((await t.llamar('PUT', `/equipos/${id}`, { token: tokens.admin, cuerpo: { nombre: 'Nano-indentador II', ubicacion: 'Rabanales · Planta 3', zonaId: zona.id } })).cuerpo.equipo.requiereSupervision, false);
    assert.equal((await t.llamar('POST', '/equipos', { token: tokens.admin, cuerpo: { nombre: '', ubicacion: 'x', zonaId: zona.id } })).estado, 422);
    assert.equal((await t.llamar('POST', '/equipos', { token: tokens.uco1, cuerpo: {} })).estado, 403);
    assert.equal((await reservar(tokens.uco1, id, enDias(100, 9), enDias(100, 11))).estado, 201);
    assert.equal((await t.llamar('DELETE', `/equipos/${id}`, { token: tokens.admin })).estado, 409);
  });
});

describe('Facturación (RF-13, RF-14, CU-18..CU-20)', () => {
  const mesPasado = () => {
    const hoy = new Date();
    const d = new Date(hoy.getFullYear(), hoy.getMonth() - 1, 1);
    return { mes: d.getMonth() + 1, anio: d.getFullYear() };
  };
  test('excepción: el mes en curso no ha finalizado → 409 en informes y facturas', async () => {
    const d = new Date();
    const q = `mes=${d.getMonth() + 1}&anio=${d.getFullYear()}`;
    assert.equal((await t.llamar('GET', `/informes/uso?${q}`, { token: tokens.fac })).cuerpo.error.codigo, 'MES_NO_FINALIZADO');
    assert.equal((await t.llamar('GET', `/informes/actividad?${q}`, { token: tokens.fac })).estado, 409);
    assert.equal((await t.llamar('POST', '/facturas/emitir', { token: tokens.fac, cuerpo: { mes: d.getMonth() + 1, anio: d.getFullYear() } })).estado, 409);
  });
  test('nominal: informe de uso por cliente y de actividad del mes cerrado', async () => {
    const { mes, anio } = mesPasado();
    const uso = await t.llamar('GET', `/informes/uso?mes=${mes}&anio=${anio}`, { token: tokens.fac });
    assert.equal(uso.estado, 200);
    assert.equal(uso.cuerpo.sinDatos, false);
    assert.ok(uso.cuerpo.informes.every((i) => i.equiposUtilizados.length > 0));
    const act = (await t.llamar('GET', `/informes/actividad?mes=${mes}&anio=${anio}`, { token: tokens.fac })).cuerpo.informe;
    assert.equal(act.totalReservas, 6);
    assert.equal(act.canceladas, 1);
    assert.equal(act.totalIncidencias, 1); // solo la avería resuelta del mes pasado
    assert.equal(act.horasUso, 4 + 2 + 6 + 4 + 4 + 2);
  });
  test('límite: mes sin uso → informe vacío; mes inválido → 422', async () => {
    assert.equal((await t.llamar('GET', '/informes/uso?mes=1&anio=2020', { token: tokens.fac })).cuerpo.sinDatos, true);
    assert.equal((await t.llamar('GET', '/informes/uso?mes=13&anio=2020', { token: tokens.fac })).estado, 422);
  });
  test('emisión: una factura por cliente con sus cargos; no se factura dos veces', async () => {
    const { mes, anio } = mesPasado();
    const r = await t.llamar('POST', '/facturas/emitir', { token: tokens.fac, cuerpo: { mes, anio } });
    assert.equal(r.estado, 201);
    assert.equal(r.cuerpo.facturas.length, 4);
    const quimica = r.cuerpo.facturas.find((f) => f.cliente.includes('Química'));
    assert.equal(quimica.total, (4 + 2) * 20); // 6 h × 20 €/h (departamento UCO)
    const biolab = r.cuerpo.facturas.find((f) => f.cliente.includes('BioLab'));
    assert.equal(biolab.total, (4 + 4) * 60); // 8 h × 60 €/h (empresa)
    assert.equal(biolab.cargos.length, 2);

    const otra = await t.llamar('POST', '/facturas/emitir', { token: tokens.fac, cuerpo: { mes, anio } });
    assert.equal(otra.cuerpo.facturas.length, 0);
    assert.ok(otra.cuerpo.mensaje);
    const lista = await t.llamar('GET', `/facturas?mes=${mes}&anio=${anio}`, { token: tokens.fac });
    assert.equal(lista.cuerpo.facturas.length, 4);
    assert.match(lista.cuerpo.facturas[0].numero, /^F-\d{6}-\d{4}$/);
  });
});
