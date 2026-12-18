import { NextRequest, NextResponse } from 'next/server';
import { nuevoEventId } from '@/lib/meta/eventos';
import { userDataParaMeta } from '@/lib/meta/hash';
import { resolverFbc } from '@/lib/meta/fbc';
import { FBP_DURACION_S, resolverFbp } from '@/lib/meta/fbp';
import { capiConfigurada, enviarEventoAMeta } from '@/lib/meta/capi';
import { cuentaPorUrl } from '@/lib/meta/cuentas';

const HOJA_URL = process.env.HOJA_LEADS_URL ?? '';
const HOJA_SECRETO = process.env.HOJA_LEADS_SECRETO ?? '';

/**
 * Guarda el lead como una fila en la hoja de Google Sheets.
 *
 * La hoja ES la base de datos: da trazabilidad, permite contar los leads para
 * las compuertas del tramo 1, y es desde donde se marca un cliente como cerrado
 * para que salga el Purchase hacia Meta (ver /api/cierre).
 *
 * Escribe también los identificadores técnicos (eventId, fbp, fbc, externalId,
 * navegador, url). Sin ellos el Purchase posterior no se enlaza al clic del
 * anuncio y vale la mitad.
 *
 * No lanza hacia afuera: si la hoja falla, el lead ya se recibió y el visitante
 * debe ver éxito igual. El error queda en los logs del servidor.
 */
async function guardarEnHoja(fila: Record<string, unknown>): Promise<void> {
  if (!HOJA_URL || !HOJA_SECRETO) return;

  const respuesta = await fetch(HOJA_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secreto: HOJA_SECRETO, fila }),
    // Apps Script escribe la fila y RESPONDE 302 hacia googleusercontent.com.
    // Seguir esa redirección solo trae una página HTML inútil, y en un arranque
    // en frío tarda lo suficiente como para agotar el tiempo límite DESPUÉS de
    // que la fila ya quedó escrita: reportaría un fallo inexistente y haría
    // creer que se están perdiendo leads.
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  });

  // 302 es la respuesta normal tras un doPost exitoso.
  if (respuesta.status !== 200 && respuesta.status !== 302) {
    throw new Error(`la hoja respondió ${respuesta.status}`);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { nombre, telefono, tipoServicio, email, direccion, mensaje, formId, page, website, municipio, franjaHoraria, aceptaTerminos, eventId, externalId, sourceUrl, categoria } = body;

    // Honeypot check — si tiene valor, es bot, retornar éxito falso
    if (website) {
      return NextResponse.json({ success: true, message: 'Datos recibidos correctamente' });
    }

    // Validate required fields
    if (!nombre || nombre.length < 2) {
      return NextResponse.json(
        { success: false, error: 'El nombre es requerido (mínimo 2 caracteres)' },
        { status: 400 }
      );
    }

    if (!telefono || telefono.replace(/\D/g, '').length < 7) {
      return NextResponse.json(
        { success: false, error: 'El teléfono es requerido (mínimo 7 dígitos)' },
        { status: 400 }
      );
    }

    if (!tipoServicio) {
      return NextResponse.json(
        { success: false, error: 'Debe seleccionar un tipo de servicio' },
        { status: 400 }
      );
    }

    const payload = {
      nombre,
      telefono,
      email: email || null,
      tipoServicio,
      direccion: direccion || null,
      mensaje: mensaje || null,
      // Campos de las landings de pauta: municipio filtra cobertura y recargo por
      // movilidad; la franja convierte el lead en una cita concreta.
      municipio: municipio || null,
      franjaHoraria: franjaHoraria || null,
      formId: formId || 'unknown',
      source: 'agroincol-web',
      timestamp: new Date().toISOString(),
      page: page || '/',
      aceptaTerminos: aceptaTerminos !== false,
      ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      politicaVersion: '2026-03-07',
    };

    const webhookUrl = process.env.WEBHOOK_URL;

    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } catch (webhookError) {
        console.error('Error enviando al webhook:', webhookError);
        // Don't return error to user — the form data was received
      }
    }
    // Sin WEBHOOK_URL no se registra nada: el lead son datos personales y no va a los logs.

    // ---------------------------------------------------------------------
    // Lead hacia la API de Conversiones de Meta.
    //
    // Va aquí y no en /api/meta porque este es el único punto donde existen el
    // nombre, el teléfono y el municipio. Se envían SIEMPRE hasheados y SOLO si
    // la persona autorizó el tratamiento de datos: sin autorización el evento
    // sale igual, pero únicamente con las señales técnicas del servidor.
    //
    // El event_id es el que ya usó el Pixel del navegador, así Meta deduplica y
    // el Lead cuenta una sola vez. Si el Pixel estaba bloqueado llega vacío y se
    // genera aquí: el evento sale por el servidor de todas formas.
    //
    // La medición nunca puede tumbar el lead: si Meta falla, se registra en los
    // logs y al visitante se le responde éxito igual.
    // ---------------------------------------------------------------------
    const respuesta = NextResponse.json({ success: true, message: 'Datos recibidos correctamente' });

    // Solo los formularios de las landings de pauta (formId "lp-*") mandan Lead
    // a Meta. Este endpoint lo usa también el formulario del sitio orgánico, y
    // esos leads los trae Google o la búsqueda: atribuírselos a Meta inflaría su
    // rendimiento y contaminaría la señal con la que optimiza.
    const esLandingDePauta = typeof formId === 'string' && formId.startsWith('lp-');

    // Identificadores técnicos. Se resuelven una sola vez porque los usan los
    // dos caminos: el evento a Meta y la fila de la hoja, que los guarda para
    // poder enlazar el Purchase cuando el lead se cierre.
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      '';
    const navegador = request.headers.get('user-agent') ?? '';
    const url =
      typeof sourceUrl === 'string' && sourceUrl ? sourceUrl : `https://agroincol.com${page || '/'}`;
    const { fbp, generado } = resolverFbp(request.cookies.get('_fbp')?.value);
    const fbc = resolverFbc(request.cookies.get('_fbc')?.value, url);
    const idDelEvento = typeof eventId === 'string' && eventId.length >= 8 ? eventId : nuevoEventId();

    // Fecha en hora de Bogotá, no en UTC: quien lea la hoja piensa en hora local.
    const fechaLocal = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Bogota',
      dateStyle: 'short',
      timeStyle: 'medium',
    }).format(new Date());

    await guardarEnHoja({
      // Las tres primeras las maneja quien vende; el resto las escribe el servidor.
      cerrado: false,
      valor: '',
      metaCierre: '',
      fecha: fechaLocal,
      plaga: categoria || '',
      nombre,
      telefono,
      municipio: municipio || '',
      franja: franjaHoraria || '',
      servicio: tipoServicio,
      origen: formId || 'sitio',
      autoriza: aceptaTerminos !== false ? 'sí' : 'no',
      politicaVersion: '2026-03-07',
      ip,
      eventId: idDelEvento,
      fbp,
      fbc: fbc ?? '',
      externalId: typeof externalId === 'string' ? externalId : '',
      navegador,
      url,
    }).catch((error) => {
      // El lead ya se recibió: un fallo de la hoja no puede tumbar la respuesta.
      console.error('[hoja] no se pudo guardar el lead:', error instanceof Error ? error.message : error);
    });

    // La cuenta (pixel y token) sale de la página que mandó el formulario.
    const cuenta = cuentaPorUrl(url);
    if (esLandingDePauta && capiConfigurada(cuenta)) {
      try {

        const userData = await userDataParaMeta(
          {
            nombreCompleto: nombre,
            telefono,
            correo: email || undefined,
            municipio: municipio || undefined,
            externalId: typeof externalId === 'string' ? externalId : undefined,
          },
          aceptaTerminos !== false
        );

        const envio = await enviarEventoAMeta({
          event_name: 'Lead',
          event_time: Math.floor(Date.now() / 1000),
          event_id: idDelEvento,
          action_source: 'website',
          event_source_url: url,
          ...(categoria === 'chinches' || categoria === 'comejen' || categoria === 'cucarachas'
            ? { custom_data: { content_category: categoria } }
            : {}),
          user_data: {
            ...userData,
            client_ip_address: ip || undefined,
            client_user_agent: navegador || undefined,
            fbp,
            fbc,
          },
        }, cuenta);

        if (!envio.ok) {
          console.error('[meta] Lead no enviado:', envio.motivo, envio.detalle ?? '');
        }
        if (generado) {
          respuesta.cookies.set('_fbp', fbp, {
            maxAge: FBP_DURACION_S,
            path: '/',
            sameSite: 'lax',
            secure: true,
          });
        }
      } catch (error) {
        console.error('[meta] error inesperado enviando el Lead:', error);
      }
    }

    return respuesta;
  } catch {
    return NextResponse.json(
      { success: false, error: 'Error procesando la solicitud' },
      { status: 500 }
    );
  }
}
