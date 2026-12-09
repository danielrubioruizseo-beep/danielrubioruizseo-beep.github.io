// Cálculo de la próxima fecha de cada festividad. Todo en UTC para que el resultado
// no dependa de la zona horaria de la máquina que genera el sitio.

const DIA = 86400000;

export const utc = (anio, mes, dia) => new Date(Date.UTC(anio, mes - 1, dia));

export function hoyUTC(ahora = new Date()) {
  return utc(ahora.getUTCFullYear(), ahora.getUTCMonth() + 1, ahora.getUTCDate());
}

/** Fecha de la festividad en un año concreto. */
export function fechaEnAnio(regla, anio) {
  switch (regla.tipo) {
    case 'fija':
      return utc(anio, regla.mes, regla.dia);
    case 'primer-domingo': {
      // Día de la Madre en España: primer domingo de mayo.
      const d = utc(anio, regla.mes, 1);
      return utc(anio, regla.mes, 1 + ((7 - d.getUTCDay()) % 7));
    }
    case 'black-friday': {
      // Viernes siguiente al cuarto jueves de noviembre.
      const d = utc(anio, 11, 1);
      const primerJueves = 1 + ((4 - d.getUTCDay() + 7) % 7);
      return utc(anio, 11, primerJueves + 21 + 1);
    }
    default:
      throw new Error(`Regla de fecha desconocida: ${regla.tipo}`);
  }
}

/** Próxima celebración (hoy incluido). */
export function proxima(regla, hoy) {
  const esteAnio = fechaEnAnio(regla, hoy.getUTCFullYear());
  return esteAnio >= hoy ? esteAnio : fechaEnAnio(regla, hoy.getUTCFullYear() + 1);
}

export const restarDias = (fecha, dias) => new Date(fecha.getTime() - dias * DIA);
export const iso = (fecha) => fecha.toISOString().slice(0, 10);

const largo = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const corto = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const conDia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

export const fechaLarga = (f) => largo.format(f);
export const fechaCorta = (f) => corto.format(f);
export const fechaConDia = (f) => conDia.format(f);
