import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { DIR_FOTO, NAMA_FOTO } from '../../../lib/konten';

const JENIS = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

// Foto unggahan disajikan lewat sini. Nama dibatasi ketat supaya tidak bisa menunjuk berkas lain.
export async function GET(_req, { params }) {
  const { nama } = await params;
  if (!NAMA_FOTO.test(nama)) return new Response('Tidak ditemukan', { status: 404 });
  try {
    const isi = await readFile(path.join(/*turbopackIgnore: true*/ DIR_FOTO, nama));
    return new Response(isi, {
      headers: {
        'Content-Type': JENIS[nama.split('.').pop()],
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('Tidak ditemukan', { status: 404 });
  }
}
