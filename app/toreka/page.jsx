import { adminAktif, sudahMasuk } from '../../lib/auth';
import { bacaKonten } from '../../lib/konten';
import { Bentuk, TombolHapus } from '../../components/toreka/Forms';
import {
  hapusFoto, hapusPengumuman, keluar, masuk, simpanPendaftaran, simpanProfil, tambahPengumuman, unggahFoto,
} from './actions';
import './toreka.css';

export const metadata = { title: 'Admin | Politeknik Kesdam VI Banjarmasin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const tanggal = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' });

export default async function Page() {
  if (!adminAktif()) {
    return (
      <main className="admin kecil">
        <h1>Admin belum diatur</h1>
        <p>Jalankan perintah ini di folder proyek untuk membuat kata sandi, lalu mulai ulang server:</p>
        <pre>npm run sandi</pre>
      </main>
    );
  }

  if (!(await sudahMasuk())) {
    return (
      <main className="admin kecil">
        <h1>Masuk admin</h1>
        <Bentuk aksi={masuk} tombol="Masuk" sibuk="Memeriksa...">
          <label htmlFor="sandi">Kata sandi</label>
          <input id="sandi" name="sandi" type="password" autoComplete="current-password" required maxLength={200} />
        </Bentuk>
      </main>
    );
  }

  const k = await bacaKonten();
  const versi = JSON.stringify([k.pendaftaran, k.profil]);

  return (
    <main className="admin">
      <header>
        <h1>Admin Politeknik Kesdam VI Banjarmasin</h1>
        <div>
          <a href="/" target="_blank" rel="noopener">Lihat beranda</a>
          <form action={keluar}><button type="submit" className="kedua">Keluar</button></form>
        </div>
      </header>
      <p className="catatan">Perubahan tampil di beranda segera setelah disimpan.</p>

      <section aria-labelledby="h-pengumuman">
        <h2 id="h-pengumuman">Pengumuman</h2>
        <Bentuk aksi={tambahPengumuman} tombol="Terbitkan" sibuk="Menerbitkan...">
          <label htmlFor="judul">Judul</label>
          <input id="judul" name="judul" maxLength={120} required />
          <label htmlFor="isi">Isi</label>
          <textarea id="isi" name="isi" rows={5} maxLength={4000} required />
        </Bentuk>
        {k.pengumuman.length === 0 ? (
          <p className="kosong">Belum ada pengumuman. Bagian ini tidak tampil di beranda sampai ada yang diterbitkan.</p>
        ) : (
          <ul className="daftar">
            {k.pengumuman.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.judul}</strong>
                  <span>{tanggal(p.tanggal)}</span>
                </div>
                <form action={hapusPengumuman}>
                  <input type="hidden" name="id" value={p.id} />
                  <TombolHapus tanya="Hapus pengumuman ini?" />
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="h-daftar">
        <h2 id="h-daftar">Informasi pendaftaran</h2>
        <p className="catatan">Kolom yang dikosongkan tidak ditampilkan di beranda.</p>
        <Bentuk aksi={simpanPendaftaran} tombol="Simpan">
          <div key={versi}>
          <label htmlFor="jadwal">Jadwal</label>
          <textarea id="jadwal" name="jadwal" rows={4} maxLength={4000} defaultValue={k.pendaftaran.jadwal} />
          <label htmlFor="syarat">Syarat</label>
          <textarea id="syarat" name="syarat" rows={6} maxLength={4000} defaultValue={k.pendaftaran.syarat} />
          <label htmlFor="biaya">Biaya</label>
          <textarea id="biaya" name="biaya" rows={4} maxLength={4000} defaultValue={k.pendaftaran.biaya} />
          </div>
        </Bentuk>
      </section>

      <section aria-labelledby="h-profil">
        <h2 id="h-profil">Profil kampus</h2>
        <p className="catatan">Pisahkan paragraf dengan satu baris kosong. Jika dikosongkan, beranda memakai teks bawaan.</p>
        <Bentuk aksi={simpanProfil} tombol="Simpan">
          <div key={versi}>
          <label htmlFor="profil">Teks profil</label>
          <textarea id="profil" name="profil" rows={8} maxLength={6000} defaultValue={k.profil} />
          </div>
        </Bentuk>
      </section>

      <section aria-labelledby="h-galeri">
        <h2 id="h-galeri">Galeri foto</h2>
        <p className="catatan">Format JPG, PNG, atau WebP, maksimal 4 MB per foto.</p>
        <Bentuk aksi={unggahFoto} tombol="Unggah" sibuk="Mengunggah...">
          <label htmlFor="foto">Foto</label>
          <input id="foto" name="foto" type="file" accept="image/jpeg,image/png,image/webp" required />
          <label htmlFor="keterangan">Keterangan (boleh dikosongkan)</label>
          <input id="keterangan" name="keterangan" maxLength={120} />
        </Bentuk>
        {k.galeri.length === 0 ? (
          <p className="kosong">Belum ada foto. Bagian galeri tidak tampil di beranda sampai ada foto.</p>
        ) : (
          <ul className="foto">
            {k.galeri.map((f) => (
              <li key={f.id}>
                <img src={`/media/${f.file}`} alt={f.keterangan || 'Foto kampus'} loading="lazy" />
                <span>{f.keterangan || 'Tanpa keterangan'}</span>
                <form action={hapusFoto}>
                  <input type="hidden" name="id" value={f.id} />
                  <TombolHapus tanya="Hapus foto ini?" />
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
