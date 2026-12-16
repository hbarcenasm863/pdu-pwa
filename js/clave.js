/**
 * La clave de escritura se guarda CIFRADA en el celular, con un PIN propio de la PWA.
 * AES-256-GCM, clave derivada del PIN con PBKDF2-SHA256 (150 000 iteraciones).
 * Sin el PIN no se puede leer la clave guardada.
 */
(function (root) {
  const ITER = 150000;
  const MINIMO_PIN = 6;
  const hex = (bytes) => Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  const desdeHex = (h) => new Uint8Array(String(h).match(/.{1,2}/g).map(b => parseInt(b, 16)));
  const enc = new TextEncoder(), dec = new TextDecoder();
  const subtle = () => (root.crypto || globalThis.crypto).subtle;
  const aleatorio = (n) => (root.crypto || globalThis.crypto).getRandomValues(new Uint8Array(n));

  async function llave(pin, salt, iter) {
    const base = await subtle().importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey']);
    return subtle().deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  const PDU_CLAVE = {
    MINIMO_PIN,
    /** Devuelve { salt, iv, data, iter } con la clave cifrada. */
    async cifrar(clave, pin) {
      if (String(pin || '').length < MINIMO_PIN) throw new Error('El PIN debe tener al menos ' + MINIMO_PIN + ' caracteres.');
      const salt = aleatorio(16), iv = aleatorio(12);
      const k = await llave(pin, salt, ITER);
      const ct = await subtle().encrypt({ name: 'AES-GCM', iv }, k, enc.encode(String(clave)));
      return { salt: hex(salt), iv: hex(iv), data: btoa(String.fromCharCode(...new Uint8Array(ct))), iter: ITER };
    },
    /** Descifra con el PIN. Lanza error si el PIN no coincide. */
    async descifrar(obj, pin) {
      if (!obj || !obj.data) throw new Error('No hay clave guardada.');
      const k = await llave(pin, desdeHex(obj.salt), Number(obj.iter) || ITER);
      try {
        const pt = await subtle().decrypt({ name: 'AES-GCM', iv: desdeHex(obj.iv) }, k, Uint8Array.from(atob(obj.data), c => c.charCodeAt(0)));
        return dec.decode(pt);
      } catch (e) {
        throw new Error('PIN incorrecto.');
      }
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PDU_CLAVE;
  root.PDU_CLAVE = PDU_CLAVE;
})(typeof window !== 'undefined' ? window : globalThis);
