// Añade el enlace pdu://configurar a la actividad principal, para que el QR abra la app.
const fs = require('fs');
const path = require('path');
const archivo = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
let xml = fs.readFileSync(archivo, 'utf8');
if (!xml.includes('android:scheme="pdu"')) {
  const filtro = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="pdu" android:host="configurar" />
            </intent-filter>`;
  xml = xml.replace(/(<activity[^>]*android:name="\.MainActivity"[^>]*>)/, '$1' + filtro);
  fs.writeFileSync(archivo, xml, 'utf8');
}
const ok = xml.includes('android:scheme="pdu"');
console.log(ok ? 'Enlace pdu:// añadido' : 'ERROR: no se encontró MainActivity');
if (!ok) process.exit(1);
