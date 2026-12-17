import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import { crearRutas } from './routes.js';
import { CICT } from './services/cict.js';
import { ErrorNegocio } from './errors.js';

const dirFrontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend');

export const crearApp = ({ store, config, reloj, transporteCorreo, limitarLogin = true }) => {
  const cict = new CICT({ store, config, reloj, transporteCorreo });
  const app = express();
  app.disable('x-powered-by');
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          // En desarrollo se sirve por http://localhost: no se fuerza HTTPS.
          'upgrade-insecure-requests': config.produccion ? [] : null,
        },
      },
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', crearRutas({ cict, config, limitarLogin }));
  app.use('/api', (_req, _res) => {
    throw new ErrorNegocio('NO_ENCONTRADO', 'Recurso no encontrado', 404);
  });

  app.use(express.static(dirFrontend, { extensions: ['html'] }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof ErrorNegocio) {
      return res.status(err.estado).json({ error: { codigo: err.codigo, mensaje: err.message, ...err.extra } });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { codigo: 'JSON_INVALIDO', mensaje: 'El cuerpo de la petición no es JSON válido' } });
    }
    if (err.type === 'entity.too.large') {
      return res.status(413).json({ error: { codigo: 'CUERPO_DEMASIADO_GRANDE', mensaje: 'Petición demasiado grande' } });
    }
    console.error(err);
    res.status(500).json({ error: { codigo: 'ERROR_INTERNO', mensaje: 'Se ha producido un error inesperado' } });
  });

  return { app, cict };
};
