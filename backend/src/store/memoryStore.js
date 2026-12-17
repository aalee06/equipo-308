// Almacén en memoria para desarrollo y pruebas.
//
// CONTRATO DE PERSISTENCIA (lo que deberá implementar SupabaseStore):
//   crear(tabla, datos)            → fila con `id` generado
//   porId(tabla, id)               → fila | null
//   buscarUno(tabla, where)        → fila | null
//   buscar(tabla, where, opciones) → fila[]   (opciones: { orden, desc, limite })
//   actualizar(tabla, id, cambios) → fila | null
//   eliminar(tabla, id)            → boolean
//
// `where` es un objeto de igualdades; un array equivale a IN (...) y `null` a IS NULL.
// Las filas usan camelCase y las fechas viajan como cadenas ISO-8601.

const normalizar = (datos) =>
  Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v instanceof Date ? v.toISOString() : v]));

const coincide = (fila, where) =>
  Object.entries(where).every(([k, v]) => {
    if (Array.isArray(v)) return v.includes(fila[k]);
    if (v === null) return fila[k] == null;
    return fila[k] === v;
  });

export class MemoryStore {
  #tablas = new Map();
  #secuencias = new Map();

  #tabla(nombre) {
    if (!this.#tablas.has(nombre)) this.#tablas.set(nombre, new Map());
    return this.#tablas.get(nombre);
  }

  async crear(tabla, datos) {
    const id = (this.#secuencias.get(tabla) ?? 0) + 1;
    this.#secuencias.set(tabla, id);
    const fila = { ...normalizar(datos), id };
    this.#tabla(tabla).set(id, fila);
    return structuredClone(fila);
  }

  async porId(tabla, id) {
    const fila = this.#tabla(tabla).get(Number(id));
    return fila ? structuredClone(fila) : null;
  }

  async buscarUno(tabla, where) {
    for (const fila of this.#tabla(tabla).values()) {
      if (coincide(fila, where)) return structuredClone(fila);
    }
    return null;
  }

  async buscar(tabla, where = {}, { orden, desc = false, limite } = {}) {
    let filas = [...this.#tabla(tabla).values()].filter((f) => coincide(f, where));
    if (orden) {
      filas.sort((a, b) => (a[orden] < b[orden] ? -1 : a[orden] > b[orden] ? 1 : 0) * (desc ? -1 : 1));
    }
    if (limite) filas = filas.slice(0, limite);
    return structuredClone(filas);
  }

  async actualizar(tabla, id, cambios) {
    const fila = this.#tabla(tabla).get(Number(id));
    if (!fila) return null;
    Object.assign(fila, normalizar(cambios));
    return structuredClone(fila);
  }

  async eliminar(tabla, id) {
    return this.#tabla(tabla).delete(Number(id));
  }
}
