import { crearApp } from '../src/app.js';
import { config } from '../src/config.js';
import { MemoryStore } from '../src/store/memoryStore.js';
import { PgStore } from '../src/store/pgStore.js';
import { sembrar, CONTRASENA_DEMO } from '../src/store/seed.js';

// Levanta la aplicación completa con datos demo en un puerto efímero.
export const arrancar = async () => {
  // TEST_PG=<DATABASE_URL> ejecuta la misma batería contra PostgreSQL (vacía las tablas antes).
  const store = process.env.TEST_PG ? new PgStore(process.env.TEST_PG) : new MemoryStore();
  if (store.vaciar) await store.vaciar();
  await sembrar(store);
  const { app, cict } = crearApp({ store, config: { ...config, datosDemo: true }, limitarLogin: false });
  const servidor = await new Promise((res) => {
    const s = app.listen(0, () => res(s));
  });
  const base = `http://127.0.0.1:${servidor.address().port}/api`;

  const llamar = async (metodo, ruta, { token, cuerpo } = {}) => {
    const resp = await fetch(base + ruta, {
      method: metodo,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    const texto = await resp.text();
    return { estado: resp.status, cuerpo: texto ? JSON.parse(texto) : null };
  };
  const entrar = async (email) => {
    const r = await llamar('POST', '/auth/login', { cuerpo: { email, contrasena: CONTRASENA_DEMO } });
    return r.cuerpo.token;
  };
  return { store, cict, llamar, entrar, cerrar: () => new Promise((res) => servidor.close(res)) };
};

// Fecha relativa a ahora, con hora local fija.
export const enDias = (dias, hora = 10) => {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  d.setHours(hora, 0, 0, 0);
  return d;
};

export const idEquipo = async (store, nombre) => (await store.buscarUno('equipos', { nombre })).id;
