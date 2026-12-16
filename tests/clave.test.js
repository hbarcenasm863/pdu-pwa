const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/clave.js');

test('clave: se cifra y se descifra con el PIN correcto', async () => {
  const cifrada = await C.cifrar('CLAVE-PRUEBA-LARGA-2026', 'pin-seguro');
  assert.ok(!JSON.stringify(cifrada).includes('CLAVE-PRUEBA'), 'la clave no debe quedar en claro');
  assert.equal(await C.descifrar(cifrada, 'pin-seguro'), 'CLAVE-PRUEBA-LARGA-2026');
});

test('clave: un PIN incorrecto no descifra', async () => {
  const cifrada = await C.cifrar('CLAVE-PRUEBA-LARGA-2026', 'pin-seguro');
  await assert.rejects(() => C.descifrar(cifrada, 'otro-pin'), /PIN incorrecto/);
});

test('clave: el PIN debe tener al menos 6 caracteres', async () => {
  await assert.rejects(() => C.cifrar('x', '1234'), /al menos 6/);
});
