import bcrypt from 'bcryptjs';

export const CONTRASENA_DEMO = 'Demo1234';

// Datos de demostración (solo desarrollo). Las fechas son relativas a "ahora" para que la demo siempre
// tenga reservas futuras (reservables con 7 días de antelación) y un mes pasado completo que facturar.
export const sembrar = async (store, ahora = new Date()) => {
  const hash = bcrypt.hashSync(CONTRASENA_DEMO, 10);
  const dia = (dias, h = 9, min = 0) => {
    const d = new Date(ahora);
    d.setDate(d.getDate() + dias);
    d.setHours(h, min, 0, 0);
    return d;
  };
  const mesPasado = (diaDelMes, h, hFin) => {
    const inicio = new Date(ahora.getFullYear(), ahora.getMonth() - 1, diaDelMes, h, 0, 0, 0);
    const fin = new Date(ahora.getFullYear(), ahora.getMonth() - 1, diaDelMes, hFin, 0, 0, 0);
    return [inicio, fin];
  };

  // Clientes
  const quimica = await store.crear('clientes', { nombre: 'Dpto. de Química Analítica (UCO)', tipo: 'DEPARTAMENTO_UCO', cif: null });
  const fisica = await store.crear('clientes', { nombre: 'Dpto. de Física Aplicada (UCO)', tipo: 'DEPARTAMENTO_UCO', cif: null });
  const biolab = await store.crear('clientes', { nombre: 'BioLab Soluciones S.L.', tipo: 'EMPRESA', cif: 'B14123456' });
  const instExt = await store.crear('clientes', { nombre: 'Universidad de Jaén', tipo: 'INSTITUCION_EXTERNA', cif: 'Q1818002F' });

  // Usuarios (todos con la misma contraseña de demostración)
  const u = (d) => store.crear('usuarios', { contrasenaHash: hash, activo: true, creadoEn: ahora, ...d });
  const admin = await u({ nombre: 'Marta', apellidos: 'Álvarez Gil', email: 'admin@cict.uco.es', rol: 'ADMINISTRADOR' });
  const uco1 = await u({ nombre: 'Lucía', apellidos: 'Moreno Pérez', email: 'lucia.moreno@uco.es', rol: 'UCO', clienteId: quimica.id, telefono: '957 000 111', codigoUCO: 'UCO-4821' });
  const uco2 = await u({ nombre: 'Daniel', apellidos: 'Cabrera Ruiz', email: 'daniel.cabrera@uco.es', rol: 'UCO', clienteId: fisica.id, codigoUCO: 'UCO-5377' });
  const ext1 = await u({ nombre: 'Carlos', apellidos: 'Ortega Vidal', email: 'carlos@biolab.example.com', rol: 'EXTERNO_EMPRESA', clienteId: biolab.id, tipoAcceso: 'EMPRESA', entidad: biolab.nombre });
  const ext2 = await u({ nombre: 'Elena', apellidos: 'Serrano Díaz', email: 'elena.serrano@ujaen.example.es', rol: 'EXTERNO_EMPRESA', clienteId: instExt.id, tipoAcceso: 'EMPRESA', entidad: instExt.nombre });
  const tec1 = await u({ nombre: 'Javier', apellidos: 'Reyes Mora', email: 'tecnico@cict.uco.es', rol: 'TECNICO', especialidad: 'Microscopía electrónica' });
  await u({ nombre: 'Sara', apellidos: 'Lara Núñez', email: 'tecnico2@cict.uco.es', rol: 'TECNICO', especialidad: 'Cromatografía y espectrometría' });
  await u({ nombre: 'Pablo', apellidos: 'Gómez Rivas', email: 'facturacion@cict.uco.es', rol: 'FACTURACION', departamento: 'Contabilidad' });
  await u({ nombre: 'Inés', apellidos: 'Castro Vega', email: 'usuario.cict@cict.uco.es', rol: 'USUARIO_CICT' });

  // Zonas y equipos
  const zMic = await store.crear('zonas', { nombre: 'Laboratorio de Microscopía', bloqueada: false });
  const zEsp = await store.crear('zonas', { nombre: 'Laboratorio de Espectrometría', bloqueada: false });
  const zDif = await store.crear('zonas', { nombre: 'Laboratorio de Difracción', bloqueada: false });
  const zCro = await store.crear('zonas', { nombre: 'Laboratorio de Cromatografía', bloqueada: true }); // avería abierta (HPLC)

  const e = (d) => store.crear('equipos', { estado: 'DISPONIBLE', requiereSupervision: false, mantenimientoDesde: null, mantenimientoHasta: null, retirado: false, ...d });
  const sem = await e({ nombre: 'Microscopio electrónico de barrido (SEM)', categoria: 'Microscopio', descripcion: 'Alta resolución con detector EDS para microanálisis.', ubicacion: 'Rabanales · Planta baja', zonaId: zMic.id, requiereSupervision: true });
  const tem = await e({ nombre: 'Microscopio electrónico de transmisión (TEM)', categoria: 'Microscopio', descripcion: 'Imagen y difracción de electrones a escala atómica.', ubicacion: 'Rabanales · Planta baja', zonaId: zMic.id, requiereSupervision: true });
  const conf = await e({ nombre: 'Microscopio confocal láser', categoria: 'Microscopio', descripcion: 'Imagen óptica 3D de muestras biológicas.', ubicacion: 'Rabanales · Planta baja', zonaId: zMic.id });
  const icp = await e({ nombre: 'Espectrómetro de masas ICP-MS', categoria: 'Espectrómetro', descripcion: 'Análisis multielemental a nivel de trazas.', ubicacion: 'Rabanales · Planta 1', zonaId: zEsp.id, requiereSupervision: true });
  await e({ nombre: 'Espectrómetro RMN 400 MHz', categoria: 'Espectrómetro', descripcion: 'Resonancia magnética nuclear en disolución.', ubicacion: 'Rabanales · Planta 1', zonaId: zEsp.id, requiereSupervision: true });
  const desdeMant = ahora.toISOString().slice(0, 10);
  const hastaMant = dia(5).toISOString().slice(0, 10);
  await e({ nombre: 'Espectrómetro FTIR', categoria: 'Espectrómetro', descripcion: 'Espectroscopía infrarroja por transformada de Fourier.', ubicacion: 'Rabanales · Planta 1', zonaId: zEsp.id, estado: 'EN_MANTENIMIENTO', mantenimientoDesde: desdeMant, mantenimientoHasta: hastaMant });
  const drx = await e({ nombre: 'Difractómetro de rayos X (polvo)', categoria: 'Difractómetro', descripcion: 'Identificación de fases cristalinas.', ubicacion: 'Rabanales · Planta 2', zonaId: zDif.id });
  await e({ nombre: 'Difractómetro de monocristal', categoria: 'Difractómetro', descripcion: 'Resolución de estructuras cristalinas.', ubicacion: 'Rabanales · Planta 2', zonaId: zDif.id, requiereSupervision: true });
  await e({ nombre: 'Cromatógrafo de gases GC-MS', categoria: 'Cromatógrafo', descripcion: 'Separación e identificación de compuestos volátiles.', ubicacion: 'Rabanales · Planta 1', zonaId: zCro.id });
  const hplc = await e({ nombre: 'Cromatógrafo de líquidos HPLC', categoria: 'Cromatógrafo', descripcion: 'Separación de compuestos no volátiles.', ubicacion: 'Rabanales · Planta 1', zonaId: zCro.id, estado: 'AVERIADO' });

  // Avería abierta (zona de cromatografía bloqueada) y una resuelta del mes pasado
  await store.crear('partesAveria', { equipoId: hplc.id, zonaId: zCro.id, tecnicoId: tec1.id, fecha: new Date(ahora.getTime() - 3 * 3_600_000), descripcion: 'Fallo en la bomba de alta presión: no alcanza la presión de trabajo.', estado: 'ABIERTO', fechaResolucion: null, resueltoPor: null, notasResolucion: null });
  await store.crear('partesAveria', { equipoId: tem.id, zonaId: zMic.id, tecnicoId: tec1.id, fecha: mesPasado(3, 9, 9)[0], descripcion: 'Pérdida de vacío en la columna.', estado: 'RESUELTO', fechaResolucion: mesPasado(5, 9, 9)[0], resueltoPor: tec1.id, notasResolucion: 'Sustitución de junta tórica.' });
  await store.crear('eventos', { tipo: 'AVERIA_REGISTRADA', equipoId: hplc.id, usuarioId: tec1.id, descripcion: 'Avería: fallo en la bomba. Zona «Laboratorio de Cromatografía» bloqueada', datos: null, fecha: new Date(ahora.getTime() - 3 * 3_600_000) });
  await store.crear('revisiones', { equipoId: sem.id, tecnicoId: tec1.id, fecha: dia(-30).toISOString().slice(0, 10), resultado: 'Revisión semestral correcta. Filamento sustituido.' });
  await store.crear('revisiones', { equipoId: icp.id, tecnicoId: tec1.id, fecha: dia(-45).toISOString().slice(0, 10), resultado: 'Calibración del nebulizador. Sin incidencias.' });

  // Uso del mes pasado (facturable)
  const uso = async (equipo, usuario, cliente, [inicio, fin]) =>
    store.crear('reservas', { equipoId: equipo.id, investigadorId: usuario.id, clienteId: cliente.id, fechaInicio: inicio, fechaFin: fin, fechaSolicitud: new Date(inicio.getTime() - 20 * 86_400_000), estado: 'CONFIRMADA', motivoNoConcedida: null });
  await uso(sem, uco1, quimica, mesPasado(5, 9, 13));
  await uso(icp, uco1, quimica, mesPasado(8, 10, 12));
  await uso(tem, uco2, fisica, mesPasado(12, 9, 15));
  await uso(hplc, ext1, biolab, mesPasado(15, 8, 12));
  await uso(drx, ext1, biolab, mesPasado(20, 10, 14));
  await uso(conf, ext2, instExt, mesPasado(18, 9, 11));
  await store.crear('reservas', { equipoId: conf.id, investigadorId: ext2.id, clienteId: instExt.id, fechaInicio: mesPasado(22, 9, 11)[0], fechaFin: mesPasado(22, 9, 11)[1], fechaSolicitud: mesPasado(1, 9, 9)[0], estado: 'CANCELADA', motivoNoConcedida: null });

  // Reservas futuras
  const r1 = await store.crear('reservas', { equipoId: sem.id, investigadorId: uco1.id, clienteId: quimica.id, fechaInicio: dia(10, 10), fechaFin: dia(10, 13), fechaSolicitud: ahora, estado: 'CONFIRMADA', motivoNoConcedida: null });
  await store.crear('solicitudesTecnico', { reservaId: r1.id, fecha: ahora, estado: 'PENDIENTE', tecnicoId: null });
  await store.crear('reservas', { equipoId: conf.id, investigadorId: ext1.id, clienteId: biolab.id, fechaInicio: dia(12, 9), fechaFin: dia(12, 12), fechaSolicitud: ahora, estado: 'CONFIRMADA', motivoNoConcedida: null });

  // Solicitud de acceso pendiente
  await store.crear('solicitudesRegistro', {
    nombre: 'Raúl', apellidos: 'Jiménez Torres', email: 'raul.jimenez@uco.es', contrasenaHash: hash, telefono: null,
    tipoAcceso: 'INSTITUCIONAL', departamento: 'Dpto. de Química Orgánica (UCO)', entidad: null, tipoCliente: null, cif: null,
    estado: 'PENDIENTE', fechaSolicitud: dia(-1, 12), motivoRechazo: null, resueltaPor: null, fechaResolucion: null,
  });
  await store.crear('solicitudesRegistro', {
    nombre: 'Nuria', apellidos: 'Blanco Ferrer', email: 'nuria@quimicasur.example.com', contrasenaHash: hash, telefono: '600 123 456',
    tipoAcceso: 'EMPRESA', departamento: null, entidad: 'Química del Sur S.A.', tipoCliente: 'EMPRESA', cif: 'A41234567',
    estado: 'PENDIENTE', fechaSolicitud: dia(-1, 17), motivoRechazo: null, resueltaPor: null, fechaResolucion: null,
  });
  return { admin };
};
