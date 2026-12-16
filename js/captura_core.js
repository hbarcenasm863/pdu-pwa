/**
 * Reglas de captura (puras, sin navegador). Las usan la PWA y sus pruebas.
 */
(function (root) {
  const PDU_CAPTURA = {
    /** Botones de asistencia -> estado que guarda la app de escritorio. */
    ESTADOS_ASISTENCIA: { P: 'present', A: 'absent', T: 'late', J: 'justified', E: 'excused' },

    /** Texto -> número (acepta coma decimal). Vacío devuelve null. */
    numero(texto) {
      const t = String(texto === null || texto === undefined ? '' : texto).trim().replace(',', '.');
      if (t === '') return null;
      const n = Number(t);
      return Number.isFinite(n) ? n : NaN;
    },

    /**
     * Valora lo que escribe el docente en una nota.
     *  - vacío: borrar la nota.
     *  - NP: no presentó (sin puntaje).
     *  - número entre 0 y maxScore: calificada (se guarda con 2 decimales como lo escribió).
     */
    valorarNota(texto, maxScore) {
      const t = String(texto === null || texto === undefined ? '' : texto).trim().toUpperCase();
      if (t === '') return { accion: 'borrar' };
      if (t === 'NP') return { accion: 'guardar', status: 'np', score: null };
      const n = PDU_CAPTURA.numero(t);
      const maximo = Number(maxScore) > 0 ? Number(maxScore) : 5;
      if (n === null || Number.isNaN(n)) return { accion: 'error', mensaje: 'Escribe un número, NP o deja vacío.' };
      if (n < 0 || n > maximo) return { accion: 'error', mensaje: 'La nota debe estar entre 0 y ' + maximo + '.' };
      return { accion: 'guardar', status: 'graded', score: Math.round(n * 100) / 100 };
    },

    /** Estado de asistencia para una letra de botón (P, A, T, J, E). */
    estadoAsistencia(letra) {
      return PDU_CAPTURA.ESTADOS_ASISTENCIA[String(letra || '').toUpperCase()] || null;
    },

    /** Nota para mostrar: truncada a `decimales` (no se redondea), como en la app de escritorio. */
    truncar(valor, decimales) {
      if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return null;
      const f = Math.pow(10, decimales === undefined ? 1 : decimales);
      return Math.trunc(Number((Number(valor) * f).toFixed(9))) / f;
    }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PDU_CAPTURA;
  root.PDU_CAPTURA = PDU_CAPTURA;
})(typeof window !== 'undefined' ? window : globalThis);
