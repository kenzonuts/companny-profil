'use server';

import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { adminAktif, akhiriSesi, mulaiSesi, sudahMasuk } from '../../lib/auth';
import { catatGagal, cocokSandi, hapusCatatan, terkunci } from '../../lib/sandi.mjs';
import { DIR_FOTO, jenisFoto, NAMA_FOTO, teks, ubahKonten } from '../../lib/konten';

const SESI_BERAKHIR = { pesan: 'Sesi berakhir. Muat ulang halaman, lalu masuk lagi.' };
const tunggu = (ms) => new Promise((r) => setTimeout(r, ms));
const segarkan = () => revalidatePath('/');

// Setiap aksi di bawah memeriksa sesi sendiri: aksi server bisa dipanggil tanpa lewat tampilan.

export async function masuk(_prev, form) {
  if (!adminAktif()) return { pesan: 'Admin belum diatur. Jalankan perintah penyetelan sandi dulu.' };
  const h = await headers();
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'lokal';
  if (terkunci(`ip:${ip}`) || terkunci('semua')) {
    return { pesan: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' };
  }
  const sandi = teks(form.get('sandi'), 200);
  if (!sandi || !cocokSandi(sandi, process.env.TOREKA_SANDI)) {
    catatGagal(`ip:${ip}`, 5);
    catatGagal('semua', 30);
    await tunggu(600);
    return { pesan: 'Kata sandi salah.' };
  }
  hapusCatatan(`ip:${ip}`);
  await mulaiSesi();
  redirect('/toreka');
}

export async function keluar() {
  await akhiriSesi();
  redirect('/toreka');
}

export async function simpanPendaftaran(_prev, form) {
  if (!(await sudahMasuk())) return SESI_BERAKHIR;
  await ubahKonten((k) => {
    k.pendaftaran = {
      jadwal: teks(form.get('jadwal'), 4000).trim(),
      syarat: teks(form.get('syarat'), 4000).trim(),
      biaya: teks(form.get('biaya'), 4000).trim(),
    };
  });
  segarkan();
  return { ok: true, pesan: 'Tersimpan.' };
}

export async function simpanProfil(_prev, form) {
  if (!(await sudahMasuk())) return SESI_BERAKHIR;
  await ubahKonten((k) => {
    k.profil = teks(form.get('profil'), 6000).trim();
  });
  segarkan();
  return { ok: true, pesan: 'Tersimpan.' };
}

export async function tambahPengumuman(_prev, form) {
  if (!(await sudahMasuk())) return SESI_BERAKHIR;
  const judul = teks(form.get('judul'), 120).trim();
  const isi = teks(form.get('isi'), 4000).trim();
  if (!judul || !isi) return { pesan: 'Judul dan isi wajib diisi.' };
  try {
    await ubahKonten((k) => {
      if (k.pengumuman.length >= 100) throw new Error('penuh');
      k.pengumuman.unshift({ id: randomUUID(), judul, isi, tanggal: new Date().toISOString() });
    });
  } catch {
    return { pesan: 'Daftar penuh. Hapus pengumuman lama dulu.' };
  }
  segarkan();
  return { ok: true, pesan: 'Pengumuman diterbitkan.' };
}

export async function hapusPengumuman(form) {
  if (!(await sudahMasuk())) return;
  const id = teks(form.get('id'), 60);
  await ubahKonten((k) => {
    k.pengumuman = k.pengumuman.filter((p) => p.id !== id);
  });
  segarkan();
}

export async function unggahFoto(_prev, form) {
  if (!(await sudahMasuk())) return SESI_BERAKHIR;
  const berkas = form.get('foto');
  if (!(berkas instanceof File) || berkas.size === 0) return { pesan: 'Pilih foto dulu.' };
  if (berkas.size > 4 * 1024 * 1024) return { pesan: 'Ukuran foto maksimal 4 MB.' };
  const isi = Buffer.from(await berkas.arrayBuffer());
  const jenis = jenisFoto(isi);
  if (!jenis) return { pesan: 'Hanya foto JPG, PNG, atau WebP.' };

  const nama = `${randomUUID()}.${jenis}`;
  await mkdir(DIR_FOTO, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ DIR_FOTO, nama), isi, { flag: 'wx' });
  try {
    await ubahKonten((k) => {
      if (k.galeri.length >= 40) throw new Error('penuh');
      k.galeri.unshift({ id: randomUUID(), file: nama, keterangan: teks(form.get('keterangan'), 120).trim() });
    });
  } catch {
    await unlink(path.join(/*turbopackIgnore: true*/ DIR_FOTO, nama)).catch(() => {});
    return { pesan: 'Galeri penuh (maksimal 40 foto). Hapus foto lama dulu.' };
  }
  segarkan();
  return { ok: true, pesan: 'Foto ditambahkan.' };
}

export async function hapusFoto(form) {
  if (!(await sudahMasuk())) return;
  const id = teks(form.get('id'), 60);
  let nama = null;
  await ubahKonten((k) => {
    nama = k.galeri.find((f) => f.id === id)?.file ?? null;
    k.galeri = k.galeri.filter((f) => f.id !== id);
  });
  if (nama && NAMA_FOTO.test(nama)) await unlink(path.join(/*turbopackIgnore: true*/ DIR_FOTO, nama)).catch(() => {});
  segarkan();
}
