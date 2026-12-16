# pdu-pwa

Captura de **notas** y **asistencia** para el Planificador Docente Universal (PDU).
Es la versión para el celular de la app de escritorio: funciona sin conexión y, al volver la red, envía lo capturado a la hoja de Google del docente.

## Qué hace y qué no hace

- **Hace:** captura notas por actividad y asistencia diaria, para el curso y periodo que tengas activos.
- **No hace:** configuración. Cursos, periodos, estudiantes, actividades, pesos, escalas y el Excel se manejan solo en la **app de escritorio**. El celular descarga esos datos.

## Cómo se usa

1. En la app de escritorio, configura la URL y la clave de escritura del Apps Script escritor, y pulsa **Sincronizar ahora**.
2. En el escritorio pulsa **Mostrar QR para el celular** (requiere la dirección de esta PWA configurada). Escanea el QR con la cámara del celular y confirma la URL. Luego escribe la **clave de escritura** y tu **PIN** en **Ajustes** y pulsa **Guardar**.
3. Pulsa **Sincronizar ahora**. Trae cursos, periodos, estudiantes y actividades.
4. Captura en **Notas** o **Asistencia**. Cada cambio se guarda en el celular de inmediato.
5. Sincroniza para enviarlo. Los cambios pendientes se envían también al volver la conexión.

## Privacidad y seguridad

- Esta página no tiene datos ni claves. Todo lo del docente se guarda **solo en su celular** (navegador) y en **su propia hoja de Google**.
- La URL del escritor y la clave se guardan en el navegador del celular. Usa un celular de confianza.
- Si pierdes el celular, cambia la clave de escritura en el Apps Script para cerrarle el paso.
- Los datos de estudiantes son de menores de edad: no los compartas ni hagas capturas públicas.

## Hospedaje

Este repositorio es público, así que puede publicarse con GitHub Pages sin costo (Settings → Pages → Deploy from a branch → `main` / root). También sirve en Netlify o Cloudflare Pages.

## Desarrollo

```bash
npm test   # pruebas de las reglas de captura
```

Estructura:

- `index.html`, `css/app.css`: interfaz.
- `js/captura_core.js`: reglas de captura (notas, NP, asistencia, truncado).
- `js/db.js`: almacenamiento local (IndexedDB) con fecha y equipo.
- `js/sync.js`: sincronización con el escritor (mismo protocolo que el escritorio).
- `sw.js`, `manifest.json`: funcionamiento sin conexión e instalación en el celular.

Este proyecto no tiene relación con ninguna institución educativa.
