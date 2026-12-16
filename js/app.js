/** Interfaz de captura (PWA). Solo notas y asistencia; la configuración vive en el escritorio. */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CLAVE_CFG = 'pdu_pwa_config';

  // La clave de escritura nunca se guarda en claro: solo cifrada (PIN) y en memoria mientras la app está abierta.
  let claveEnMemoria = null;
  const cfg = () => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem(CLAVE_CFG) || '{}'); } catch (e) { c = {}; }
    if (c.clave) { // migración: quita la clave en claro de versiones anteriores
      claveEnMemoria = c.clave;
      delete c.clave;
      localStorage.setItem(CLAVE_CFG, JSON.stringify(c));
    }
    return c;
  };
  const guardarCfg = (c) => localStorage.setItem(CLAVE_CFG, JSON.stringify(c));
  const aviso = (msg) => { const a = $('aviso'); a.textContent = msg; a.classList.remove('oculta'); clearTimeout(aviso._t); aviso._t = setTimeout(() => a.classList.add('oculta'), 2200); };
  const hoyIso = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const porOrden = (a, b) => String(a).localeCompare(String(b), 'es');

  // ---------- pestañas ----------
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('activa', x === b));
    ['notas', 'asistencia', 'ajustes'].forEach(t => $('tab-' + t).classList.toggle('oculta', b.dataset.tab !== t));
    if (b.dataset.tab === 'notas') pintarNotas();
    if (b.dataset.tab === 'asistencia') pintarAsistencia();
    if (b.dataset.tab === 'ajustes') pintarAjustes();
  }));

  // ---------- datos ----------
  async function cursosActivos() {
    return (await PDU_PWA_DB.getAll('courses')).filter(c => c.status !== 'archived').sort((a, b) => porOrden(a.name, b.name));
  }
  async function periodosDe(yearId) {
    return (await PDU_PWA_DB.getAll('periods')).filter(p => p.yearId === yearId).sort((a, b) => (a.order || 0) - (b.order || 0));
  }
  async function estudiantesDe(courseId) {
    return (await PDU_PWA_DB.getAll('students')).filter(s => s.courseId === courseId && s.status === 'active')
      .sort((a, b) => porOrden(a.lastName, b.lastName) || porOrden(a.firstName, b.firstName));
  }

  function poblar(select, opciones, valorActual) {
    select.innerHTML = opciones.map(o => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('');
    if (valorActual && opciones.some(o => o.value === valorActual)) select.value = valorActual;
  }

  async function cargarCursos(selCurso, selPeriodo, recordar) {
    const cursos = await cursosActivos();
    const prev = recordar.curso;
    poblar(selCurso, cursos.map(c => ({ value: c.id, label: (c.code ? c.code + ' · ' : '') + c.name })), prev);
    const curso = cursos.find(c => c.id === selCurso.value);
    const periodos = curso ? await periodosDe(curso.yearId) : [];
    poblar(selPeriodo, periodos.map(p => ({ value: p.id, label: p.name })), recordar.periodo);
    recordar.curso = selCurso.value; recordar.periodo = selPeriodo.value;
    return { curso, periodo: periodos.find(p => p.id === selPeriodo.value) };
  }

  // ---------- notas ----------
  const recNotas = {};
  async function pintarNotas() {
    const { curso, periodo } = await cargarCursos($('notasCurso'), $('notasPeriodo'), recNotas);
    const selAct = $('notasActividad');
    if (!curso || !periodo) { selAct.innerHTML = ''; $('notasLista').innerHTML = '<p class="ayuda">Sincroniza para traer cursos y periodos desde el escritorio.</p>'; return; }

    const actividades = (await PDU_PWA_DB.getAll('evaluations'))
      .filter(e => e.courseId === curso.id && e.periodId === periodo.id && e.status !== 'archived' && !e.isRecovery)
      .sort((a, b) => porOrden(a.name, b.name));
    poblar(selAct, actividades.map(a => ({ value: a.id, label: a.name + ' (máx ' + (a.maxScore ?? 5) + ')' })), recNotas.actividad);
    recNotas.actividad = selAct.value;
    const act = actividades.find(a => a.id === selAct.value);
    if (!act) { $('notasLista').innerHTML = '<p class="ayuda">No hay actividades en este periodo.</p>'; return; }

    const estudiantes = await estudiantesDe(curso.id);
    const notas = await PDU_PWA_DB.getAll('grades');
    const porEst = new Map(notas.filter(g => g.evaluationId === act.id).map(g => [g.studentId, g]));
    $('notasLista').innerHTML = `<table>${estudiantes.map(st => {
      const g = porEst.get(st.id);
      const valor = !g ? '' : (g.status === 'np' ? 'NP' : (g.score ?? ''));
      const clase = !g || g.status !== 'graded' ? '' : (Number(g.score) >= 3 ? 'alto' : 'bajo');
      return `<tr><td>${esc(st.code)}</td><td>${esc(st.lastName)} ${esc(st.firstName)}</td>
        <td><input class="nota ${clase}" inputmode="decimal" data-est="${esc(st.id)}" value="${esc(valor)}"></td></tr>`;
    }).join('')}</table>`;
    $('notasLista').querySelectorAll('input.nota').forEach(inp => inp.addEventListener('change', () => guardarNota(inp, act)));
  }

  async function guardarNota(inp, act) {
    const valor = PDU_CAPTURA.valorarNota(inp.value, act.maxScore ?? 5);
    if (valor.accion === 'error') { aviso(valor.mensaje); inp.value = ''; return; }
    const estudianteId = inp.dataset.est;
    const existentes = (await PDU_PWA_DB.getAll('grades')).filter(g => g.evaluationId === act.id && g.studentId === estudianteId);
    const curso = (await PDU_PWA_DB.getAll('courses')).find(c => c.id === act.courseId);
    if (valor.accion === 'borrar') {
      for (const g of existentes) await PDU_PWA_DB.remove('grades', g.id);
      inp.value = ''; inp.className = 'nota'; aviso('Nota borrada'); return;
    }
    const id = existentes[0]?.id;
    await PDU_PWA_DB.put('grades', {
      id, yearId: curso?.yearId, courseId: act.courseId, periodId: act.periodId, evaluationId: act.id, studentId: estudianteId,
      status: valor.status, score: valor.score, gradedAt: new Date().toISOString()
    });
    inp.value = valor.status === 'np' ? 'NP' : valor.score;
    inp.className = 'nota ' + (valor.status === 'graded' ? (valor.score >= 3 ? 'alto' : 'bajo') : '');
    aviso('Guardado en el celular. Sincroniza para enviarlo.');
  }

  // ---------- asistencia ----------
  const recAsis = {};
  async function pintarAsistencia() {
    if (!$('asisFecha').value) $('asisFecha').value = hoyIso();
    const { curso, periodo } = await cargarCursos($('asisCurso'), $('asisPeriodo'), recAsis);
    if (!curso || !periodo) { $('asisLista').innerHTML = '<p class="ayuda">Sincroniza para traer cursos y periodos.</p>'; return; }
    const fecha = $('asisFecha').value;
    const sesion = (await PDU_PWA_DB.getAll('attendanceSessions')).find(s => s.courseId === curso.id && s.periodId === periodo.id && s.date === fecha);
    const registros = sesion ? (await PDU_PWA_DB.getAll('attendanceRecords')).filter(r => r.sessionId === sesion.id) : [];
    const porEst = new Map(registros.map(r => [r.studentId, r.status]));
    const estudiantes = await estudiantesDe(curso.id);
    $('asisLista').innerHTML = `<table>${estudiantes.map(st => {
      const actual = porEst.get(st.id);
      const botones = ['P', 'A', 'T', 'J', 'E'].map(letra => {
        const estado = PDU_CAPTURA.estadoAsistencia(letra);
        return `<button data-est="${esc(st.id)}" data-letra="${letra}" class="${actual === estado ? 'on' : ''}">${letra}</button>`;
      }).join('');
      return `<tr><td>${esc(st.lastName)} ${esc(st.firstName)}</td><td><div class="botones">${botones}</div></td></tr>`;
    }).join('')}</table>`;
    $('asisLista').querySelectorAll('button[data-letra]').forEach(b => b.addEventListener('click', () => marcarAsistencia(b.dataset.est, b.dataset.letra, curso, periodo, fecha)));
  }

  async function marcarAsistencia(estudianteId, letra, curso, periodo, fecha) {
    const estado = PDU_CAPTURA.estadoAsistencia(letra);
    if (!estado) return;
    let sesion = (await PDU_PWA_DB.getAll('attendanceSessions')).find(s => s.courseId === curso.id && s.periodId === periodo.id && s.date === fecha);
    if (!sesion) sesion = await PDU_PWA_DB.put('attendanceSessions', { yearId: curso.yearId, courseId: curso.id, periodId: periodo.id, date: fecha, status: 'completed' });
    const existente = (await PDU_PWA_DB.getAll('attendanceRecords')).find(r => r.sessionId === sesion.id && r.studentId === estudianteId);
    await PDU_PWA_DB.put('attendanceRecords', { id: existente?.id, sessionId: sesion.id, studentId: estudianteId, status: estado });
    pintarAsistencia();
  }

  // ---------- ajustes y sincronización ----------
  async function pintarAjustes() {
    const c = cfg();
    $('cfgUrl').value = c.gasUrl || '';
    $('cfgClave').value = '';
    $('cfgInfo').dataset.bloqueada = (c.claveCifrada && !claveEnMemoria) ? '1' : '';
    const ultima = localStorage.getItem('pdu_pwa_ultima_sync');
    const pendientes = await contarPendientes();
    $('cfgInfo').textContent = (ultima ? 'Última sincronización: ' + new Date(ultima).toLocaleString('es-CO') : 'Aún no has sincronizado.') + ' · Cambios pendientes: ' + pendientes;
  }

  async function contarPendientes() {
    const desde = Date.parse(localStorage.getItem('pdu_pwa_ultima_sync') || '') || 0;
    let n = PDU_PWA_DB.borradosPendientes().length;
    for (const t of PDU_PWA_SYNC_TABLAS) {
      n += (await PDU_PWA_DB.getAll(t)).filter(r => (Date.parse(r.updatedAt || '') || 0) > desde).length;
    }
    return n;
  }
  const PDU_PWA_SYNC_TABLAS = PDU_PWA_DB.TABLAS;

  $('cfgGuardar').addEventListener('click', async () => {
    const c = cfg();
    const nueva = $('cfgClave').value;
    const url = $('cfgUrl').value.trim();
    try {
      if (nueva) {
        const pin = $('cfgPin').value;
        c.claveCifrada = await PDU_CLAVE.cifrar(nueva, pin);
        claveEnMemoria = nueva;
        $('cfgPin').value = '';
      }
      c.gasUrl = url;
      guardarCfg(c);
      aviso('Configuración guardada');
    } catch (err) {
      aviso(err.message);
    }
  });

  $('cfgDesbloquear').addEventListener('click', async () => {
    const c = cfg();
    try {
      claveEnMemoria = await PDU_CLAVE.descifrar(c.claveCifrada, $('cfgDesbloqueoPin').value);
      $('cfgDesbloqueoPin').value = '';
      aviso('Clave desbloqueada');
      pintarAjustes();
    } catch (err) {
      aviso(err.message);
    }
  });

  $('cfgSincronizar').addEventListener('click', sincronizar);

  async function sincronizar() {
    const c = cfg();
    if (!c.gasUrl) return aviso('Escribe la URL del escritor en Ajustes');
    if (c.claveCifrada && !claveEnMemoria) return aviso('Desbloquea la clave con tu PIN en Ajustes');
    if (!navigator.onLine) return aviso('Sin conexión: los cambios se quedan en el celular');
    $('estado').textContent = 'sincronizando…';
    try {
      const r = await PDU_PWA_SYNC.sincronizar({ gasUrl: c.gasUrl, clave: claveEnMemoria || '' });
      $('estado').textContent = `enviados ${r.enviados} · recibidos ${r.aplicados}`;
      aviso(r.aplicados ? `Sincronizado: ${r.aplicados} cambios del escritorio` : 'Sincronizado');
      pintarAjustes();
    } catch (err) {
      $('estado').textContent = '';
      aviso(err.message === 'auth' ? 'Clave de escritura incorrecta' : 'No se pudo sincronizar: ' + err.message);
    }
  }

  // Al abrir: mostrar lo guardado y sincronizar si hay conexión.
  $('notasCurso').addEventListener('change', () => { recNotas.curso = $('notasCurso').value; recNotas.periodo = null; recNotas.actividad = null; pintarNotas(); });
  $('notasPeriodo').addEventListener('change', () => { recNotas.periodo = $('notasPeriodo').value; recNotas.actividad = null; pintarNotas(); });
  $('notasActividad').addEventListener('change', () => { recNotas.actividad = $('notasActividad').value; pintarNotas(); });
  $('asisCurso').addEventListener('change', () => { recAsis.curso = $('asisCurso').value; recAsis.periodo = null; pintarAsistencia(); });
  $('asisPeriodo').addEventListener('change', () => { recAsis.periodo = $('asisPeriodo').value; pintarAsistencia(); });
  $('asisFecha').addEventListener('change', pintarAsistencia);

  // Enlace del QR del escritorio: #cfg=<URL> en el navegador, o pdu://configurar?cfg=<URL> en la app Android.
  function aplicarConfigQr(enlace) {
    const url = PDU_CONFIG_QR.leerDeEnlace(enlace);
    if (!url) return;
    if (!window.confirm('¿Guardar esta URL del escritor en este celular?\n\n' + url)) return;
    const c = cfg();
    c.gasUrl = url;
    guardarCfg(c);
    aviso('URL guardada. Ahora escribe la clave y tu PIN en Ajustes.');
    document.querySelector('.tab[data-tab="ajustes"]').click();
  }
  if (location.hash.startsWith('#cfg=')) {
    const enlace = location.href;
    history.replaceState(null, '', location.pathname + location.search);
    aplicarConfigQr(enlace);
  }
  // En la app Android, el sistema entrega el enlace pdu:// a la app (plugin @capacitor/app).
  const appPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (appPlugin) appPlugin.addListener('appUrlOpen', (ev) => aplicarConfigQr(ev.url));

  pintarNotas();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  window.addEventListener('online', () => { if (cfg().gasUrl && claveEnMemoria) sincronizar(); });
  if (cfg().gasUrl && claveEnMemoria && navigator.onLine) sincronizar();
})();
