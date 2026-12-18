import { mkdirSync, writeFileSync } from 'node:fs';
import { convertir } from './convertir.mjs';

const f = await fetch('https://netgaming.ar/rss-xml-google-2.php', { headers: { 'User-Agent': 'netgaming-feed-chatgpt/1.0' }, signal: AbortSignal.timeout(60000) });
if (!f.ok) throw new Error('el feed respondió ' + f.status);
const csv = convertir(await f.text());
const filas = csv.split('\r\n').length - 2;
// Si falla, no se publica y queda el CSV anterior.
if (filas < 500) throw new Error('solo ' + filas + ' filas');
mkdirSync('public', { recursive: true });
writeFileSync('public/chatgpt.csv', csv);
console.log(filas + ' filas');
