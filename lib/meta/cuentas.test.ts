import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuentaPorRuta, cuentaPorUrl, esDominioDeProduccion, pixelIdDe, urlEsDeProduccion } from './cuentas';

test('las rutas de EcoGel van a la cuenta ecogel; el resto a servicios', () => {
  assert.equal(cuentaPorRuta('/ecogel'), 'ecogel');
  assert.equal(cuentaPorRuta('/ecogel/hogar'), 'ecogel');
  assert.equal(cuentaPorRuta('/ecogel/pedido'), 'ecogel');
  assert.equal(cuentaPorRuta('/lp/chinches'), 'servicios');
  assert.equal(cuentaPorRuta('/'), 'servicios');
  // Un prefijo parecido no basta: solo el segmento exacto.
  assert.equal(cuentaPorRuta('/ecogelito'), 'servicios');
  assert.equal(cuentaPorRuta('/tienda/laminas-de-captura'), 'ecogel');
  assert.equal(cuentaPorRuta('/tienda/pedido'), 'ecogel');
  assert.equal(cuentaPorRuta('/tiendas'), 'servicios');
});

test('/lp/restaurantes va a su propia cuenta; las demás landings siguen en servicios', () => {
  assert.equal(cuentaPorRuta('/lp/restaurantes'), 'restaurantes');
  assert.equal(cuentaPorRuta('/lp/restaurantes/gracias'), 'restaurantes');
  assert.equal(cuentaPorRuta('/lp/restaurantesx'), 'servicios');
  // La página de EcoGel para restaurantes es de la tienda, no de servicios.
  assert.equal(cuentaPorRuta('/ecogel/restaurantes'), 'ecogel');
  assert.equal(cuentaPorUrl('https://agroincol.com/lp/restaurantes?utm_source=fb'), 'restaurantes');
});

test('restaurantes lee su propio pixel y nunca hereda el de servicios', () => {
  const previo = { s: process.env.NEXT_PUBLIC_META_PIXEL_ID, r: process.env.NEXT_PUBLIC_META_PIXEL_ID_RESTAURANTES };
  process.env.NEXT_PUBLIC_META_PIXEL_ID = '111';
  delete process.env.NEXT_PUBLIC_META_PIXEL_ID_RESTAURANTES;
  try {
    assert.equal(pixelIdDe('restaurantes'), '');
    process.env.NEXT_PUBLIC_META_PIXEL_ID_RESTAURANTES = '333';
    assert.equal(pixelIdDe('restaurantes'), '333');
  } finally {
    if (previo.s === undefined) delete process.env.NEXT_PUBLIC_META_PIXEL_ID; else process.env.NEXT_PUBLIC_META_PIXEL_ID = previo.s;
    if (previo.r === undefined) delete process.env.NEXT_PUBLIC_META_PIXEL_ID_RESTAURANTES; else process.env.NEXT_PUBLIC_META_PIXEL_ID_RESTAURANTES = previo.r;
  }
});

test('cuentaPorUrl lee el pathname y cae a servicios si la URL no parsea', () => {
  assert.equal(cuentaPorUrl('https://agroincol.com/ecogel/restaurantes?u=3'), 'ecogel');
  assert.equal(cuentaPorUrl('https://agroincol.com/lp/comejen'), 'servicios');
  assert.equal(cuentaPorUrl('no es una url'), 'servicios');
  assert.equal(cuentaPorUrl(undefined), 'servicios');
});

test('cada cuenta lee su propio pixel; sin variable, vacío (medición apagada)', () => {
  const previo = { s: process.env.NEXT_PUBLIC_META_PIXEL_ID, e: process.env.NEXT_PUBLIC_META_PIXEL_ID_ECOGEL };
  process.env.NEXT_PUBLIC_META_PIXEL_ID = '111';
  delete process.env.NEXT_PUBLIC_META_PIXEL_ID_ECOGEL;
  try {
    assert.equal(pixelIdDe('servicios'), '111');
    assert.equal(pixelIdDe('ecogel'), '');
    process.env.NEXT_PUBLIC_META_PIXEL_ID_ECOGEL = '222';
    assert.equal(pixelIdDe('ecogel'), '222');
    // La cuenta de EcoGel NUNCA hereda el pixel de servicios.
    assert.notEqual(pixelIdDe('ecogel'), pixelIdDe('servicios'));
  } finally {
    if (previo.s === undefined) delete process.env.NEXT_PUBLIC_META_PIXEL_ID; else process.env.NEXT_PUBLIC_META_PIXEL_ID = previo.s;
    if (previo.e === undefined) delete process.env.NEXT_PUBLIC_META_PIXEL_ID_ECOGEL; else process.env.NEXT_PUBLIC_META_PIXEL_ID_ECOGEL = previo.e;
  }
});

test('solo agroincol.com cuenta como tráfico real', () => {
  assert.equal(esDominioDeProduccion('agroincol.com'), true);
  assert.equal(esDominioDeProduccion('www.agroincol.com'), true);
  assert.equal(esDominioDeProduccion('localhost'), false);
  assert.equal(esDominioDeProduccion('192.168.1.1'), false);
  assert.equal(esDominioDeProduccion('agroincol-4g94dey69-camilos-projects-1d68bc1f.vercel.app'), false);
  // Un dominio que solo lo contiene no pasa.
  assert.equal(esDominioDeProduccion('agroincol.com.evil.co'), false);
  assert.equal(urlEsDeProduccion('https://agroincol.com/ecogel/gracias?pedido=EG-260927-A47J'), true);
  assert.equal(urlEsDeProduccion('http://localhost:3000/ecogel/gracias'), false);
  assert.equal(urlEsDeProduccion('no es una url'), false);
});

test('?test=1 marca una prueba en el dominio real: no cuenta como producción', () => {
  assert.equal(urlEsDeProduccion('https://agroincol.com/ecogel/pedido?u=3&test=1'), false);
  assert.equal(urlEsDeProduccion('https://agroincol.com/ecogel/gracias?test=1&pedido=EG-260927-A47J'), false);
  // Solo el valor exacto 1: otro valor o un parámetro parecido no apaga nada.
  assert.equal(urlEsDeProduccion('https://agroincol.com/ecogel/pedido?test=0'), true);
  assert.equal(urlEsDeProduccion('https://agroincol.com/ecogel/pedido?contest=1'), true);
});

test('/lp/cucarachas va a su propia cuenta y lee su propio pixel', () => {
  assert.equal(cuentaPorRuta('/lp/cucarachas'), 'cucarachas');
  assert.equal(cuentaPorRuta('/lp/cucarachasx'), 'servicios');
  assert.equal(cuentaPorRuta('/lp/chinches'), 'servicios');
  assert.equal(cuentaPorUrl('https://agroincol.com/lp/cucarachas?utm_source=fb'), 'cucarachas');
  const previo = process.env.NEXT_PUBLIC_META_PIXEL_ID_CUCARACHAS;
  delete process.env.NEXT_PUBLIC_META_PIXEL_ID_CUCARACHAS;
  try {
    assert.equal(pixelIdDe('cucarachas'), '');
    process.env.NEXT_PUBLIC_META_PIXEL_ID_CUCARACHAS = '444';
    assert.equal(pixelIdDe('cucarachas'), '444');
  } finally {
    if (previo === undefined) delete process.env.NEXT_PUBLIC_META_PIXEL_ID_CUCARACHAS; else process.env.NEXT_PUBLIC_META_PIXEL_ID_CUCARACHAS = previo;
  }
});
