import { NextRequest, NextResponse } from 'next/server';
import { nuevoEventId } from '@/lib/meta/eventos';
import { resolverFbc } from '@/lib/meta/fbc';
import { resolverFbp } from '@/lib/meta/fbp';

const HOJA_URL = process.env.HOJA_LEADS_URL ?? '';
const HOJA_SECRETO = process.env.HOJA_LEADS_SECRETO ?? '';

const MUNICIPIOS = ['Bucaramanga', 'Floridablanca', 'Girón', 'Piedecuesta'];

/**
 * Pedido de kit desde /lp/cucarachas (decisión de Camilo, 21-dic-2026).
 *
 * Quien elige "Menos de $200.000" no deja nombre ni WhatsApp: pide el kit por
 * WhatsApp con un código. Al tocar ese botón se crea aquí su fila en la hoja de
 * leads, con los identificadores técnicos (fbp, fbc, ip, navegador, url). Así,
 * cuando compre, Paula busca el código, escribe el valor y marca "cerrado", y
 * la hoja manda el Purchase a Meta igual que con el servicio (/api/cierre).
 *
 * No manda Lead a Meta: ese ya salió al mostrarse la pantalla del kit.
 * No guarda datos personales: autoriza = 'no', así el Purchase solo usa las
 * señales técnicas, nunca nombre ni teléfono.
 */
export async function POST(request: NextRequest) {
  let cuerpo: Record<string, unknown>;
  try {
    cuerpo = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const codigo = typeof cuerpo.codigo === 'string' ? cuerpo.codigo.trim().toUpperCase() : '';
  if (!/^[A-Z0-9]{6}$/.test(codigo)) {
    return NextResponse.json({ ok: false, motivo: 'codigo' }, { status: 400 });
  }
  if (!HOJA_URL || !HOJA_SECRETO) {
    return NextResponse.json({ ok: false, motivo: 'sin-configurar' }, { status: 503 });
  }

  const municipio =
    typeof cuerpo.municipio === 'string' && MUNICIPIOS.includes(cuerpo.municipio) ? cuerpo.municipio : '';
  const sourceUrl = typeof cuerpo.sourceUrl === 'string' ? cuerpo.sourceUrl.slice(0, 500) : '';
  const url = sourceUrl.startsWith('https://agroincol.com/') ? sourceUrl : 'https://agroincol.com/lp/cucarachas';
  const eventId =
    typeof cuerpo.eventId === 'string' && cuerpo.eventId.length >= 8 ? cuerpo.eventId.slice(0, 64) : nuevoEventId();
  const externalId = typeof cuerpo.externalId === 'string' ? cuerpo.externalId.slice(0, 64) : '';

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || '';
  const navegador = request.headers.get('user-agent') ?? '';
  const { fbp } = resolverFbp(request.cookies.get('_fbp')?.value);
  const fbc = resolverFbc(request.cookies.get('_fbc')?.value, url);

  const fecha = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Bogota',
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(new Date());

  try {
    const respuesta = await fetch(HOJA_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        secreto: HOJA_SECRETO,
        fila: {
          cerrado: false,
          valor: '',
          metaCierre: '',
          fecha,
          plaga: 'cucarachas-kit',
          nombre: `Kit · código ${codigo}`,
          telefono: '',
          municipio,
          franja: 'Lo antes posible',
          servicio: 'Kit cucarachas (pidió por WhatsApp)',
          origen: 'lp-cucarachas-kit',
          autoriza: 'no',
          politicaVersion: '',
          ip,
          eventId,
          fbp,
          fbc: fbc ?? '',
          externalId,
          navegador,
          url,
        },
      }),
      // Ver /api/contact: Apps Script responde 302 tras escribir la fila.
      redirect: 'manual',
      signal: AbortSignal.timeout(10000),
    });
    if (respuesta.status !== 200 && respuesta.status !== 302) {
      console.error('[kit] la hoja respondió', respuesta.status);
      return NextResponse.json({ ok: false }, { status: 502 });
    }
  } catch (error) {
    console.error('[kit] no se pudo guardar:', error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.json({ ok: false }, { status: 405 });
}
