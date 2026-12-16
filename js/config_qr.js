/**
 * Lee la configuración que trae el enlace del QR del escritorio: #cfg=<URL del escritor codificada>.
 * El fragmento (#) no se envía a ningún servidor. La clave nunca viaja en el enlace.
 */
(function (root) {
  const PDU_CONFIG_QR = {
    /** Devuelve la URL del escritor si el fragmento es válido, o null. */
    leerDeHash(hash) {
      const h = String(hash || '');
      if (!h.startsWith('#cfg=')) return null;
      let url;
      try { url = decodeURIComponent(h.slice(5)).trim(); } catch (e) { return null; }
      if (!/^https:\/\/[^\s]+$/.test(url) || url.length > 500) return null;
      return url;
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = PDU_CONFIG_QR;
  root.PDU_CONFIG_QR = PDU_CONFIG_QR;
})(typeof window !== 'undefined' ? window : globalThis);
