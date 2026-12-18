import type { Metadata } from 'next';
import { Montserrat, Poppins } from 'next/font/google';
import FormularioCucarachas from '@/components/cucarachas/FormularioCucarachas';

// Tipografías del diseño aprobado (17-dic-2026): Poppins en títulos, Montserrat en texto.
const titulos = Poppins({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-cuca-titulo', display: 'swap' });
const texto = Montserrat({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-cuca-texto', display: 'swap' });

export const metadata: Metadata = {
  title: 'Su cocina, sin cucarachas · Diagnóstico sin costo',
  description: 'Control de cucarachas en Bucaramanga y su área. Diagnóstico sin costo por fotos en WhatsApp.',
  // Landing de pauta: no compite con el sitio orgánico.
  robots: { index: false, follow: false },
};

export default function CucarachasPage() {
  return (
    <div className={`${titulos.variable} ${texto.variable}`}>
      <FormularioCucarachas />
    </div>
  );
}
