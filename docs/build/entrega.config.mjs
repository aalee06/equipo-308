// ============================================================================================
//  DATOS DE LA ENTREGA — edita aquí lo que solo conoce el equipo y vuelve a ejecutar:
//      cd docs/build && npm run docs
//  Los campos en `null` aparecen resaltados en amarillo en los PDF para que no se olviden.
// ============================================================================================
export const ENTREGA = {
  empresa: 'Cordubae Software Labs', // empresa ficticia de desarrollo (cámbiala si queréis otro nombre)
  lema: 'Ingeniería del software para la ciencia',
  proyecto: 'SG-CICT',
  titulo: 'Plataforma web de gestión de equipos y laboratorios del CICT',
  version: '1.0',
  fecha: '17 de diciembre de 2026',
  asignatura: 'Ingeniería del Software (101393)',
  curso: 'Grado en Ingeniería Informática · Curso 2026–2027',
  centro: 'Escuela Politécnica Superior de Córdoba · Universidad de Córdoba',

  grupo: '308',
  integrantes: [
    { nombre: 'Daniel Bello Cañete', usuario: 'i52becad' },
    { nombre: 'Alejandro Ligero González', usuario: 'b42ligoa' },
    { nombre: 'Jesús Fernández Bueno', usuario: null }, // sin usuario asignado en el tablero de YouTrack
  ],

  github: 'https://github.com/aalee06/equipo-308',
  youtrack: 'https://b42ligoa.youtrack.cloud', // instancia YouTrack, proyecto «Proyecto CICT» (PC)
  youtrackProyecto: 'https://b42ligoa.youtrack.cloud/issue/PC-1',
  video: null, // URL del vídeo tutorial (YouTube oculto, OneDrive UCO o Google Drive)
  soporte: 'soporte.cict@cict.uco.es · 957 00 00 00 (L–V, 9:00–14:00)', // contacto ficticio del CICT

  // Roles Scrum por sprint (Product Owner / Scrum Master). null = pendiente de indicar.
  // Calendario oficial de la asignatura: 5 sprints semanales (entrega de la documentación: 21 dic).
  // `resultado`: solo lo que consta en YouTrack, GitHub o Supabase.
  sprints: [
    { n: 1, nombre: 'Análisis y especificación', inicio: '16 nov 2026', fin: '22 nov 2026', po: 'Daniel Bello Cañete', sm: 'Alejandro Ligero González',
      resultado: 'Backlog de 26 HU (PC-1 a PC-26, creadas el 6–13 oct y resueltas el 10 nov), casos de uso, matrices de trazabilidad y diseño (Entregables 2, 3 y 4).' },
    { n: 2, nombre: 'Sin tarjetas registradas', inicio: '23 nov 2026', fin: '29 nov 2026', po: 'Alejandro Ligero González', sm: 'Jesús Fernández Bueno',
      resultado: 'Sin tarjetas registradas en YouTrack. El repositorio se creó el 24 nov.' },
    { n: 3, nombre: 'Implementación: backend, base de datos y frontend', inicio: '30 nov 2026', fin: '6 dic 2026', po: 'Jesús Fernández Bueno', sm: 'Daniel Bello Cañete',
      resultado: 'API REST y dominio (PC-27), esquema PostgreSQL aplicado en Supabase el 1 dic (PC-28) y frontend por roles (PC-29).' },
    { n: 4, nombre: 'Sin tarjetas registradas', inicio: '7 dic 2026', fin: '13 dic 2026', po: 'Daniel Bello Cañete', sm: 'Alejandro Ligero González',
      resultado: 'Sin tarjetas registradas en YouTrack.' },
    { n: 5, nombre: 'Pruebas, documentación y entrega', inicio: '14 dic 2026', fin: '20 dic 2026', po: 'Alejandro Ligero González', sm: 'Jesús Fernández Bueno',
      resultado: '47 pruebas automáticas (PC-30), Manual Técnico (PC-31), Manual de Usuario (PC-32), publicación en GitHub y guion del vídeo (PC-33, grabación pendiente).' },
  ],
};
