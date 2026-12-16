const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/captura_core.js');

test('nota: acepta coma decimal y guarda como calificada', () => {
  assert.deepEqual(C.valorarNota('4,5', 5), { accion: 'guardar', status: 'graded', score: 4.5 });
  assert.deepEqual(C.valorarNota('3.25', 5), { accion: 'guardar', status: 'graded', score: 3.25 });
});

test('nota: NP no lleva puntaje', () => {
  assert.deepEqual(C.valorarNota('np', 5), { accion: 'guardar', status: 'np', score: null });
});

test('nota: vacío borra la nota', () => {
  assert.deepEqual(C.valorarNota('   ', 5), { accion: 'borrar' });
});

test('nota: fuera de rango o texto inválido se rechaza', () => {
  assert.equal(C.valorarNota('5.1', 5).accion, 'error');
  assert.equal(C.valorarNota('-1', 5).accion, 'error');
  assert.equal(C.valorarNota('abc', 5).accion, 'error');
  assert.match(C.valorarNota('6', 5).mensaje, /entre 0 y 5/);
});

test('nota: sin máximo válido usa 5', () => {
  assert.equal(C.valorarNota('4', undefined).accion, 'guardar');
  assert.equal(C.valorarNota('6', undefined).accion, 'error');
});

test('asistencia: letras P, A, T, J, E corresponden a los estados de la app de escritorio', () => {
  assert.equal(C.estadoAsistencia('P'), 'present');
  assert.equal(C.estadoAsistencia('a'), 'absent');
  assert.equal(C.estadoAsistencia('T'), 'late');
  assert.equal(C.estadoAsistencia('J'), 'justified');
  assert.equal(C.estadoAsistencia('E'), 'excused');
  assert.equal(C.estadoAsistencia('X'), null);
});

test('truncado: 3.79 muestra 3.7, igual que la app de escritorio', () => {
  assert.equal(C.truncar(3.79, 1), 3.7);
  assert.equal(C.truncar(2.99, 1), 2.9);
  assert.equal(C.truncar(null, 1), null);
});
