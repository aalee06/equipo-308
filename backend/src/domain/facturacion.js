import { EstadoReserva, TipoCliente } from './enums.js';
import { redondear2, inicioMesSiguiente } from '../util.js';

// Departamento UCO, institución externa o empresa a la que se imputa y factura el uso.
export class Cliente {
  constructor(d) {
    this.id = d.id;
    this.nombre = d.nombre;
    this.tipo = d.tipo;
    this.cif = d.cif ?? null;
  }
  esUCO() {
    return this.tipo === TipoCliente.DEPARTAMENTO_UCO;
  }
  tarifaHora(tarifas) {
    return tarifas[this.tipo] ?? 0;
  }
}

export class Cargo {
  constructor(d) {
    this.id = d.id;
    this.facturaId = d.facturaId ?? null;
    this.reservaId = d.reservaId;
    this.concepto = d.concepto;
    this.horas = d.horas;
    this.tarifaHora = d.tarifaHora;
    this.importe = d.importe ?? 0;
    this.mes = d.mes;
    this.anio = d.anio;
  }
  // [Q4] importe = horas de la franja × tarifa/hora del tipo de cliente.
  calcularImporte(reserva, tarifaHora) {
    this.horas = reserva.franja.horas;
    this.tarifaHora = tarifaHora;
    this.importe = redondear2(this.horas * tarifaHora);
    return this.importe;
  }
}

export class Factura {
  constructor(d) {
    this.id = d.id;
    this.numero = d.numero;
    this.clienteId = d.clienteId;
    this.mes = d.mes;
    this.anio = d.anio;
    this.fechaEmision = d.fechaEmision;
    this.total = d.total ?? 0;
    this.cargos = d.cargos ?? [];
  }
  anadirCargo(cargo) {
    this.cargos.push(cargo);
  }
  calcularTotal() {
    this.total = redondear2(this.cargos.reduce((s, c) => s + c.importe, 0));
    return this.total;
  }
}

// Informe (abstracta): datos comunes de los informes mensuales (CU-18, CU-20).
export class Informe {
  constructor({ mes, anio, fechaGeneracion }) {
    if (new.target === Informe) throw new TypeError('Informe es una clase abstracta');
    this.mes = mes;
    this.anio = anio;
    this.fechaGeneracion = fechaGeneracion;
  }
  mesFinalizado(ahora = new Date()) {
    return ahora >= inicioMesSiguiente(this.anio, this.mes);
  }
  generar() {
    throw new Error('generar() debe implementarse en la subclase');
  }
}

export class InformeUso extends Informe {
  constructor(d) {
    super(d);
    this.cliente = d.cliente;
    this.equiposUtilizados = [];
  }
  // reservas: confirmadas del cliente en el mes; equipos: Map id → Equipo.
  generar(reservas, equipos) {
    const porEquipo = new Map();
    for (const r of reservas) {
      const acc = porEquipo.get(r.equipoId) ?? { equipoId: r.equipoId, reservas: 0, horas: 0 };
      acc.reservas += 1;
      acc.horas = redondear2(acc.horas + r.franja.horas);
      porEquipo.set(r.equipoId, acc);
    }
    this.equiposUtilizados = [...porEquipo.values()]
      .map((e) => ({ ...e, nombre: equipos.get(e.equipoId)?.nombre ?? `Equipo ${e.equipoId}` }))
      .sort((a, b) => b.horas - a.horas);
    this.totalReservas = reservas.length;
    this.totalHoras = redondear2(this.equiposUtilizados.reduce((s, e) => s + e.horas, 0));
    return this;
  }
}

export class InformeActividad extends Informe {
  generar({ reservas, partes, equipos, clientes }) {
    const confirmadas = reservas.filter((r) => r.estado === EstadoReserva.CONFIRMADA);
    this.totalReservas = confirmadas.length;
    this.canceladas = reservas.filter((r) => r.estado === EstadoReserva.CANCELADA).length;
    this.noConcedidas = reservas.filter((r) => r.estado === EstadoReserva.NO_CONCEDIDA).length;
    this.totalIncidencias = partes.length;
    this.horasUso = redondear2(confirmadas.reduce((s, r) => s + r.franja.horas, 0));

    const acumula = (clave, nombre) => {
      const m = new Map();
      for (const r of confirmadas) {
        const k = clave(r);
        const a = m.get(k) ?? { nombre: nombre(r), reservas: 0, horas: 0 };
        a.reservas += 1;
        a.horas = redondear2(a.horas + r.franja.horas);
        m.set(k, a);
      }
      return [...m.values()].sort((x, y) => y.horas - x.horas);
    };
    this.porEquipo = acumula(
      (r) => r.equipoId,
      (r) => equipos.get(r.equipoId)?.nombre ?? `Equipo ${r.equipoId}`,
    );
    this.porCliente = acumula(
      (r) => r.clienteId,
      (r) => clientes.get(r.clienteId)?.nombre ?? 'Sin cliente',
    );
    return this;
  }
}
