/**
 * Almacenamiento local de la PWA (IndexedDB). Mismos nombres de tabla que la app de escritorio.
 * Cada escritura sella `updatedAt` y `equipo` (celular). Los borrados quedan pendientes para sincronizar.
 */
const PDU_PWA_DB = (() => {
  const NOMBRE = 'pdu-pwa';
  const TABLAS = ['courses', 'periods', 'students', 'evaluations', 'grades', 'attendanceSessions', 'attendanceRecords'];
  const CLAVE_BORRADOS = 'pdu_pwa_borrados';
  const EQUIPO = 'celular';
  let dbPromesa = null;

  function abrir() {
    if (!dbPromesa) {
      dbPromesa = new Promise((resolve, reject) => {
        const req = indexedDB.open(NOMBRE, 1);
        req.onupgradeneeded = () => {
          for (const t of TABLAS) req.result.createObjectStore(t, { keyPath: 'id' });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }
    return dbPromesa;
  }

  const ahora = () => new Date().toISOString();

  async function getAll(tabla) {
    const db = await abrir();
    return new Promise((resolve, reject) => {
      const req = db.transaction(tabla, 'readonly').objectStore(tabla).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function get(tabla, id) {
    const db = await abrir();
    return new Promise((resolve, reject) => {
      const req = db.transaction(tabla, 'readonly').objectStore(tabla).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function escribir(tabla, rec) {
    const db = await abrir();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(tabla, 'readwrite');
      tx.objectStore(tabla).put(rec);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  /** Guarda un registro creado o modificado aquí: lo sella con la fecha y el equipo. */
  async function put(tabla, rec) {
    const sellado = { ...rec, id: rec.id || ('cel_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)), updatedAt: ahora(), equipo: EQUIPO };
    await escribir(tabla, sellado);
    return sellado;
  }

  /** Guarda un registro que llegó del escritorio, conservando su fecha. */
  async function putSinSello(tabla, rec) { await escribir(tabla, { ...rec }); }

  async function remove(tabla, id) {
    const existente = await get(tabla, id);
    if (!existente) return;
    const db = await abrir();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(tabla, 'readwrite');
      tx.objectStore(tabla).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    const lista = borradosPendientes().filter(b => !(b.tabla === tabla && b.id === id));
    lista.push({ tabla, id, actualizado: ahora() });
    localStorage.setItem(CLAVE_BORRADOS, JSON.stringify(lista));
  }

  async function removeSinSello(tabla, id) {
    const db = await abrir();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(tabla, 'readwrite');
      tx.objectStore(tabla).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  function borradosPendientes() {
    try { return JSON.parse(localStorage.getItem(CLAVE_BORRADOS) || '[]'); } catch (e) { return []; }
  }

  function limpiarBorrados(hasta) {
    localStorage.setItem(CLAVE_BORRADOS, JSON.stringify(borradosPendientes().filter(b => String(b.actualizado) > String(hasta))));
  }

  return { TABLAS, getAll, get, put, putSinSello, remove, removeSinSello, borradosPendientes, limpiarBorrados, EQUIPO };
})();
