const test = require('node:test');
const assert = require('node:assert/strict');
const Q = require('../js/config_qr.js');

const URL_ESCRITOR = 'https://script.google.com/macros/s/AKfycbx-ejemplo/exec';

test('QR: lee la URL del escritor desde el fragmento', () => {
  assert.equal(Q.leerDeHash('#cfg=' + encodeURIComponent(URL_ESCRITOR)), URL_ESCRITOR);
});

test('QR: rechaza fragmentos que no son de configuración', () => {
  assert.equal(Q.leerDeHash(''), null);
  assert.equal(Q.leerDeHash('#otra=cosa'), null);
});

test('QR: rechaza URLs que no son https', () => {
  assert.equal(Q.leerDeHash('#cfg=' + encodeURIComponent('http://ejemplo.com/exec')), null);
  assert.equal(Q.leerDeHash('#cfg=' + encodeURIComponent('javascript:alert(1)')), null);
});

test('QR: rechaza codificaciones rotas y URLs demasiado largas', () => {
  assert.equal(Q.leerDeHash('#cfg=%E0%A4%A'), null);
  assert.equal(Q.leerDeHash('#cfg=' + encodeURIComponent('https://a.com/' + 'x'.repeat(600))), null);
});

test('QR de la app: lee el enlace pdu://configurar?cfg=', () => {
  const enlace = 'pdu://configurar?cfg=' + encodeURIComponent(URL_ESCRITOR);
  assert.equal(Q.leerDeEnlace(enlace), URL_ESCRITOR);
});

test('QR de la app: rechaza enlaces sin configuración o con URL no https', () => {
  assert.equal(Q.leerDeEnlace('pdu://configurar?otra=1'), null);
  assert.equal(Q.leerDeEnlace('pdu://configurar?cfg=' + encodeURIComponent('http://x.com/exec')), null);
});
