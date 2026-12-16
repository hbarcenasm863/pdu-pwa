// Copia la app web a www/ para empaquetarla con Capacitor. No copia pruebas ni este script.
const fs = require('fs');
const path = require('path');
const raiz = path.join(__dirname, '..');
const destino = path.join(raiz, 'www');
const incluir = ['index.html', 'manifest.json', 'icon.svg', 'sw.js', 'css', 'js'];
fs.rmSync(destino, { recursive: true, force: true });
fs.mkdirSync(destino, { recursive: true });
const copiar = (origen, dest) => {
  const st = fs.statSync(origen);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const f of fs.readdirSync(origen)) copiar(path.join(origen, f), path.join(dest, f));
  } else {
    fs.copyFileSync(origen, dest);
  }
};
for (const f of incluir) copiar(path.join(raiz, f), path.join(destino, f));
console.log('www/ listo');
