// Sandi dan sesi admin. Hanya memakai modul bawaan Node, tanpa paket tambahan.
// Pemisah memakai ":" karena "$" ikut diubah oleh pembaca berkas .env.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function buatHash(sandi) {
  const garam = randomBytes(16);
  const hash = scryptSync(sandi, garam, 64);
  return `scrypt:${garam.toString('base64url')}:${hash.toString('base64url')}`;
}

export function cocokSandi(sandi, tersimpan) {
  const [skema, garam, hash] = String(tersimpan ?? '').split(':');
  if (skema !== 'scrypt' || !garam || !hash) return false;
  const harapan = Buffer.from(hash, 'base64url');
  const hasil = scryptSync(sandi, Buffer.from(garam, 'base64url'), harapan.length);
  return timingSafeEqual(hasil, harapan);
}

export const MASA_SESI = 8 * 60 * 60;

// Kunci tanda tangan memuat hash sandi, jadi mengganti sandi langsung mengakhiri semua sesi lama.
function tanda(isi, rahasia, hash) {
  return createHmac('sha256', `${rahasia}|${hash}`).update(isi).digest('base64url');
}

export function buatToken(rahasia, hash) {
  const isi = `${Math.floor(Date.now() / 1000) + MASA_SESI}.${randomBytes(9).toString('base64url')}`;
  return `${isi}.${tanda(isi, rahasia, hash)}`;
}

export function tokenSah(token, rahasia, hash) {
  const bagian = String(token ?? '').split('.');
  if (bagian.length !== 3) return false;
  const a = Buffer.from(tanda(`${bagian[0]}.${bagian[1]}`, rahasia, hash));
  const b = Buffer.from(bagian[2]);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  return Number(bagian[0]) > Date.now() / 1000;
}

// Pembatas percobaan login: dihitung per alamat dan secara keseluruhan.
const gagal = new Map();

export function terkunci(kunci) {
  const g = gagal.get(kunci);
  return Boolean(g && g.sampai > Date.now());
}

export function catatGagal(kunci, batas) {
  if (gagal.size > 2000) gagal.clear();
  const g = gagal.get(kunci) ?? { n: 0, sampai: 0 };
  g.n += 1;
  if (g.n >= batas) {
    g.n = 0;
    g.sampai = Date.now() + 15 * 60 * 1000;
  }
  gagal.set(kunci, g);
}

export function hapusCatatan(kunci) {
  gagal.delete(kunci);
}
