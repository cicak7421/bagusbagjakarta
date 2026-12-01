// Dijalankan otomatis setelah `npm run build`: menyalin /public dan .next/static ke .next/standalone
// supaya `npm start` (node .next/standalone/server.js) bisa melayani semua file tanpa node_modules lengkap.
import { cpSync, existsSync } from 'node:fs';
const out = '.next/standalone';
if (!existsSync(out)) process.exit(0);
if (existsSync('public')) cpSync('public', `${out}/public`, { recursive: true });
cpSync('.next/static', `${out}/.next/static`, { recursive: true });
console.log('✓ public/ dan .next/static disalin ke .next/standalone');
