import { esc } from '../lib.mjs';
import { RF, RNF, RI, RB, EQUIV_RF, EQUIV_OTROS } from '../datos/requisitos.mjs';

const origen = (o) => (o === 'S' ? 'Solicitado' : 'Inferido [P]');
const prio = { M: 'Alta (Must)', S: 'Media (Should)', C: 'Baja (Could)' };

export default (d) => {
  const A = [];
  A.push(d.h1('req', 'Especificación de requisitos (estándar IEEE 830)'));
  A.push(`<p>Este capítulo recoge el catálogo codificado, priorizado y verificable de requisitos funcionales (RF), no funcionales (RNF), de información (RI) y reglas de negocio (RB), siguiendo la estructura de la norma IEEE Std 830-1998 [1]. Los requisitos proceden de la entrevista con el Director del CICT (documento de Especificaciones) y de las sesiones de refinamiento posteriores (ERS v2.0). Cada requisito indica expresamente su <b>origen</b>: <i>solicitado</i> (declarado por el cliente) o <i>inferido</i> (propuesta del equipo, marcada [P], que debe validarse).</p>`);

  A.push(d.h2('req-intro', 'Introducción a la ERS'));
  A.push(d.h3('req-intro-prop', 'Propósito y ámbito'));
  A.push(`<p>La ERS define de forma completa, consistente y verificable lo que debe hacer el sistema SG-CICT. Está dirigida al cliente (para su validación), al equipo de desarrollo (como base del diseño y de las pruebas) y al profesorado (para su evaluación). El ámbito es el descrito en la ${d.ref('intro-alcance')}.</p>`);
  A.push(d.h3('req-intro-gen', 'Perspectiva del producto, funciones y restricciones'));
  A.push(`<p><b>Perspectiva.</b> SG-CICT es un sistema autónomo, accesible desde navegador, que no depende de otros sistemas de la UCO. Interactúa con un servicio de correo y con una base de datos relacional.</p>
  <p><b>Funciones principales.</b> Acceso y roles; catálogo y disponibilidad; reservas con prioridad; estado, revisiones y averías de equipos; facturación e informes mensuales.</p>
  <p><b>Restricciones.</b> Acceso mediante navegador web (RNF-04); permisos según el rol del usuario (RNF-02); tiempo de búsqueda no superior a 2 segundos (RNF-01); tratamiento de datos conforme al RGPD (RNF-03).</p>
  <p><b>Suposiciones y dependencias.</b> El cliente validará las cuestiones abiertas (${d.ref('req-pendientes')}); las decisiones adoptadas por defecto son configurables; el CICT facilitará un servidor de correo cuando se desee el envío real.</p>`);

  A.push(d.h2('req-rf', 'Requisitos funcionales (RF)'));
  A.push(`<p>La ${d.ref('tab-rf')} lista los requisitos funcionales con su origen, su prioridad según el método MoSCoW y la forma de verificación. Los requisitos RF-01 a RF-14 siguen la numeración de la ERS v2.0 utilizada en los Entregables 1 a 4; RF-15 a RF-17 son propuestas del equipo.</p>`);
  A.push(d.tabla('tab-rf', 'Catálogo de requisitos funcionales.', ['ID', 'Requisito', 'Origen', 'Prioridad', 'Verificación'],
    RF.map((r) => [`<b>${r.id}</b>`, `<b>${esc(r.t)}.</b> ${esc(r.d)}`, origen(r.o), prio[r.prio], esc(r.v)]), { anchos: ['8%', '52%', '11%', '11%', '18%'], compacta: true }));

  A.push(d.h2('req-rnf', 'Requisitos no funcionales (RNF) con métricas'));
  A.push(`<p>Los requisitos no funcionales se formulan con una métrica cuantitativa que permite verificarlos objetivamente (${d.ref('tab-rnf')}). Los valores indicados como «medido» proceden de la ejecución real del sistema.</p>`);
  A.push(d.tabla('tab-rnf', 'Catálogo de requisitos no funcionales.', ['ID', 'Categoría', 'Requisito', 'Métrica verificable', 'Origen'],
    RNF.map((r) => [`<b>${r.id}</b>`, esc(r.cat), `<b>${esc(r.t)}.</b> ${esc(r.d)}`, esc(r.m), origen(r.o)]), { anchos: ['8%', '13%', '34%', '33%', '12%'], compacta: true }));

  A.push(d.h2('req-ri', 'Requisitos de información (RI)'));
  A.push(`<p>Los requisitos de información describen los datos que el sistema debe almacenar (${d.ref('tab-ri')}); su implementación en tablas se detalla en la ${d.ref('dis-persistencia')}.</p>`);
  A.push(d.tabla('tab-ri', 'Catálogo de requisitos de información.', ['ID', 'Entidad', 'Información que debe conservarse', 'Origen'],
    RI.map((r) => [`<b>${r.id}</b>`, esc(r.e), esc(r.d), origen(r.o)]), { anchos: ['8%', '20%', '60%', '12%'], compacta: true }));

  A.push(d.h2('req-rb', 'Reglas de negocio (RB)'));
  A.push(`<p>Las reglas de negocio son restricciones y políticas del dominio que el sistema debe aplicar siempre (${d.ref('tab-rb')}). Cuando una regla depende de una cuestión abierta con el cliente se indica en la última columna.</p>`);
  A.push(d.tabla('tab-rb', 'Catálogo de reglas de negocio.', ['ID', 'Regla', 'Origen', 'Referencia', 'Estado con el cliente'],
    RB.map((r) => [`<b>${r.id}</b>`, esc(r.d), origen(r.o), esc(r.ref), esc(r.q)]), { anchos: ['8%', '49%', '11%', '14%', '18%'], compacta: true }));

  A.push(d.h2('req-equiv', 'Correspondencia entre numeraciones'));
  A.push(`<p>El documento de Especificaciones del cliente y la ERS v2.0 emplean numeraciones distintas para los requisitos. Para evitar discrepancias de nomenclatura se establece la equivalencia de la ${d.ref('tab-equiv-rf')} y, para los requisitos de otra naturaleza, la de la ${d.ref('tab-equiv-otros')}. En el resto del documento y del código se utiliza exclusivamente la numeración de este capítulo.</p>`);
  A.push(d.tabla('tab-equiv-rf', 'Equivalencia de requisitos funcionales entre las Especificaciones del cliente y la ERS v2.0.', ['Especificaciones (cliente)', 'ERS v2.0 / este manual', 'Contenido'], EQUIV_RF.map((r) => r.map(esc)), { anchos: ['26%', '26%', '48%'], compacta: true }));
  A.push(d.tabla('tab-equiv-otros', 'Equivalencia de otros requisitos de la ERS v2.0 con el catálogo IEEE 830.', ['ERS v2.0', 'Este manual'], EQUIV_OTROS.map((r) => r.map(esc)), { anchos: ['55%', '45%'] }));

  A.push(d.h2('req-pendientes', 'Cuestiones abiertas con el cliente'));
  A.push(`<p>Durante la especificación quedaron cuestiones sin cerrar. La ${d.ref('tab-q')} recoge, para cada una, la decisión adoptada por defecto en la implementación y su impacto si el cliente decide otra cosa. Todas ellas deben confirmarse en la sesión de validación.</p>`);
  A.push(d.tabla('tab-q', 'Cuestiones abiertas, decisión adoptada e impacto de un cambio.', ['Q', 'Cuestión', 'Decisión adoptada', 'Impacto si cambia'], [
    ['Q1 / Q8', '¿Una reserva UCO desplaza a una externa ya confirmada, o solo gana en solicitudes simultáneas? ¿Cómo se interpreta la regla de 7 días?', 'La reserva UCO desplaza a la externa solapada salvo que esta empiece en menos de 7 días (diagrama 6.1). Los 7 días son antelación mínima para reservar y para cancelar.', 'Variable <code>UCO_DESPLAZA=false</code> (sin cambiar código).'],
    ['Q2', '¿Qué equipos requieren supervisión obligatoria?', 'Supervisión marcada por equipo; solicitar técnico es voluntario (<code>supervisionObligatoria=false</code>).', 'Un indicador de configuración.'],
    ['Q3', '¿Qué abarca la «zona» bloqueada (laboratorio, sala o edificio)? ¿Qué ocurre con las reservas ya confirmadas?', 'La zona es una entidad genérica asociada a los equipos. Solo se bloquean reservas nuevas; las existentes se avisan.', 'Cambia solo la asociación Zona–Equipo.'],
    ['Q4', '¿Cómo se calcula el cargo (hora, sesión o equipo) y difiere por tipo de cliente?', 'Horas × tarifa/hora por tipo de cliente: UCO 20 €, institución externa 40 €, empresa 60 €.', '<code>config.tarifasHora</code> y <code>Cargo.calcularImporte</code>.'],
    ['Q7', '¿Quién aprueba las altas y con qué criterios? ¿A quién se avisa de una reparación?', 'Aprueba el administrador; el acceso institucional exige correo @uco.es. El aviso va a todos los investigadores activos.', '<code>determinarDestinatarios</code> y <code>validarDatos</code>.'],
    ['Q10', '¿El informe de uso y el de actividad mensual son el mismo?', 'Se mantienen separados (CU-18 y CU-20), como RF-13 y RF-14.', 'Fusión de dos casos de uso.'],
    ['Q11', '¿Qué funciones tiene el rol «usuario CICT»?', 'Solo consulta del catálogo.', 'Nuevas historias y permisos en <code>PERMISOS</code>.'],
    ['Q13', '¿Qué obligaciones concretas del RGPD deben cumplirse?', 'Medidas técnicas implementadas (RNF-03); pendientes las organizativas (registro de actividades, plazos de conservación, derechos ARCO).', 'Política de retención y procedimientos de baja.'],
    ['—', 'En las notas figura «rgbd» junto al tiempo de búsqueda; significado no claro.', 'Se interpreta como un requisito de rendimiento de búsqueda (RNF-01).', 'Ninguno si se confirma.'],
    ['—', '¿Hay otros edificios o campus además de Rabanales?', 'La ubicación es un texto libre por equipo («Rabanales o edificio»).', 'Ninguno.'],
  ], { anchos: ['8%', '30%', '36%', '26%'], compacta: true }));
  return A.join('\n');
};
