export const MS_HORA = 3_600_000;
export const MS_DIA = 86_400_000;

export const redondear2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

export const inicioDeMes = (anio, mes) => new Date(anio, mes - 1, 1);
export const inicioMesSiguiente = (anio, mes) => new Date(anio, mes, 1);
export const enMes = (fecha, anio, mes) => {
  const f = new Date(fecha);
  return f >= inicioDeMes(anio, mes) && f < inicioMesSiguiente(anio, mes);
};

export const soloFecha = (fecha) => new Date(fecha).toISOString().slice(0, 10);

// Texto sin tildes y en minúsculas, para búsquedas tolerantes.
export const normalizar = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
