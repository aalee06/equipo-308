// Configuración central. Los valores marcados [Q] son decisiones pendientes de validar
// con el cliente (preguntas Q1..Q13 de la ERS) y se pueden cambiar sin tocar el dominio.

const produccion = process.env.NODE_ENV === 'production';

if (produccion && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET es obligatorio en producción');
}

export const config = {
  puerto: Number(process.env.PORT ?? 3000),
  jwtSecreto: process.env.JWT_SECRET ?? 'solo-desarrollo-cambiar-en-produccion',
  jwtExpira: '8h',
  produccion,

  // Persistencia: 'memoria' (desarrollo, con datos demo) o 'supabase' (pendiente de conectar).
  almacen: process.env.STORE ?? 'memoria',
  datosDemo: process.env.DEMO !== 'false' && !produccion,

  // Reglas de negocio
  antelacionDias: 7, // HU-07 / HU-09: reservar y cancelar con >= 7 días
  ucoPuedeDesplazarConfirmadas: process.env.UCO_DESPLAZA !== 'false', // [Q1/Q8] diagrama 6.1
  supervisionObligatoria: false, // [Q2] CU-08: adjuntar técnico es voluntario
  dominioInstitucional: 'uco.es', // [Q7] criterio de validación del acceso institucional

  // [Q4] Tarifa por hora de uso según tipo de cliente (supuesto de trabajo)
  tarifasHora: { DEPARTAMENTO_UCO: 20, INSTITUCION_EXTERNA: 40, EMPRESA: 60 },
};
