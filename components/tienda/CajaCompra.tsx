'use client';

import Image from 'next/image';
import { Check, Receipt, ShieldCheck, Star, Truck } from 'lucide-react';
import { BUSINESS } from '@/lib/constants';
import { ENTREGA_AM, ENVIO_FUERA, GARANTIA, cotizar, money } from '@/lib/laminas';
import { useCantidad } from './Cantidad';
import Selector from './Selector';
import Empujon from './Empujon';
import Calculadora from './Calculadora';
import Video, { type VideoSlot } from './Video';
import { ID_OFERTA } from './Rastreo';

const calificacion = BUSINESS.googleRating.replace('.', ',');

// Logos reales de los métodos aceptados (los mismos del checkout de EcoGel).
const LOGOS_PAGO = ['visa.svg', 'mastercard.svg', 'amex.svg', 'pse.svg', 'nequi.svg', 'bancolombia.svg', 'breb.svg'];

/** Los tres bullets aprobados el 29-nov-2026. */
const PUNTOS = [
  'Pega fuerte: si no pega o se suelta, le reponemos el paquete.',
  'Trae guía: cuántas poner y dónde.',
  'Incluye kit para retirarla sin tocarla (paquetes de 12 y 24).',
];

/**
 * Primera pantalla, parte de arriba (copy aprobado el 29-nov-2026):
 * señal → mecanismo → cómo se usa → prueba. Va antes de la foto en celular.
 */
export function Encabezado() {
  return (
    <div>
      <p className="font-heading text-body font-bold leading-snug text-brand-orange-dark">¿Se oyen de noche? ¿Encontró excremento o algo mordido?</p>
      <h1 className="mt-1.5 font-heading text-[2rem] font-bold leading-[1.05] tracking-[-0.01em] text-brand-green text-balance sm:text-[2.4rem]">
        Atrápelas por donde sí pasan: pegadas a la pared.
      </h1>
      <p className="mt-2 text-body-lg leading-snug text-brand-black/75">
        Láminas adhesivas que se doblan en L. Una mitad en el piso, la otra contra el muro.
      </p>
      {/* La calificación es del perfil de Google de AGROINCOL (el servicio), no de las láminas: por eso se dice. */}
      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-body-sm font-semibold text-brand-black/80">
        <span className="flex text-brand-orange" role="img" aria-label={`${calificacion} de 5 estrellas`}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} size={15} fill="currentColor" strokeWidth={0} aria-hidden />
          ))}
        </span>
        {calificacion} en Google por nuestro servicio de control de plagas · Desde {BUSINESS.founded} en Bucaramanga
      </p>
      <div className="mt-2 inline-flex rounded-xl bg-[#F2F0EA] px-1 py-1">
        <Image
          src="/tienda/resenas/cayeron-de-una.webp"
          alt="Mensaje de un cliente por WhatsApp: «excelentes trampas, cayeron de una!»"
          width={264}
          height={60}
          sizes="264px"
          className="rounded-lg"
        />
      </div>
    </div>
  );
}

// Resto de la caja: bullets → selector → botón → sellos → pagos → acordeones.
export default function CajaCompra({ videoA, children }: { videoA?: VideoSlot; children: React.ReactNode }) {
  const { cantidad, abrirCarrito } = useCantidad();
  const { total } = cotizar(cantidad, 'am');

  return (
    <div>
      <ul className="space-y-2">
        {PUNTOS.map((t) => (
          <li key={t} className="flex gap-2.5 text-body leading-snug text-brand-black">
            <Check size={20} strokeWidth={2.5} className="mt-0.5 flex-none text-brand-green" aria-hidden />
            {t}
          </li>
        ))}
      </ul>

      <div id={ID_OFERTA} className="mt-5 scroll-mt-20 border-t border-brand-black/10 pt-5">
        <Selector />
        <Empujon className="mt-3" />
      </div>

      <button
        type="button"
        onClick={abrirCarrito}
        className="mt-5 flex w-full items-center justify-center rounded-full bg-brand-orange whitespace-nowrap px-4 py-4 font-heading text-[1.05rem] font-bold leading-tight text-white shadow-brand transition-transform active:scale-[0.99]"
      >
        Pedir {cantidad} láminas · Paga al recibir · {money(total)}
      </button>
      <p className="mt-2 text-center text-body-sm text-brand-black/70">
        {ENTREGA_AM}. Fuera del área: envío {money(ENVIO_FUERA)}.
      </p>

      <ul className="mt-3 flex flex-wrap items-center justify-center gap-1.5" aria-label="Métodos de pago">
        <li className="flex h-9 items-center rounded-md border border-brand-green/40 bg-brand-mint px-2 text-[12px] font-bold uppercase tracking-wide text-brand-green">
          Paga al recibir
        </li>
        {LOGOS_PAGO.map((a) => (
          <li key={a} className="flex h-9 items-center rounded-md border border-brand-black/10 bg-white px-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/ecogel/pagos/${a}`} alt="" className="h-5 w-auto max-w-[60px] object-contain" />
          </li>
        ))}
      </ul>

      <p className="mt-4 rounded-xl bg-brand-mint px-4 py-3 text-body-sm leading-snug text-brand-black">
        <strong className="text-brand-green">Garantía:</strong> {GARANTIA}
      </p>

      <ul className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          { Icono: ShieldCheck, t: 'Garantía' },
          { Icono: Receipt, t: 'Factura electrónica' },
          { Icono: Truck, t: 'Menos de 48 h en el área' },
        ].map(({ Icono, t }) => (
          <li key={t} className="flex flex-col items-center gap-1.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-brand-green text-brand-green">
              <Icono size={20} aria-hidden />
            </span>
            <span className="text-[13px] font-medium leading-tight text-brand-black/80">{t}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 space-y-3">
        {videoA && <Video slot={videoA} titulo="¿Cuántas necesito y dónde las pongo?" />}
        <Calculadora />
      </div>

      <div className="mt-5 divide-y divide-brand-black/10 border-y border-brand-black/10">{children}</div>
    </div>
  );
}
