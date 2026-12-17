import { config } from './config.js';
import { crearApp } from './app.js';
import { MemoryStore } from './store/memoryStore.js';
import { PgStore } from './store/pgStore.js';
import { sembrar, CONTRASENA_DEMO } from './store/seed.js';

const crearAlmacen = async () => {
  if (config.almacen === 'supabase') {
    if (!process.env.DATABASE_URL) throw new Error('STORE=supabase requiere DATABASE_URL (ver .env.example)');
    const store = new PgStore(process.env.DATABASE_URL);
    // Datos demo solo si la base está vacía (nunca se sobrescribe nada)
    if (config.datosDemo && (await store.buscar('usuarios', {}, { limite: 1 })).length === 0) await sembrar(store);
    return store;
  }
  const store = new MemoryStore();
  if (config.datosDemo) await sembrar(store);
  return store;
};

const store = await crearAlmacen();
const { app } = crearApp({ store, config });

app.listen(config.puerto, () => {
  console.log(`SG-CICT escuchando en http://localhost:${config.puerto}  (almacén: ${config.almacen})`);
  if (config.datosDemo) {
    console.log(`Datos de demostración cargados. Contraseña de todas las cuentas demo: ${CONTRASENA_DEMO}`);
  }
});
