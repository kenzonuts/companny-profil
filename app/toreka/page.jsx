import Link from 'next/link';
import { adminAktif, sudahMasuk } from '../../lib/auth';
import { bacaKonten } from '../../lib/konten';
import { Bentuk, TombolHapus } from '../../components/toreka/Forms';
import { Cari } from '../../components/toreka/Alat';
import {
  hapusFoto, hapusPengumuman, keluar, masuk, simpanPendaftaran, simpanProfil, tambahPengumuman, unggahFoto,
} from './actions';
import './toreka.css';

export const metadata = { title: 'Admin | Politeknik Kesdam VI Banjarmasin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

// [judul, penjelasan]
const BAGIAN = {
  ringkasan: ['Ringkasan', 'Berikut ringkasan kondisi isi beranda saat ini.'],
  pengumuman: ['Pengumuman', 'Berita dan pemberitahuan untuk calon mahasiswa. Yang terbaru tampil paling atas di beranda.'],
  pendaftaran: ['Informasi Pendaftaran', 'Jadwal, syarat, dan biaya. Kolom yang dikosongkan tidak tampil di beranda.'],
  profil: ['Profil Kampus', 'Teks pengantar di beranda. Jika dikosongkan, beranda memakai teks bawaan.'],
  galeri: ['Galeri Foto', 'Foto kegiatan dan fasilitas kampus. Format JPG, PNG, atau WebP, maksimal 4 MB per foto.'],
};
const alamat = (id) => (id === 'ringkasan' ? '/toreka' : `/toreka?bagian=${id}`);

const zona = { timeZone: 'Asia/Makassar' };
const tanggal = (iso) => new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', ...zona });

function Gerbang({ children }) {
  return (
    <main className="masuk">
      <div className="kartu">
        <img src="/logo.png" width="250" height="58" alt="Politeknik Kesdam VI Banjarmasin" />
        {children}
      </div>
    </main>
  );
}

function Kartu({ judul, catatan, children }) {
  return (
    <section className="kartu" aria-label={judul}>
      {judul && <h2>{judul}</h2>}
      {catatan && <p className="catatan">{catatan}</p>}
      {children}
    </section>
  );
}

function Ringkasan({ k }) {
  const terisi = Object.values(k.pendaftaran).filter(Boolean).length;
  // [bagian, nama, keadaan, sudah lengkap?, tindakan]
  const baris = [
    ['pengumuman', 'Pengumuman', k.pengumuman.length ? `${k.pengumuman.length} terbit` : 'Belum ada', k.pengumuman.length > 0, 'Kelola'],
    ['pendaftaran', 'Informasi pendaftaran', `${terisi} dari 3 kolom terisi`, terisi === 3, 'Ubah'],
    ['profil', 'Profil kampus', k.profil ? 'Teks sendiri' : 'Memakai teks bawaan', Boolean(k.profil), 'Ubah'],
    ['galeri', 'Galeri foto', k.galeri.length ? `${k.galeri.length} foto` : 'Belum ada foto', k.galeri.length > 0, 'Kelola'],
  ];
  return (
    <>
      <section className="kartu" aria-label="Isi beranda">
        <h2>Isi beranda</h2>
        <ul className="status">
          {baris.map(([id, nama, keadaan, lengkap, aksi]) => (
            <li key={id}>
              <span className="nm">{nama}</span>
              <span className={lengkap ? 'lengkap' : 'kurang'}>{keadaan}</span>
              <Link href={alamat(id)}>{aksi}</Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="kartu" aria-label="Pengumuman terbaru">
        <h2>Pengumuman terbaru</h2>
        {k.pengumuman.length === 0 ? (
          <p className="kosong">Belum ada pengumuman. <Link href={alamat('pengumuman')}>Tulis pengumuman pertama</Link>.</p>
        ) : (
          <ul className="garis">
            {k.pengumuman.slice(0, 3).map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.judul}</strong>
                  <span>{tanggal(p.tanggal)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Pengumuman({ k }) {
  return (
    <div className="dua">
      <Kartu judul="Pengumuman Baru">
        <Bentuk aksi={tambahPengumuman} tombol="Terbitkan" sibuk="Menerbitkan...">
          <label htmlFor="judul">Judul</label>
          <input id="judul" name="judul" maxLength={120} required />
          <label htmlFor="isi">Isi</label>
          <textarea id="isi" name="isi" rows={7} maxLength={4000} required />
        </Bentuk>
      </Kartu>
      <Kartu judul={`Sudah Terbit (${k.pengumuman.length})`}>
        {k.pengumuman.length === 0 ? (
          <p className="kosong">Belum ada pengumuman. Bagian ini tidak tampil di beranda sampai ada yang diterbitkan.</p>
        ) : (
          <ul className="garis">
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
      </Kartu>
    </div>
  );
}

function Pendaftaran({ k }) {
  const versi = JSON.stringify(k.pendaftaran);
  return (
    <Kartu>
      <Bentuk aksi={simpanPendaftaran} tombol="Simpan">
        <div key={versi} className="kolom">
          <div>
            <label htmlFor="jadwal">Jadwal</label>
            <textarea id="jadwal" name="jadwal" rows={5} maxLength={4000} defaultValue={k.pendaftaran.jadwal} />
          </div>
          <div>
            <label htmlFor="biaya">Biaya</label>
            <textarea id="biaya" name="biaya" rows={5} maxLength={4000} defaultValue={k.pendaftaran.biaya} />
          </div>
          <div className="lebar">
            <label htmlFor="syarat">Syarat</label>
            <textarea id="syarat" name="syarat" rows={8} maxLength={4000} defaultValue={k.pendaftaran.syarat} />
          </div>
        </div>
      </Bentuk>
    </Kartu>
  );
}

function Profil({ k }) {
  return (
    <Kartu catatan="Pisahkan paragraf dengan satu baris kosong.">
      <Bentuk aksi={simpanProfil} tombol="Simpan">
        <div key={k.profil}>
          <label htmlFor="profil">Teks Profil</label>
          <textarea id="profil" name="profil" rows={12} maxLength={6000} defaultValue={k.profil} />
        </div>
      </Bentuk>
    </Kartu>
  );
}

function Galeri({ k }) {
  return (
    <>
      <Kartu judul="Tambah Foto">
        <Bentuk aksi={unggahFoto} tombol="Unggah" sibuk="Mengunggah...">
          <div className="kolom">
            <div>
              <label htmlFor="foto">Foto</label>
              <input id="foto" name="foto" type="file" accept="image/jpeg,image/png,image/webp" required />
            </div>
            <div>
              <label htmlFor="keterangan">Keterangan (boleh dikosongkan)</label>
              <input id="keterangan" name="keterangan" maxLength={120} />
            </div>
          </div>
        </Bentuk>
      </Kartu>
      <Kartu judul={`Foto di Galeri (${k.galeri.length})`}>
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
      </Kartu>
    </>
  );
}

export default async function Page({ searchParams }) {
  if (!adminAktif()) {
    return (
      <Gerbang>
        <h1>Admin belum diatur</h1>
        <p className="catatan">Jalankan perintah ini di folder proyek untuk membuat kata sandi, lalu mulai ulang server:</p>
        <pre>npm run sandi</pre>
      </Gerbang>
    );
  }

  if (!(await sudahMasuk())) {
    return (
      <Gerbang>
        <h1>Masuk Admin</h1>
        <Bentuk aksi={masuk} tombol="Masuk" sibuk="Memeriksa...">
          <label htmlFor="sandi">Kata sandi</label>
          <input id="sandi" name="sandi" type="password" autoComplete="current-password" required maxLength={200} />
        </Bentuk>
      </Gerbang>
    );
  }

  const { bagian: diminta } = await searchParams;
  const aktif = Object.hasOwn(BAGIAN, diminta) ? diminta : 'ringkasan';
  const k = await bacaKonten();
  const lencana = { pengumuman: k.pengumuman.length, galeri: k.galeri.length };
  const Isi = { ringkasan: Ringkasan, pengumuman: Pengumuman, pendaftaran: Pendaftaran, profil: Profil, galeri: Galeri }[aktif];

  // Bahan pencarian, semuanya dari isi yang sebenarnya.
  const itemCari = [
    ...Object.entries(BAGIAN).map(([id, [nama, ket]]) => ({ jenis: 'Menu', judul: nama, ket, href: alamat(id) })),
    ...k.pengumuman.map((p) => ({ jenis: 'Pengumuman', judul: p.judul, ket: tanggal(p.tanggal), isi: p.isi.slice(0, 300), href: alamat('pengumuman') })),
    ...k.galeri.map((f) => ({ jenis: 'Foto', judul: f.keterangan || 'Foto tanpa keterangan', ket: 'Galeri foto', href: alamat('galeri') })),
  ];

  return (
    <div className="dasbor">
      <aside className="sisi">
        <Link className="merek" href="/toreka">
          <span className="lambang" aria-hidden="true" />
          <span className="nama">Politeknik Kesdam VI Banjarmasin</span>
        </Link>
        <p className="peran">Panel admin</p>
        <nav aria-label="Menu admin">
          {Object.entries(BAGIAN).map(([id, [nama]]) => (
            <Link key={id} href={alamat(id)} aria-current={id === aktif ? 'page' : undefined}>
              <span>{nama}</span>
              {lencana[id] > 0 && <b>{lencana[id]}</b>}
            </Link>
          ))}
        </nav>
        <div className="akun">
          <a href="/" target="_blank" rel="noopener">Lihat beranda</a>
          <form action={keluar}>
            <button type="submit">Keluar</button>
          </form>
        </div>
      </aside>

      <div className="kanan">
        <div className="atas">
          <Cari item={itemCari} />
        </div>
        <main className="isi">
          <header>
            <h1>{BAGIAN[aktif][0]}</h1>
            <p>{BAGIAN[aktif][1]}</p>
          </header>
          <Isi k={k} />
        </main>
      </div>
    </div>
  );
}
