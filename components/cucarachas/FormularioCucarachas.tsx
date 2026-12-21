'use client';

/**
 * Landing de pauta: cucarachas hogar (/lp/cucarachas). Diseño aprobado el 17-dic-2026.
 *
 * Una pregunta por pantalla: municipio → para cuándo → presupuesto → nombre y WhatsApp.
 *
 * Medición (ver lib/meta/eventos.ts y lib/meta/cuentas.ts, cuenta 'cucarachas'):
 * - Califica: al aparecer la pantalla final sale `Lead` por el Pixel y por CAPI
 *   (/api/contact, con nombre y teléfono hasheados), con el MISMO event_id. La
 *   fila queda en la hoja de leads; al marcar ☑ cerrado y escribir el valor
 *   pagado, la hoja manda el `Purchase` (/api/cierre).
 * - Presupuesto bajo: pantalla del kit. Sale `Lead` con content_category
 *   'cucarachas-kit' (decisión de Camilo: el kit también deja utilidad).
 * - Otro municipio o no lo necesita ya: pantalla de no califica. No sale nada.
 *
 * Sin enlaces de salida: lo único que abre WhatsApp son las pantallas finales.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { rastrear, soloPixel } from '@/lib/meta/pixel';
import { nuevoEventId } from '@/lib/meta/eventos';
import { idDeVisitante } from '@/lib/meta/visitante';
import { urlParaMedir } from '@/lib/meta/modo-prueba';
import { capturarEvento } from '@/lib/analitica/posthog';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);
const useIsoLayout = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const WHATSAPP = '573107891948';
const VERDE = '#164A38';
const NARANJA = '#F5682E';

type Paso = 'municipio' | 'cuando' | 'presupuesto' | 'datos' | 'listo' | 'fuera' | 'tarde' | 'kit';

const MUNICIPIOS = ['Bucaramanga', 'Floridablanca', 'Girón', 'Piedecuesta'];
const NUMERO_PASO: Partial<Record<Paso, number>> = { municipio: 1, cuando: 2, presupuesto: 3, datos: 4 };
const ATRAS: Partial<Record<Paso, Paso>> = {
  cuando: 'municipio',
  presupuesto: 'cuando',
  datos: 'presupuesto',
  kit: 'presupuesto',
};

/**
 * PostHog (no Meta): cada respuesta y cada pantalla final, para ver en qué
 * pregunta se va la gente y qué elige. Sin datos personales.
 */
function responder(pregunta: 'municipio' | 'cuando' | 'presupuesto', respuesta: string) {
  capturarEvento('cucarachas_respuesta', { pregunta, respuesta });
}

function sinMovimiento(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Presión con sensación física: baja al tocar y rebota al soltar. */
function presion() {
  const bajar = (e: React.PointerEvent<HTMLElement>) => {
    if (sinMovimiento()) return;
    gsap.to(e.currentTarget, { scale: 0.965, duration: 0.12, ease: 'power2.out' });
  };
  const soltar = (e: React.PointerEvent<HTMLElement>) => {
    if (sinMovimiento()) return;
    gsap.to(e.currentTarget, { scale: 1, duration: 0.55, ease: 'elastic.out(1, 0.45)' });
  };
  return { onPointerDown: bajar, onPointerUp: soltar, onPointerLeave: soltar };
}

function Flecha({ izquierda = false }: { izquierda?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={izquierda ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
    </svg>
  );
}

function Opcion({ texto, onElegir }: { texto: string; onElegir: (el: HTMLButtonElement) => void }) {
  return (
    <button
      type="button"
      data-entra
      {...presion()}
      onClick={(e) => onElegir(e.currentTarget)}
      className="flex min-h-[54px] w-full items-center justify-between rounded-[14px] border-2 border-[#C9D9CD] bg-white px-4 text-left text-[16px] font-semibold text-[#143C2C] transition-colors hover:border-[#164A38] hover:bg-[#E1EBE3] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#F5682E] md:min-h-[56px] md:text-[17px]"
    >
      {texto}
      <span className="text-[#164A38]"><Flecha /></span>
    </button>
  );
}

const titulo = { fontFamily: 'var(--font-cuca-titulo), sans-serif' } as const;

export default function FormularioCucarachas() {
  const [paso, setPaso] = useState<Paso>('municipio');
  const [municipio, setMunicipio] = useState('');
  const [presupuesto, setPresupuesto] = useState('');
  const [nombre, setNombre] = useState('');
  const [wa, setWa] = useState('');
  const [acepta, setAcepta] = useState(false);
  const [intento, setIntento] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [codigoKit, setCodigoKit] = useState('');
  const [website, setWebsite] = useState(''); // trampa para bots

  const raiz = useRef<HTMLDivElement>(null);
  const tarjeta = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLDivElement>(null);
  const cambiando = useRef(false);

  // Entrada de la página.
  useIsoLayout(() => {
    if (sinMovimiento()) return;
    const ctx = gsap.context(() => {
      gsap.from('[data-hero]', { y: 26, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 });
      gsap.from(tarjeta.current, { y: 44, opacity: 0, scale: 0.97, duration: 1, ease: 'power3.out', delay: 0.18 });
      gsap.utils.toArray<HTMLElement>('[data-seccion]').forEach((seccion) => {
        gsap.from(seccion.querySelectorAll('[data-revela]'), {
          y: 34,
          opacity: 0,
          duration: 0.85,
          ease: 'power3.out',
          stagger: 0.09,
          scrollTrigger: { trigger: seccion, start: 'top 82%' },
        });
      });
    }, raiz);
    return () => ctx.revert();
  }, []);

  // Entrada de cada pantalla del formulario.
  useIsoLayout(() => {
    const n = NUMERO_PASO[paso];
    if (barra.current && n) gsap.to(barra.current, { width: `${n * 25}%`, duration: sinMovimiento() ? 0 : 0.6, ease: 'power3.out' });
    if (sinMovimiento() || !contenido.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        contenido.current!.querySelectorAll('[data-entra]'),
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.055 }
      );
      gsap.from('[data-cuca]', { x: 70, rotate: 10, opacity: 0, duration: 0.9, ease: 'back.out(1.6)', delay: 0.1 });
    }, contenido);
    return () => ctx.revert();
  }, [paso]);

  /** Sale la pantalla actual y entra la siguiente. */
  const ir = useCallback((destino: Paso, elegido?: HTMLElement) => {
    if (cambiando.current) return;
    if (sinMovimiento() || !contenido.current) {
      setPaso(destino);
      return;
    }
    cambiando.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        cambiando.current = false;
        setPaso(destino);
      },
    });
    if (elegido) tl.to(elegido, { backgroundColor: '#E1EBE3', borderColor: VERDE, duration: 0.14 });
    tl.to(contenido.current.querySelectorAll('[data-entra]'), { y: -10, opacity: 0, duration: 0.22, ease: 'power2.in', stagger: 0.025 });
  }, []);

  // El kit también cuenta como lead (sin datos personales: va por /api/meta).
  useEffect(() => {
    if (paso === 'kit') {
      rastrear('Lead', { categoria: 'cucarachas-kit' });
      setCodigoKit((actual) => actual || nuevoEventId().replace(/-/g, '').slice(0, 6).toUpperCase());
    }
    if (paso === 'listo' || paso === 'kit' || paso === 'fuera' || paso === 'tarde') {
      capturarEvento('cucarachas_pantalla_final', { pantalla: paso });
    }
  }, [paso]);

  const digitos = wa.replace(/\D/g, '');
  const valido = nombre.trim().length > 1 && /^3\d{9}$/.test(digitos) && acepta;

  function enviar() {
    if (!valido) {
      setIntento(true);
      capturarEvento('cucarachas_datos_incompletos', {
        nombre: nombre.trim().length > 1,
        whatsapp: /^3\d{9}$/.test(digitos),
        autoriza: acepta,
      });
      if (!sinMovimiento() && contenido.current) gsap.fromTo(contenido.current, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' });
      return;
    }
    const eventId = nuevoEventId();
    setCodigo(eventId.replace(/-/g, '').slice(0, 6).toUpperCase());
    // Pixel ahora (la pantalla de califica aparece ya) y CAPI desde /api/contact con el mismo id.
    soloPixel('Lead', { categoria: 'cucarachas', eventId });
    void fetch('/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        nombre: nombre.trim(),
        telefono: digitos,
        tipoServicio: `Control de cucarachas · presupuesto ${presupuesto}`,
        municipio,
        franjaHoraria: 'Lo antes posible',
        aceptaTerminos: acepta,
        formId: 'lp-cucarachas',
        page: '/lp/cucarachas',
        categoria: 'cucarachas',
        website,
        eventId,
        externalId: idDeVisitante(),
        sourceUrl: urlParaMedir(),
      }),
      keepalive: true,
    }).catch(() => {
      // La persona igual ve su pantalla y puede escribir por WhatsApp.
    });
    ir('listo');
  }

  const n = NUMERO_PASO[paso];
  const primerNombre = nombre.trim().split(' ')[0] || 'gracias';
  const textoListo = `Hola AGROINCOL, soy ${nombre.trim()}. Quiero mi diagnóstico sin costo para cucarachas en ${municipio}. Código ${codigo}`;
  const textoKit = `Hola AGROINCOL, quiero pedir un kit para cucarachas. Código ${codigoKit}`;

  /** Crea la fila del kit en la hoja para poder marcar la compra después (ver /api/kit). */
  function pedirKit() {
    capturarEvento('cucarachas_whatsapp', { pantalla: 'kit' });
    if (!codigoKit) return;
    void fetch('/api/kit', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        codigo: codigoKit,
        municipio,
        eventId: nuevoEventId(),
        externalId: idDeVisitante(),
        sourceUrl: urlParaMedir(),
      }),
      keepalive: true,
    }).catch(() => {
      // La persona igual abre WhatsApp con su código; Paula puede seguir el pedido.
    });
  }

  return (
    <div ref={raiz} className="bg-white text-[#143C2C]" style={{ fontFamily: 'var(--font-cuca-texto), system-ui, sans-serif' }}>
      {/* HERO: en celular es toda la pantalla, sin scroll. */}
      <section className="relative min-h-[100dvh] overflow-hidden bg-[#164A38] md:min-h-0">
        <div aria-hidden="true" className="absolute inset-0 bg-[url('/tienda/marca/patron-gel-oscuro.webp')] bg-[length:180px_180px] opacity-[0.13] md:bg-[length:220px_220px]" />
        <div className="relative mx-auto flex min-h-[100dvh] max-w-[1160px] flex-col justify-center md:min-h-0 gap-3.5 px-[18px] py-5 md:block md:px-6 md:pb-[72px] md:pt-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-hero src="/rediseno/agroincol-logo-horizontal-blanca.svg" alt="AGROINCOL" className="h-[30px] w-auto md:h-11" />

          <div className="flex flex-col gap-3.5 md:mt-12 md:flex-row md:flex-wrap md:items-start md:gap-12">
            <div className="min-w-0 text-white md:flex-[1_1_440px]">
              <div data-hero className="hidden rounded-full px-4 py-2 text-[14px] font-bold uppercase tracking-[0.08em] text-white md:inline-flex" style={{ ...titulo, background: NARANJA }}>
                Cucarachas · Hogar
              </div>
              <h1 data-hero className="mt-0 text-[31px] font-extrabold leading-[1.05] tracking-[-0.02em] md:mt-5 md:text-[64px] md:leading-[1.02]" style={titulo}>
                Su cocina,<br />
                <span style={{ color: NARANJA }}>sin cucarachas.</span>
              </h1>
              <p data-hero className="mt-2 text-[14px] leading-[1.4] text-[#E1EBE3] md:hidden">
                <strong className="text-white">Diagnóstico sin costo por fotos.</strong> El gel llega hasta el nido.
              </p>
              <p data-hero className="mt-5 hidden max-w-[520px] text-[22px] leading-[1.4] md:block">No rociamos al aire: el gel llega hasta el nido. Sin olor.</p>
              <div data-hero className="mt-7 hidden max-w-[520px] rounded-[20px] border border-white/20 bg-white/[0.08] px-6 py-[22px] md:block">
                <p className="text-[22px] font-bold leading-tight" style={titulo}>Diagnóstico sin costo por fotos</p>
                <p className="mt-2 text-[16px] leading-[1.5] text-[#E1EBE3]">Nos envía fotos por WhatsApp y le cotizamos en 3 opciones. Usted elige.</p>
              </div>
              <div data-hero className="mt-7 hidden flex-wrap gap-x-[22px] gap-y-2.5 text-[15px] font-semibold text-[#E1EBE3] md:flex">
                <span>★ 4,9 en Google · 42 reseñas</span>
                <span>Desde 1985 en Bucaramanga</span>
                <span>Acta de hallazgos en cada visita</span>
              </div>
            </div>

            {/* TARJETA DEL FORMULARIO */}
            <div
              id="formulario"
              ref={tarjeta}
              className="w-full min-w-0 rounded-[22px] bg-white p-[18px] shadow-[0_18px_44px_rgba(0,0,0,0.3)] md:max-w-[460px] md:flex-[1_1_360px] md:rounded-3xl md:p-7"
            >
              <div ref={contenido}>
                {n && (
                  <div data-entra>
                    <div className="flex min-h-[32px] items-center justify-between text-[13px] font-semibold text-[#164A38] md:text-[14px]">
                      <span>Paso {n} de 4</span>
                      {n > 1 && (
                        <button type="button" {...presion()} onClick={() => ir(ATRAS[paso] ?? 'municipio')} className="flex min-h-[44px] items-center gap-1 pl-3 text-[#164A38]">
                          <Flecha izquierda /> Atrás
                        </button>
                      )}
                    </div>
                    <div className="h-[5px] overflow-hidden rounded-full bg-[#E1EBE3] md:h-1.5">
                      <div ref={barra} className="h-full rounded-full" style={{ background: NARANJA, width: '25%' }} />
                    </div>
                  </div>
                )}

                {paso === 'municipio' && (
                  <>
                    <h2 data-entra className="mb-3 mt-4 text-[21px] font-bold leading-tight md:mb-4 md:mt-[22px] md:text-[24px]" style={titulo}>¿En qué municipio está la vivienda?</h2>
                    <div className="flex flex-col gap-2 md:gap-2.5">
                      {MUNICIPIOS.map((m) => (
                        <Opcion key={m} texto={m} onElegir={(el) => { responder('municipio', m); setMunicipio(m); ir('cuando', el); }} />
                      ))}
                      <Opcion texto="Otro municipio" onElegir={(el) => { responder('municipio', 'Otro municipio'); ir('fuera', el); }} />
                    </div>
                  </>
                )}

                {paso === 'cuando' && (
                  <>
                    <h2 data-entra className="mb-3 mt-4 text-[21px] font-bold leading-tight md:mb-4 md:mt-[22px] md:text-[24px]" style={titulo}>¿Para cuándo necesita el servicio?</h2>
                    <div className="flex flex-col gap-2 md:gap-2.5">
                      <Opcion texto="Lo antes posible" onElegir={(el) => { responder('cuando', 'Lo antes posible'); ir('presupuesto', el); }} />
                      <Opcion texto="El próximo mes" onElegir={(el) => { responder('cuando', 'El próximo mes'); ir('tarde', el); }} />
                      <Opcion texto="En 3 a 6 meses" onElegir={(el) => { responder('cuando', 'En 3 a 6 meses'); ir('tarde', el); }} />
                    </div>
                  </>
                )}

                {paso === 'presupuesto' && (
                  <>
                    <h2 data-entra className="mb-1 mt-4 text-[21px] font-bold leading-tight md:mt-[22px] md:text-[24px]" style={titulo}>¿Cuánto tiene pensado invertir?</h2>
                    <p data-entra className="mb-3 text-[14px] leading-[1.45] text-[#3E5A4D] md:mb-4 md:text-[15px]">Así le mostramos la opción que le sirve.</p>
                    <div className="flex flex-col gap-2 md:gap-2.5">
                      <Opcion texto="Menos de $200.000" onElegir={(el) => { responder('presupuesto', 'Menos de $200.000'); ir('kit', el); }} />
                      <Opcion texto="$200.000 a $450.000" onElegir={(el) => { responder('presupuesto', '$200.000 a $450.000'); setPresupuesto('$200.000 a $450.000'); ir('datos', el); }} />
                      <Opcion texto="Más de $450.000" onElegir={(el) => { responder('presupuesto', 'Más de $450.000'); setPresupuesto('Más de $450.000'); ir('datos', el); }} />
                    </div>
                  </>
                )}

                {paso === 'datos' && (
                  <>
                    <h2 data-entra className="mb-1 mt-4 text-[21px] font-bold leading-tight md:mt-[22px] md:text-[24px]" style={titulo}>¿A qué WhatsApp le escribimos?</h2>
                    <p data-entra className="mb-3 text-[14px] leading-[1.45] text-[#3E5A4D] md:mb-4 md:text-[15px]">Por ahí le pedimos las fotos del diagnóstico.</p>
                    <div className="flex flex-col gap-2.5 md:gap-3.5">
                      <label data-entra className="flex flex-col gap-1 text-[13px] font-semibold md:text-[14px]">
                        Nombre
                        <input type="text" autoComplete="given-name" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Su nombre" className="min-h-[48px] w-full rounded-xl border-2 border-[#C9D9CD] px-3.5 text-[16px] font-medium outline-none focus:border-[#164A38] md:min-h-[52px] md:text-[17px]" />
                      </label>
                      <label data-entra className="flex flex-col gap-1 text-[13px] font-semibold md:text-[14px]">
                        WhatsApp
                        <input type="tel" inputMode="numeric" autoComplete="tel" value={wa} onChange={(e) => setWa(e.target.value)} placeholder="300 000 0000" className="min-h-[48px] w-full rounded-xl border-2 border-[#C9D9CD] px-3.5 text-[16px] font-medium outline-none focus:border-[#164A38] md:min-h-[52px] md:text-[17px]" />
                      </label>
                      {/* Trampa para bots: invisible para personas. */}
                      <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={(e) => setWebsite(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                      <label data-entra className="flex cursor-pointer items-start gap-2.5 text-[12px] leading-[1.4] text-[#3E5A4D] md:text-[13px]">
                        <input type="checkbox" checked={acepta} onChange={(e) => setAcepta(e.target.checked)} className="mt-px h-5 w-5 flex-none accent-[#164A38]" />
                        <span>Autorizo a AGROINCOL a tratar mis datos para contactarme con el diagnóstico y la cotización (Ley 1581 de 2012).</span>
                      </label>
                      {intento && !valido && (
                        <p role="alert" className="text-[13px] font-semibold text-[#B3261E]">Escriba su nombre, un WhatsApp de 10 dígitos y marque la autorización.</p>
                      )}
                      <button data-entra type="button" {...presion()} onClick={enviar} className="min-h-[56px] w-full rounded-[14px] text-[17px] font-bold text-white shadow-[0_10px_28px_-8px_rgba(245,104,46,0.55)] md:min-h-[60px] md:text-[18px]" style={{ ...titulo, background: NARANJA }}>
                        Quiero mi diagnóstico sin costo
                      </button>
                      <p data-entra className="text-center text-[12px] text-[#3E5A4D] md:text-[13px]">Sin compromiso. Usted decide si agenda.</p>
                    </div>
                  </>
                )}

                {paso === 'listo' && (
                  <div className="text-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img data-cuca src="/rediseno/colado-dona-cuca-cucaracha.webp" alt="Doña Cuca se va con su maleta" className="mx-auto h-[130px] w-auto md:h-[160px]" />
                    <h2 data-entra className="mt-2.5 text-[25px] font-extrabold leading-tight md:text-[28px]" style={titulo}>Listo, {primerNombre}.</h2>
                    <p data-entra className="mt-2 text-[15px] leading-[1.5] md:text-[17px]">Escríbanos ya y le hacemos su diagnóstico sin costo.</p>
                    <div data-entra className="mt-3.5 rounded-[14px] bg-[#E1EBE3] p-3.5 text-left text-[14px] leading-[1.5]">
                      <strong>Tenga a mano:</strong> 2 o 3 fotos de donde las ve.
                    </div>
                    <a data-entra {...presion()} onClick={() => capturarEvento('cucarachas_whatsapp', { pantalla: 'listo' })} href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(textoListo)}`} className="mt-3.5 flex min-h-[56px] items-center justify-center rounded-[14px] text-[17px] font-bold text-white no-underline shadow-[0_10px_28px_-8px_rgba(245,104,46,0.55)]" style={{ ...titulo, background: NARANJA }}>
                      Escribir por WhatsApp
                    </a>
                    <p data-entra className="mt-3.5 text-[16px] font-bold" style={{ ...titulo, color: NARANJA }}>Llegó AGROINCOL. Nos vamos.</p>
                  </div>
                )}

                {(paso === 'fuera' || paso === 'tarde') && (
                  <>
                    <h2 data-entra className="mb-2.5 mt-1 text-[21px] font-bold leading-tight md:text-[24px]" style={titulo}>
                      Gracias por escribirnos
                    </h2>
                    <p data-entra className="text-[15px] leading-[1.55] md:text-[16px]">
                      {paso === 'fuera'
                        ? 'Por ahora atendemos Bucaramanga, Floridablanca, Girón y Piedecuesta. Esperamos llegar pronto a su municipio.'
                        : 'Por ahora atendemos casos urgentes. Cuando lo necesite, aquí estaremos.'}
                    </p>
                  </>
                )}

                {paso === 'kit' && (
                  <>
                    <h2 data-entra className="mb-1 mt-1 text-[21px] font-bold leading-tight md:text-[24px]" style={titulo}>Empiece hoy desde su casa</h2>
                    <p data-entra className="mb-3 text-[14px] leading-[1.45] text-[#3E5A4D] md:text-[15px]">El mismo gel profesional del servicio, listo para aplicar. Incluye video guía.</p>
                    <div className="flex flex-col gap-2">
                      <div data-entra className="flex items-center justify-between gap-2.5 rounded-[13px] border-2 border-[#C9D9CD] px-3.5 py-3">
                        <div><div className="text-[16px] font-bold">Kit cocina</div><div className="mt-0.5 text-[12px] text-[#3E5A4D]">1 EcoGel + 2 trampas. Domicilio aparte.</div></div>
                        <div className="whitespace-nowrap text-[20px] font-extrabold" style={titulo}>$49.900</div>
                      </div>
                      <div data-entra className="flex items-center justify-between gap-2.5 rounded-[13px] border-2 border-[#164A38] px-3.5 py-3">
                        <div><div className="text-[16px] font-bold">Kit casa</div><div className="mt-0.5 text-[12px] text-[#3E5A4D]">2 EcoGel + 4 trampas. Envío gratis.</div></div>
                        <div className="whitespace-nowrap text-[20px] font-extrabold" style={titulo}>$79.900</div>
                      </div>
                    </div>
                    <p data-entra className="mt-2.5 text-[12px] leading-[1.45] text-[#3E5A4D]">Si en 15 días no le resolvió, su valor se descuenta del servicio.</p>
                    <a data-entra {...presion()} onClick={pedirKit} href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(textoKit)}`} className="mt-3 flex min-h-[54px] items-center justify-center rounded-[14px] text-[16px] font-bold text-white no-underline" style={{ ...titulo, background: NARANJA }}>
                      Pedir mi kit por WhatsApp
                    </a>
                  </>
                )}
              </div>
            </div>

            <div data-hero className="flex flex-wrap justify-center gap-x-3.5 gap-y-1 text-[12px] font-semibold text-[#E1EBE3] md:hidden">
              <span>★ 4,9 en Google · 42 reseñas</span>
              <span>Desde 1985 en Bucaramanga</span>
            </div>
          </div>
        </div>
      </section>

      {/* En celular la página es solo el formulario: estas secciones son de escritorio. */}
      <section data-seccion className="hidden bg-white px-6 py-20 md:block">
        <div className="mx-auto max-w-[1160px]">
          <p data-revela className="text-[14px] font-bold uppercase tracking-[0.08em]" style={{ ...titulo, color: NARANJA }}>Por qué funciona</p>
          <h2 data-revela className="mt-2.5 max-w-[720px] text-[40px] font-extrabold leading-[1.1]" style={titulo}>La que usted ve salió del nido. Nosotros vamos por el nido.</h2>
          <div className="mt-9 grid grid-cols-3 gap-5">
            {[
              ['01', 'No rociamos al aire', 'Aplicamos gel y cebos en los puntos donde se esconden.'],
              ['02', 'El gel llega al nido', 'La cucaracha lo lleva hasta el nido y ahí actúa.'],
              ['03', 'Sin olor, resultados desde las 48 horas', 'Las primeras 24 a 48 horas pueden salir más. Después desaparecen.'],
            ].map(([num, t, d]) => (
              <div data-revela key={num} className="rounded-[20px] bg-[#E1EBE3] p-[26px]">
                <div className="text-[28px] font-extrabold text-[#164A38]" style={titulo}>{num}</div>
                <p className="mt-2.5 text-[19px] font-bold">{t}</p>
                <p className="mt-2 text-[16px] leading-[1.55]">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section data-seccion className="hidden bg-[#E1EBE3] px-6 py-20 md:block">
        <div className="mx-auto max-w-[1160px]">
          <p data-revela className="text-[14px] font-bold uppercase tracking-[0.08em] text-[#164A38]" style={titulo}>Así de simple</p>
          <h2 data-revela className="mt-2.5 text-[40px] font-extrabold leading-[1.1]" style={titulo}>Tres pasos y usted decide</h2>
          <div className="mt-9 grid grid-cols-3 gap-5">
            {[
              ['1', 'Responde 4 preguntas', 'Aquí mismo, desde el celular.'],
              ['2', 'Nos envía fotos por WhatsApp', 'Con eso hacemos su diagnóstico sin costo.'],
              ['3', 'Recibe 3 opciones', 'Elige la que le sirve y agendamos.'],
            ].map(([num, t, d]) => (
              <div data-revela key={num} className="rounded-[20px] bg-white p-[26px]">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#164A38] text-[20px] font-extrabold text-white" style={titulo}>{num}</div>
                <p className="mt-4 text-[19px] font-bold">{t}</p>
                <p className="mt-2 text-[16px] leading-[1.55]">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section data-seccion className="relative hidden overflow-hidden bg-[#164A38] px-6 py-20 text-white md:block">
        <div aria-hidden="true" className="absolute inset-0 bg-[url('/tienda/marca/patron-gel-oscuro.webp')] bg-[length:220px_220px] opacity-[0.13]" />
        <div className="relative mx-auto flex max-w-[1160px] items-center gap-10">
          <div className="min-w-0 flex-1">
            <p data-revela className="text-[14px] font-bold uppercase tracking-[0.08em]" style={{ ...titulo, color: NARANJA }}>Garantía · plan Control profesional</p>
            <h2 data-revela className="mt-2.5 text-[44px] font-extrabold leading-[1.08]" style={titulo}>¿No se fueron en 30 días? La 3.ª visita va por nuestra cuenta.</h2>
            <p data-revela className="mt-[18px] max-w-[560px] text-[17px] leading-[1.55] text-[#E1EBE3]">En cada visita le dejamos un acta con lo que encontramos y lo que hicimos.</p>
            <button
              data-revela
              type="button"
              {...presion()}
              onClick={() => document.getElementById('formulario')?.scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth', block: 'center' })}
              className="mt-7 inline-flex min-h-[58px] items-center gap-2.5 rounded-[14px] px-7 text-[18px] font-bold text-white"
              style={{ ...titulo, background: NARANJA }}
            >
              Empezar mi diagnóstico
            </button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img data-revela src="/rediseno/colado-dona-cuca-cucaracha.webp" alt="Doña Cuca se va con su maleta" className="h-[300px] w-auto flex-none" />
        </div>
      </section>

      <footer className="hidden bg-[#143C2C] px-6 py-7 text-[13px] leading-[1.6] text-[#E1EBE3] md:block">
        <div className="mx-auto flex max-w-[1160px] flex-wrap justify-between gap-x-6 gap-y-2">
          <span>AGROINCOL AGROINDUSTRIA COLOMBIANA SAS · NIT 902.074.664-1</span>
          <span>Bucaramanga, Floridablanca, Girón y Piedecuesta</span>
        </div>
      </footer>
    </div>
  );
}
