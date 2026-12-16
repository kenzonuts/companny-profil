import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'data');
export const DIR_FOTO = path.join(DIR, 'foto');
const FILE = path.join(DIR, 'konten.json');

export const NAMA_FOTO = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export const teks = (v, maks) => (typeof v === 'string' ? v.replace(/\u0000/g, '').slice(0, maks) : '');

// Apa pun isi berkasnya, bentuknya dirapikan dulu supaya halaman tidak rusak.
function rapikan(j) {
  const p = j?.pendaftaran ?? {};
  return {
    profil: teks(j?.profil, 6000),
    pendaftaran: { jadwal: teks(p.jadwal, 4000), syarat: teks(p.syarat, 4000), biaya: teks(p.biaya, 4000) },
    pengumuman: (Array.isArray(j?.pengumuman) ? j.pengumuman : []).slice(0, 100).map((x) => ({
      id: teks(x?.id, 60), judul: teks(x?.judul, 120), isi: teks(x?.isi, 4000), tanggal: teks(x?.tanggal, 40),
    })),
    galeri: (Array.isArray(j?.galeri) ? j.galeri : [])
      .filter((x) => NAMA_FOTO.test(x?.file ?? ''))
      .slice(0, 40)
      .map((x) => ({ id: teks(x.id, 60), file: x.file, keterangan: teks(x.keterangan, 120) })),
  };
}

export async function bacaKonten() {
  try {
    return rapikan(JSON.parse(await readFile(FILE, 'utf8')));
  } catch {
    return rapikan({});
  }
}

// Perubahan diantre satu per satu dan ditulis lewat berkas sementara agar tidak setengah jadi.
let antrean = Promise.resolve();
export function ubahKonten(ubah) {
  const hasil = antrean.then(async () => {
    const k = await bacaKonten();
    const baru = (await ubah(k)) ?? k;
    await mkdir(DIR, { recursive: true });
    const sementara = `${FILE}.${randomUUID()}.tmp`;
    await writeFile(sementara, JSON.stringify(baru, null, 2));
    await rename(sementara, FILE);
    return baru;
  });
  antrean = hasil.catch(() => {});
  return hasil;
}

// Jenis foto dikenali dari isi berkasnya, bukan dari nama atau tipe kiriman pengguna.
export function jenisFoto(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
