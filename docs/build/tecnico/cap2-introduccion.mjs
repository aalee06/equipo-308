import { esc, pend } from '../lib.mjs';

export default (d, E) => {
  const A = [];
  A.push(d.h1('intro', 'Introducción', false));

  A.push(d.h2('intro-objetivo', 'Objetivo y organización del documento'));
  A.push(`<p>El presente Manual Técnico constituye la memoria técnica integral del proyecto <b>${E.proyecto}</b>, la plataforma web de gestión de equipos y laboratorios del Centro de Instrumentación Científica y Técnica (CICT) de la Universidad de Córdoba. Su objetivo es documentar, de forma trazable y verificable, todo el ciclo de desarrollo: la planificación, la especificación y el análisis de requisitos, el diseño, la implementación, las pruebas y el uso de herramientas de Inteligencia Artificial, de modo que cualquier persona con formación técnica pueda comprender, mantener y evolucionar el sistema sin necesidad de consultar el código fuente impreso.</p>`);
  A.push(`<p>El documento sigue la estructura exigida en las instrucciones de la entrega final de la asignatura. La ${d.ref('tab-estructura')} relaciona cada capítulo con su contenido y con el criterio de evaluación al que responde.</p>`);
  A.push(d.tabla('tab-estructura', 'Organización del documento y correspondencia con los criterios de evaluación.', ['Cap.', 'Contenido', 'Criterio de evaluación'], [
    ['1', 'Portada', 'Estructura y formato'],
    ['2', 'Introducción: problema, contexto, alcance, antecedentes y alternativas', 'Estructura y formato'],
    ['3', 'Planificación y metodología (Scrum), enlaces a YouTrack, cronograma y seguimiento', 'Fuentes y trabajo en equipo'],
    ['4', 'Especificación de requisitos (IEEE 830): RF, RNF, RI y RB', 'Calidad y rigor técnico'],
    ['5', 'Análisis de requisitos: historias de usuario y casos de uso', 'Calidad y rigor técnico'],
    ['6', 'Diseño del sistema: diagrama de clases, persistencia y diagramas de secuencia', 'Calidad y rigor técnico'],
    ['7', 'Validación y trazabilidad: matrices RF↔CU↔HU↔clases↔código↔pruebas', 'Coherencia y trazabilidad'],
    ['8', 'Implementación: decisiones técnicas, entorno, API y repositorio', 'Calidad y rigor técnico'],
    ['9', 'Pruebas del sistema: diseño tabular, resultados, errores y soluciones', 'Calidad y rigor técnico'],
    ['10', 'Declaración de uso de Inteligencia Artificial y auditoría crítica', 'Argumentación y auditoría IA'],
    ['11', 'Referencias y bibliografía (formato IEEE)', 'Fuentes y trabajo en equipo'],
    ['A–D', 'Anexos: API REST, diccionario de datos, puesta en marcha y glosario', 'Estructura y formato'],
  ], { anchos: ['9%', '63%', '28%'] }));
  A.push(`<p>Los identificadores se mantienen sin discrepancias de nomenclatura en todo el documento: <b>RF/RNF/RI/RB</b> para requisitos, <b>HU-nn</b> (PC-n en YouTrack) para historias de usuario, <b>CU-nn</b> para casos de uso, nombres de clase en <i>UpperCamelCase</i> sin tildes (por ejemplo, <code>ParteAveria</code>) y <b>PU-nn</b> para pruebas. Los requisitos marcados con <b>[P]</b> son propuestas del equipo pendientes de validar con el cliente.</p>`);

  A.push(d.h2('intro-problema', 'Descripción del problema abordado'));
  A.push(`<p>El Director del CICT coordina equipos analíticos y laboratorios avanzados (espectrómetros, microscopios electrónicos, difractómetros, cromatógrafos, etc.) utilizados por personal investigador de la Universidad de Córdoba y por instituciones y empresas externas. La gestión actual presenta dos problemas que el cliente ha identificado expresamente: <b>(i) solapamientos de reservas</b>, que dejan a dos equipos de trabajo citados simultáneamente sobre el mismo instrumento, y <b>(ii) incidencias de equipamiento que no quedan registradas</b>, de modo que una avería no se traduce en un bloqueo inmediato de las reservas ni en un aviso cuando el instrumento se repara.</p>`);
  A.push(`<p>A estos problemas se suma la ausencia de un criterio automático de prioridad entre la comunidad UCO y los usuarios externos, la falta de un historial de revisiones y averías por equipo, y un proceso de facturación mensual por departamento o cliente que depende de recopilar el uso manualmente.</p>`);

  A.push(d.h2('intro-contexto', 'Contexto organizativo'));
  A.push(`<p>El cliente es el Director del CICT, centro de apoyo a la investigación ubicado en el Campus de Rabanales de la Universidad de Córdoba. Intervienen en el sistema cinco perfiles de usuario, más un actor secundario de carácter técnico, descritos en la ${d.ref('tab-roles')}.</p>`);
  A.push(d.tabla('tab-roles', 'Perfiles de usuario y actores del sistema.', ['Rol', 'Funciones principales', 'Prioridad en reservas'], [
    ['Investigador UCO', 'Se registra con acceso institucional, consulta el catálogo y la disponibilidad, reserva y cancela equipos.', 'Superior'],
    ['Investigador externo / empresa', 'Mismo uso, con acceso solicitado como institución externa o como empresa.', 'Inferior a UCO'],
    ['Técnico de laboratorio', 'Registra revisiones periódicas, estado de equipos y partes de incidencia; presta supervisión cuando se solicita.', '—'],
    ['Responsable de facturación', 'Genera los informes mensuales por departamento o cliente y emite las facturas.', '—'],
    ['Administrador (Dirección) [P]', 'Aprueba altas de usuarios, gestiona roles y catálogo, consulta el estado global.', '—'],
    ['Usuario CICT', 'Rol existente cuyas funciones están pendientes de definir con el cliente (Q11).', '—'],
    ['Servicio de correo (sistema)', 'Actor secundario que envía automáticamente el aviso de equipo reparado.', '—'],
  ], { anchos: ['24%', '56%', '20%'] }));

  A.push(d.h2('intro-alcance', 'Propósito y alcance del sistema'));
  A.push(`<p><b>Propósito.</b> Proporcionar una plataforma web única que centralice la gestión de equipos y laboratorios del CICT, elimine los solapamientos de reservas mediante reglas de prioridad verificadas por el sistema y deje constancia de todas las incidencias, estados y reservas por equipo.</p>`);
  A.push(`<p><b>Qué hace el sistema (dentro del alcance).</b></p><ul>
    <li>Registro de investigadores mediante solicitud de acceso institucional o de empresa, con validación por el administrador.</li>
    <li>Gestión de roles, de acuerdo con los perfiles anteriores, y control de acceso por función.</li>
    <li>Catálogo de equipos con ubicación, zona y disponibilidad en tiempo real; gestión del catálogo por el administrador.</li>
    <li>Reserva de equipos en franjas horarias con 7 días de antelación, sin solapamientos, con prioridad UCO, solicitud opcional de técnico y cancelación regulada.</li>
    <li>Control del estado de los equipos, revisiones periódicas, partes de avería, bloqueo y reapertura de zonas, y aviso automático de reparación.</li>
    <li>Informes mensuales de uso y de actividad, y emisión de facturas por departamento o empresa.</li>
    <li>Historial por equipo, notificaciones internas al investigador y bandeja de correos enviados.</li>
  </ul>`);
  A.push(`<p><b>Qué queda fuera del alcance.</b></p><ul>
    <li>Integración con la plataforma de identidad de la UCO (inicio de sesión único) y restricción de acceso por dirección IP, anotadas como requisitos futuros en la ERS.</li>
    <li>Facturación fiscal oficial (numeración legal, factura electrónica, firma): el sistema emite <i>facturas internas</i> con numeración correlativa por mes.</li>
    <li>Cálculo definitivo de tarifas: se aplica una tarifa por hora supuesta (RB-12) hasta que el cliente confirme el modelo (Q4).</li>
    <li>Envío real de correo mediante un servidor SMTP institucional: el servicio de correo está implementado y registra cada mensaje; el transporte SMTP es un punto de extensión.</li>
    <li>Aplicación móvil nativa, sincronización con calendarios externos, gestión de inventario, compras o contratos de mantenimiento.</li>
    <li>Cancelación o reubicación automática de las reservas ya confirmadas en una zona averiada (Q3): se avisa a sus titulares, pero la decisión se deja al personal del CICT.</li>
  </ul>`);

  A.push(d.h2('intro-antecedentes', 'Antecedentes y alternativas valoradas'));
  A.push(`<p>Antes de adoptar la solución se valoraron alternativas de producto y de arquitectura. La ${d.ref('tab-alternativas')} resume las principales decisiones, su justificación y el resultado de la valoración.</p>`);
  A.push(d.tabla('tab-alternativas', 'Alternativas valoradas y decisión adoptada.', ['Decisión', 'Alternativas', 'Elección y justificación'], [
    ['Solución global', 'Hoja de cálculo y correo electrónico; producto comercial de gestión de instalaciones científicas; desarrollo a medida.', '<b>Desarrollo a medida.</b> Las reglas de prioridad UCO, el bloqueo por zona y la facturación por departamento son específicas del CICT; la hoja de cálculo no impide solapamientos, y un producto comercial exigiría adaptación y licencias fuera del alcance académico.'],
    ['Lenguaje y plataforma', 'C++ (con interfaz de escritorio o Qt); Java/Spring; Node.js (JavaScript).', '<b>Node.js 22 con JavaScript orientado a objetos.</b> Aplicación web con cliente y servidor en el mismo lenguaje, clases ES2022 con herencia y polimorfismo equivalentes a las del diagrama UML, ejecución nativa de pruebas (<code>node:test</code>) y ecosistema maduro. Se justifica la alternativa a C++ por tratarse de un sistema web multiusuario (RI-01).'],
    ['Arquitectura', 'Monolito por capas; microservicios; <i>serverless</i>.', '<b>Monolito por capas</b> con fachada (<code>CICT</code>). El volumen del CICT no justifica la complejidad operativa de los microservicios y la fachada mantiene los límites entre subsistemas.'],
    ['Interfaz', 'SPA con framework (React/Vue); renderizado en servidor; SPA sin <i>build</i>.', '<b>SPA con módulos ES nativos, sin <i>build</i>.</b> Sin dependencias de terceros en el navegador (RGPD), CSP estricta y mantenimiento sencillo.'],
    ['Persistencia', 'Ficheros; SQLite; PostgreSQL gestionado (Supabase).', '<b>PostgreSQL en Supabase</b> por su integridad relacional y la restricción <code>EXCLUDE</code> que impide solapamientos a nivel de datos. Se mantiene un almacén en memoria para desarrollo y pruebas.'],
    ['Autenticación', 'Supabase Auth; autenticación propia con JWT.', '<b>JWT propio con bcrypt.</b> El rol y la prioridad del dominio (UCO/externo) se resuelven en el servidor y se relee el usuario en cada petición; evita acoplar el dominio a un proveedor.'],
  ], { anchos: ['16%', '28%', '56%'] }));

  A.push(d.h2('intro-definiciones', 'Definiciones, acrónimos y abreviaturas'));
  A.push(d.tabla('tab-acronimos', 'Términos utilizados en el documento.', ['Término', 'Definición'], [
    ['CICT', 'Centro de Instrumentación Científica y Técnica de la Universidad de Córdoba.'],
    ['UCO', 'Universidad de Córdoba.'],
    ['ERS', 'Especificación de Requisitos del Software (IEEE 830). Versión de referencia: v2.0.'],
    ['RF / RNF / RI / RB', 'Requisito funcional / no funcional / de información / regla de negocio.'],
    ['HU / CU', 'Historia de usuario / caso de uso.'],
    ['Zona', 'Área o dispositivo del CICT (laboratorio, sala) cuyo bloqueo impide nuevas reservas.'],
    ['Franja', 'Intervalo horario [inicio, fin) de una reserva.'],
    ['Parte de avería', 'Registro de una incidencia de un equipo; mientras está abierto bloquea su zona.'],
    ['RLS', 'Row Level Security de PostgreSQL.'],
    ['JWT', 'JSON Web Token: credencial firmada con la identidad y el rol de la sesión.'],
    ['[P]', 'Requisito propuesto por el equipo y pendiente de validación con el cliente.'],
    ['Q1…Q13', 'Cuestiones abiertas planteadas al cliente durante la especificación.'],
  ], { anchos: ['22%', '78%'] }));
  return A.join('\n');
};
