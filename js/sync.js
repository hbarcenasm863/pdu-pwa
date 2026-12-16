/**
 * Sincronización de la PWA con el Apps Script escritor (mismo protocolo que el escritorio).
 * Envía lo cambiado en el celular y aplica lo que llegó del escritorio. Gana la fecha más reciente.
 */
const PDU_PWA_SYNC = (() => {
  // Nombre de la tabla en la hoja -> tabla local, y columnas (deben coincidir con el escritor).
  const TABLAS = { Cursos: 'courses', Periodos: 'periods', Estudiantes: 'students', Actividades: 'evaluations', Notas: 'grades', Sesiones: 'attendanceSessions', Asistencia: 'attendanceRecords' };
  const COLUMNAS = {
    Cursos: ['id', 'yearId', 'code', 'name', 'status'],
    Periodos: ['id', 'yearId', 'order', 'name'],
    Estudiantes: ['id', 'yearId', 'courseId', 'code', 'lastName', 'firstName', 'status'],
    Actividades: ['id', 'yearId', 'courseId', 'periodId', 'categoryId', 'name', 'weight', 'maxScore', 'status'],
    Notas: ['id', 'yearId', 'courseId', 'periodId', 'evaluationId', 'studentId', 'status', 'score', 'gradedAt'],
    Sesiones: ['id', 'yearId', 'courseId', 'periodId', 'date', 'status'],
    Asistencia: ['id', 'sessionId', 'studentId', 'status'],
    Borrados: ['id', 'tabla', 'actualizado']
  };
  const CLAVE_ULTIMA = 'pdu_pwa_ultima_sync';
  const tiempo = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? t : 0; };
  const fechaLocal = (r) => r.updatedAt || r.createdAt || '1970-01-01T00:00:00.000Z';

  async function sincronizar({ gasUrl, clave }) {
    if (!gasUrl) throw new Error('Falta la URL del Apps Script escritor.');
    const inicio = new Date().toISOString();
    const desde = localStorage.getItem(CLAVE_ULTIMA) || '';

    const tablas = {};
    for (const [nombre, tabla] of Object.entries(TABLAS)) {
      const cambiados = (await PDU_PWA_DB.getAll(tabla)).filter(r => tiempo(fechaLocal(r)) > tiempo(desde));
      tablas[nombre] = { columnas: COLUMNAS[nombre], filas: cambiados.map(r => ({ ...r, actualizado: fechaLocal(r), equipo: PDU_PWA_DB.EQUIPO })) };
    }
    tablas.Borrados = {
      columnas: COLUMNAS.Borrados,
      filas: PDU_PWA_DB.borradosPendientes().map(b => ({ id: b.tabla + '|' + b.id, tabla: b.tabla, actualizado: b.actualizado, equipo: PDU_PWA_DB.EQUIPO }))
    };

    const respuesta = await fetch(gasUrl, {
      method: 'POST',
      body: JSON.stringify({ clave: clave || '', accion: 'sincronizar', desde, tablas }),
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }
    });
    const r = await respuesta.json();
    if (!r.success) throw new Error(r.error || 'El escritor no aceptó la sincronización.');

    let aplicados = 0;
    for (const [nombre, tabla] of Object.entries(TABLAS)) {
      for (const remoto of (r.tablas[nombre] || [])) {
        const local = await PDU_PWA_DB.get(tabla, remoto.id);
        if (!local || tiempo(remoto.actualizado) > tiempo(fechaLocal(local))) {
          const { actualizado, equipo, ...resto } = remoto;
          await PDU_PWA_DB.putSinSello(tabla, { ...resto, updatedAt: actualizado });
          aplicados++;
        }
      }
    }
    for (const b of (r.tablas.Borrados || [])) {
      if (!Object.values(TABLAS).includes(b.tabla)) continue;
      const local = await PDU_PWA_DB.get(b.tabla, b.id);
      if (local && tiempo(fechaLocal(local)) < tiempo(b.actualizado)) { await PDU_PWA_DB.removeSinSello(b.tabla, b.id); aplicados++; }
    }

    PDU_PWA_DB.limpiarBorrados(inicio);
    localStorage.setItem(CLAVE_ULTIMA, inicio);
    return { enviados: Object.values(tablas).reduce((n, t) => n + t.filas.length, 0), aplicados };
  }

  return { sincronizar };
})();
