// ServicioCorreo (actor secundario del CU-17). Registra cada mensaje en la tabla `correos`
// y, si se inyecta un transporte (p. ej. nodemailer), lo envía de verdad.
// Sin transporte actúa como bandeja de salida simulada, útil en desarrollo y para la demo.
export class ServicioCorreo {
  constructor({ store, reloj, servidor = 'simulado (bandeja de salida)', transporte = null, remitente = 'no-responder@cict.uco.es' }) {
    this.store = store;
    this.reloj = reloj;
    this.servidor = servidor;
    this.transporte = transporte;
    this.remitente = remitente;
  }

  async enviar({ para, asunto, cuerpo }) {
    const registro = await this.store.crear('correos', {
      para,
      asunto,
      cuerpo,
      estado: 'ENVIADO',
      servidor: this.servidor,
      fecha: this.reloj(),
    });
    if (this.transporte) {
      try {
        await this.transporte.sendMail({ from: this.remitente, to: para, subject: asunto, text: cuerpo });
      } catch {
        await this.store.actualizar('correos', registro.id, { estado: 'ERROR' });
      }
    }
    return registro;
  }

  // CU-17: aviso automático de equipo reparado, un mensaje por destinatario.
  async enviarAvisoReparacion(equipo, destinatarios) {
    for (const d of destinatarios) {
      await this.enviar({
        para: d.email,
        asunto: `Equipo reparado: ${equipo.nombre}`,
        cuerpo:
          `Hola ${d.nombre},\n\nEl equipo «${equipo.nombre}» (${equipo.ubicacion}) ya ha sido reparado ` +
          'y vuelve a estar disponible. Puedes reservarlo de nuevo desde SG-CICT.\n\nCICT · Universidad de Córdoba',
      });
    }
    return destinatarios.length;
  }
}
