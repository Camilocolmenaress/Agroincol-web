'use client';

import { Check } from 'lucide-react';
import { cotizar, money } from '@/lib/laminas';
import { useCantidad } from './Cantidad';
import { fondoPatron } from './Marca';

// Bloque 5: repite la primera pantalla para quien llegó al final sin decidir.
export default function RepiteOferta() {
  const { cantidad, abrirCarrito } = useCantidad();
  const { total } = cotizar(cantidad, 'am');
  return (
    <section className="bg-brand-green px-5 py-14 text-white" style={fondoPatron('gel-oscuro')}>
      <div className="mx-auto max-w-xl rounded-[28px] bg-brand-green px-5 py-10 text-center">
        <p className="font-heading text-body font-bold text-brand-orange-light">¿Se oyen de noche? ¿Encontró excremento o algo mordido?</p>
        <h2 className="mt-2 font-heading text-[2rem] font-bold leading-[1.05] text-balance md:text-[2.4rem]">Atrápelas por donde sí pasan: pegadas a la pared.</h2>
        <ul className="mx-auto mt-5 max-w-sm space-y-2 text-left">
          {['Pega fuerte: si no pega o se suelta, le reponemos el paquete.', 'Trae guía: cuántas poner y dónde.', 'Kit para retirarla sin tocarla con 12 y 24.'].map((t) => (
            <li key={t} className="flex gap-2.5 text-body leading-snug">
              <Check size={20} strokeWidth={2.5} className="mt-0.5 flex-none text-brand-orange-light" aria-hidden />
              {t}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={abrirCarrito}
          className="mt-7 flex w-full items-center justify-center rounded-full bg-brand-orange px-5 py-4 font-heading text-[1.15rem] font-bold leading-tight text-white shadow-brand"
        >
          Pedir {cantidad} láminas · Paga al recibir · {money(total)}
        </button>
        <a href="#oferta-laminas" className="mt-3 inline-block text-body-sm font-semibold text-white/85 underline underline-offset-4">
          Cambiar la cantidad
        </a>
      </div>
    </section>
  );
}
