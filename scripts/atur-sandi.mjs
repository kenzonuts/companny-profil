// Menyetel kata sandi admin. Sandi diketik tanpa tampil di layar dan tidak pernah disimpan,
// hanya hash-nya yang ditulis ke .env.local.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { buatHash } from '../lib/sandi.mjs';

function tanyaSandi(pertanyaan) {
  return new Promise((selesai) => {
    process.stdout.write(pertanyaan);
    const masuk = process.stdin;
    masuk.setRawMode?.(true);
    masuk.resume();
    masuk.setEncoding('utf8');
    let isi = '';
    const baca = (potongan) => {
      for (const c of potongan) {
        if (c === '\r' || c === '\n' || c === '\u0004') {
          masuk.setRawMode?.(false);
          masuk.pause();
          masuk.off('data', baca);
          process.stdout.write('\n');
          return selesai(isi);
        }
        if (c === '\u0003') process.exit(1);
        if (c === '\u007f' || c === '\b') isi = isi.slice(0, -1);
        else isi += c;
      }
    };
    masuk.on('data', baca);
  });
}

const sandi = await tanyaSandi('Kata sandi baru (minimal 12 karakter): ');
if (sandi.length < 12) {
  console.error('Terlalu pendek. Gunakan minimal 12 karakter.');
  process.exit(1);
}
if (sandi !== (await tanyaSandi('Ulangi kata sandi: '))) {
  console.error('Kedua isian tidak sama.');
  process.exit(1);
}

const berkas = '.env.local';
const baris = existsSync(berkas) ? readFileSync(berkas, 'utf8').split(/\r?\n/).filter(Boolean) : [];
const ambil = (nama) => baris.find((b) => b.startsWith(`${nama}=`));
const lain = baris.filter((b) => !b.startsWith('TOREKA_SANDI=') && !b.startsWith('TOREKA_RAHASIA='));
lain.push(`TOREKA_SANDI=${buatHash(sandi)}`);
lain.push(ambil('TOREKA_RAHASIA') ?? `TOREKA_RAHASIA=${randomBytes(36).toString('base64url')}`);
writeFileSync(berkas, `${lain.join('\n')}\n`);

console.log('Selesai. Sandi admin tersimpan di .env.local (berupa hash, bukan sandi asli).');
console.log('Mulai ulang server agar berlaku. Di hosting, salin dua baris TOREKA_ itu ke pengaturan lingkungan.');
