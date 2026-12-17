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

  grupo: '3008',
  integrantes: [
    { nombre: 'Daniel Bello Cañete', usuario: 'i52becad' },
    { nombre: 'Alejandro Ligero González', usuario: 'b42ligoa' },
    { nombre: 'Jesús Jiménez Gámez', usuario: null }, // sin usuario asignado en el tablero de YouTrack
  ],

  github: 'https://github.com/aalee06/equipo-308',
  youtrack: 'https://b42ligoa.youtrack.cloud', // instancia YouTrack, proyecto «Proyecto CICT» (PC)
  youtrackProyecto: 'https://b42ligoa.youtrack.cloud/issue/PC-1',
  video: null, // URL del vídeo tutorial (YouTube oculto, OneDrive UCO o Google Drive)

  // Roles Scrum por sprint (Product Owner / Scrum Master). null = pendiente de indicar.
  sprints: [
    { n: 1, nombre: 'Análisis, especificación y diseño', inicio: '6 oct 2026', fin: '10 nov 2026', po: null, sm: null },
    { n: 2, nombre: 'Implementación, pruebas y documentación', inicio: '1 dic 2026', fin: '19 dic 2026', po: null, sm: null },
  ],
};
