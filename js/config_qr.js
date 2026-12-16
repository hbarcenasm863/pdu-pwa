/**
 * Lee la configuración que trae el enlace del QR del escritorio: #cfg=<URL del escritor codificada>.
 * El fragmento (#) no se envía a ningún servidor. La clave nunca viaja en el enlace.
 */
(function (root) {
  const PDU_CONFIG_QR = {
    /** Valida una URL del escritor: https y de tamaño razonable. */
    validar(url) {
      const u = String(url || '').trim();
      if (!/^https:\/\/[^\s]+$/.test(u) || u.length > 500) return null;
      return u;
    },
    /**
     * Enlace de configuración: #cfg=<url> (navegador) o pdu://configurar?cfg=<url> (app Android).
     * Devuelve la URL del escritor validada, o null.
     */
    leerDeEnlace(enlace) {
      const texto = String(enlace || '');
      const m = texto.match(/[#?&]cfg=([^&#]*)/);
      if (!m) return null;
      let url;
      try { url = decodeURIComponent(m[1]); } catch (e) { return null; }
      return PDU_CONFIG_QR.validar(url);
    },
    /** Compatibilidad: lee el fragmento de la página. */
    leerDeHash(hash) { return PDU_CONFIG_QR.leerDeEnlace(hash); }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = PDU_CONFIG_QR;
  root.PDU_CONFIG_QR = PDU_CONFIG_QR;
})(typeof window !== 'undefined' ? window : globalThis);
