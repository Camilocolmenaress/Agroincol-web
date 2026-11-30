'use client';

import { useState } from 'react';
import { capturarEvento } from '@/lib/analitica/posthog';

// Pregunta de un toque en /tienda/gracias (29-nov-2026): qué señal llevó a
// pedir hoy. Se guarda en PostHog para ver qué disparador compra más.
const OPCIONES = ['Las oí de noche', 'Vi excremento o algo mordido', 'Vi una', 'Prevención'] as const;

export default function PreguntaMotivo({ pedidoId }: { pedidoId: string }) {
  const [elegida, setElegida] = useState<string | null>(null);
  return (
    <section className="container-custom max-w-xl">
      <div className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-brand-green/10">
        <h2 className="font-heading text-body-lg font-bold text-brand-green">¿Qué lo hizo pedirlas hoy?</h2>
        {elegida ? (
          <p className="mt-2 text-body-sm text-brand-black/75">¡Gracias! Eso nos ayuda a mejorar.</p>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {OPCIONES.map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => {
                  setElegida(o);
                  capturarEvento('motivo_compra_laminas', { motivo: o, pedido_id: pedidoId });
                }}
                className="rounded-xl border-2 border-brand-green/30 bg-brand-mint/50 px-3 py-3 text-body-sm font-semibold leading-snug text-brand-black active:bg-brand-mint"
              >
                {o}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
