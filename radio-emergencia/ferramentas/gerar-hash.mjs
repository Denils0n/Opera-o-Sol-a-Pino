// Gera o hash de uma chave mestra para colar em CHAVES no script.js.
// Uso: node ferramentas/gerar-hash.mjs <numero> "<valor>"
import { pbkdf2Sync } from 'node:crypto';

const [numero, ...partes] = process.argv.slice(2);
const valor = partes.join(' ').trim().replace(/^0x/i, '').toUpperCase();

if (!['1', '2', '3'].includes(numero) || !valor) {
  console.error('Uso: node ferramentas/gerar-hash.mjs <1|2|3> "<valor>"');
  process.exit(1);
}

const sal = `sol-a-pino:chave-${numero}`;
const hash = pbkdf2Sync(valor, sal, 150000, 32, 'sha256').toString('hex');
console.log(`${numero}: { ..., sal: '${sal}', hash: '${hash}' },`);
