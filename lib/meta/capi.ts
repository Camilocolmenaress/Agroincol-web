/**
 * Único punto de salida hacia la API de Conversiones de Meta.
 *
 * Dos rutas mandan eventos (/api/meta y /api/contact). Tener el fetch a
 * graph.facebook.com en un solo sitio evita que un cambio de versión de la API
 * o del manejo de errores haya que hacerlo dos veces y terminen distintos.
 *
 * Las credenciales se leen en cada llamada y no al cargar el módulo: así las
 * pruebas pueden variarlas, y en Vercel da igual porque no cambian en vida de
 * la función.
 */

import { pixelIdDe, urlEsDeProduccion, type Cuenta } from './cuentas';

/** Versión de la Graph API. Meta mantiene cada una unos dos años. */
const VERSION_API = 'v21.0';

/** Lo que Meta responde a un envío aceptado; prueba de que lo recibió. */
export interface RespuestaMeta {
  events_received?: number;
  fbtrace_id?: string;
}

export type ResultadoEnvio =
  | { ok: true; respuesta: RespuestaMeta }
  | { ok: false; motivo: 'sin-configurar' | 'fuera-de-produccion' | 'meta' | 'red'; detalle?: string };

/**
 * Credenciales de la cuenta pedida (ver lib/meta/cuentas.ts). Cada cuenta tiene
 * su pixel y su token; ninguna hereda de la otra.
 */
function credenciales(cuenta: Cuenta) {
  if (cuenta === 'restaurantes') {
    return {
      pixelId: pixelIdDe(cuenta),
      token: process.env.META_CAPI_TOKEN_RESTAURANTES ?? '',
      // Código de prueba propio: el global pondría en prueba también la
      // campaña de servicios, que está en el aire.
      codigoPrueba: process.env.META_TEST_EVENT_CODE_RESTAURANTES ?? '',
    };
  }
  if (cuenta === 'cucarachas') {
    return {
      pixelId: pixelIdDe(cuenta),
      token: process.env.META_CAPI_TOKEN_CUCARACHAS ?? '',
      codigoPrueba: process.env.META_TEST_EVENT_CODE_CUCARACHAS ?? '',
    };
  }
  return {
    pixelId: pixelIdDe(cuenta),
    /** Solo en el servidor. NUNCA con prefijo NEXT_PUBLIC_. */
    token: (cuenta === 'ecogel' ? process.env.META_CAPI_TOKEN_ECOGEL : process.env.META_CAPI_TOKEN) ?? '',
    codigoPrueba: process.env.META_TEST_EVENT_CODE ?? '',
  };
}

/** Sin credenciales el sitio funciona igual, solo sin medición. */
export function capiConfigurada(cuenta: Cuenta = 'servicios'): boolean {
  const { pixelId, token } = credenciales(cuenta);
  return pixelId.length > 0 && token.length > 0;
}

/**
 * Manda un evento ya armado. No lanza: devuelve el motivo para que cada ruta
 * decida qué responder. El detalle es para los logs del servidor, nunca para el
 * navegador.
 */
export async function enviarEventoAMeta(
  evento: Record<string, unknown>,
  cuenta: Cuenta = 'servicios',
  fetchFn: typeof fetch = fetch
): Promise<ResultadoEnvio> {
  const { pixelId, token, codigoPrueba } = credenciales(cuenta);
  if (!pixelId || !token) return { ok: false, motivo: 'sin-configurar' };
  // Un evento que nació fuera de agroincol.com es una prueba (ver cuentas.ts).
  // Sin URL se deja pasar: el cierre de servicios puede no tenerla.
  const origen = evento.event_source_url;
  if (typeof origen === 'string' && origen && !urlEsDeProduccion(origen)) return { ok: false, motivo: 'fuera-de-produccion' };

  const cuerpo: Record<string, unknown> = { data: [evento] };
  if (codigoPrueba) cuerpo.test_event_code = codigoPrueba;

  try {
    const respuesta = await fetchFn(
      `https://graph.facebook.com/${VERSION_API}/${pixelId}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(cuerpo),
        // Si Meta se demora, no dejamos la función colgada.
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!respuesta.ok) {
      return { ok: false, motivo: 'meta', detalle: `${respuesta.status} ${await respuesta.text()}` };
    }
    let cuerpoRespuesta: RespuestaMeta = {};
    try {
      const j = await respuesta.json();
      cuerpoRespuesta = { events_received: j.events_received, fbtrace_id: j.fbtrace_id };
    } catch {
      /* 200 sin JSON: igual quedó recibido */
    }
    return { ok: true, respuesta: cuerpoRespuesta };
  } catch (error) {
    return { ok: false, motivo: 'red', detalle: error instanceof Error ? error.message : String(error) };
  }
}
