import Image from 'next/image';

// Pantallazos reales de mensajes de clientes por WhatsApp (Camilo, 26-nov-2026).
// Van tal cual: sin nombres, horas ni chulitos inventados. El alt es el mensaje literal.
// Todos se tomaron en el mismo iPhone, así que se muestran a la misma escala
// (ESCALA) para que la letra se vea del mismo tamaño en todos.
const ESCALA = 0.3;
const RESENAS = [
  { src: '/tienda/resenas/cayeron-de-una.webp', w: 880, h: 201, texto: 'excelentes trampas, cayeron de una!' },
  { src: '/tienda/resenas/ayudaron-en-el-negocio.webp', w: 866, h: 204, texto: 'Genial, me ayudaron mucho en el negocio' },
  { src: '/tienda/resenas/me-funciono-mucho.webp', w: 774, h: 209, texto: 'Muchas gracias, me funcionó mucho' },
  { src: '/tienda/resenas/faciles-de-usar.webp', w: 919, h: 184, texto: 'Muy fáciles de usar muy amables' },
  { src: '/tienda/resenas/super-producto.webp', w: 670, h: 112, texto: 'súper producto' },
  { src: '/tienda/resenas/buen-producto.webp', w: 556, h: 150, texto: 'Buen producto' },
];

function IconoWhatsApp({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.29.17-1.42-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.31l-.34-.2-3.57.93.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44a9.4 9.4 0 0 1 6.68 2.77 9.4 9.4 0 0 1 2.76 6.68c0 5.2-4.24 9.43-9.46 9.43m8.04-17.47A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.3 11.3 0 0 0 5.36 1.37h.01c6.26 0 11.37-5.1 11.37-11.37 0-3.04-1.18-5.9-3.33-8.04" />
    </svg>
  );
}

export default function ResenasWhatsApp() {
  return (
    <section aria-labelledby="resenas-titulo" className="mt-3">
      <h2 id="resenas-titulo" className="flex items-center gap-1.5 font-heading text-body-sm font-bold text-brand-green">
        <IconoWhatsApp className="h-[18px] w-[18px] flex-none text-[#25D366]" />
        Reseñas de nuestros clientes
        <span className="font-normal text-brand-black/70">· mensajes por WhatsApp</span>
      </h2>
      {/* Carrusel con scroll-snap nativo: se desliza con el dedo y asoma el siguiente. */}
      <ul
        tabIndex={0}
        aria-label="Mensajes de clientes: deslice para ver más"
        className="-mx-4 mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-4 px-4 [&::-webkit-scrollbar]:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green lg:mx-0 lg:scroll-px-0 lg:px-0"
        style={{ scrollbarWidth: 'none' }}
      >
        {RESENAS.map((r) => (
          <li key={r.src} className="flex h-[72px] flex-none snap-start items-center rounded-xl bg-[#F2F0EA] px-1">
            <Image
              src={r.src}
              alt={`Mensaje de un cliente por WhatsApp: «${r.texto}»`}
              width={Math.round(r.w * ESCALA)}
              height={Math.round(r.h * ESCALA)}
              sizes={`${Math.round(r.w * ESCALA)}px`}
              className="rounded-lg"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
