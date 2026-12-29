// Crea la contraseña del panel. Uso: npm run clave
// La contraseña no se guarda en ningún lado: solo se imprime el valor cifrado que va en Vercel.
import { createInterface } from 'node:readline';
import { crearHash } from '../lib/admin/acceso.js';

const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
const preguntar = (texto) => new Promise((ok) => {
  rl.question(texto, (r) => { process.stdout.write('\n'); ok(r); });
  rl._writeToOutput = () => {}; // no mostrar lo que se escribe
});
const a = await preguntar('Contraseña nueva (mínimo 12 caracteres; no se verá al escribir): ');
rl._writeToOutput = (s) => process.stdout.write(s);
if (a.length < 12) { console.error('Muy corta: use al menos 12 caracteres.'); process.exit(1); }
const b = await preguntar('Escríbala otra vez: ');
rl.close();
if (a !== b) { console.error('No coinciden. Intente de nuevo.'); process.exit(1); }
console.log('Copie este valor en Vercel como ADMIN_CLAVE_HASH:\n');
console.log(crearHash(a));
