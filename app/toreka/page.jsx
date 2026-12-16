import Link from 'next/link';
import { adminAktif, sudahMasuk } from '../../lib/auth';
import { bacaKonten } from '../../lib/konten';
import { Bentuk, TombolHapus } from '../../components/toreka/Forms';
import {
  hapusFoto, hapusPengumuman, keluar, masuk, simpanPendaftaran, simpanProfil, tambahPengumuman, unggahFoto,
} from './actions';
import './toreka.css';

export const metadata = { title: 'Admin | Politeknik Kesdam VI Banjarmasin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const BAGIAN = {
  ringkasan: ['Ringkasan', 'Keadaan isi beranda saat ini.'],
  pengumuman: ['Pengumuman', 'Berita dan pemberitahuan untuk calon mahasiswa. Yang terbaru tampil paling atas di beranda.'],
  pendaftaran: ['Informasi pendaftaran', 'Jadwal, syarat, dan biaya. Kolom yang dikosongkan tidak tampil di beranda.'],
  profil: ['Profil kampus', 'Teks pengantar di beranda. Jika dikosongkan, beranda memakai teks bawaan.'],
  galeri: ['Galeri foto', 'Foto kegiatan dan fasilitas kampus. Format JPG, PNG, atau WebP, maksimal 4 MB per foto.'],
};

const tanggal = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' });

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
  const angka = [
    ['pengumuman', 'Pengumuman terbit', String(k.pengumuman.length), k.pengumuman.length ? 'Tampil di beranda' : 'Belum tampil di beranda'],
    ['pendaftaran', 'Informasi pendaftaran', `${terisi} dari 3`, 'Jadwal, syarat, biaya terisi'],
    ['profil', 'Teks profil', k.profil ? 'Teks sendiri' : 'Teks bawaan', k.profil ? 'Diubah lewat admin' : 'Belum diubah'],
    ['galeri', 'Foto galeri', String(k.galeri.length), k.galeri.length ? 'Tampil di beranda' : 'Belum tampil di beranda'],
  ];
  return (
    <>
      <ul className="angka">
        {angka.map(([id, nama, nilai, ket]) => (
          <li key={id}>
            <Link href={`/toreka?bagian=${id}`}>
              <span>{nama}</span>
              <strong>{nilai}</strong>
              <small>{ket}</small>
            </Link>
          </li>
        ))}
      </ul>
      <Kartu judul="Pengumuman terbaru">
        {k.pengumuman.length === 0 ? (
          <p className="kosong">Belum ada pengumuman.</p>
        ) : (
          <ul className="garis">
            {k.pengumuman.slice(0, 3).map((p) => (
              <li key={p.id}>
                <strong>{p.judul}</strong>
                <span>{tanggal(p.tanggal)}</span>
              </li>
            ))}
          </ul>
        )}
        <Link className="tautan" href="/toreka?bagian=pengumuman">Kelola pengumuman</Link>
      </Kartu>
    </>
  );
}

function Pengumuman({ k }) {
  return (
    <div className="dua">
      <Kartu judul="Pengumuman baru">
        <Bentuk aksi={tambahPengumuman} tombol="Terbitkan" sibuk="Menerbitkan...">
          <label htmlFor="judul">Judul</label>
          <input id="judul" name="judul" maxLength={120} required />
          <label htmlFor="isi">Isi</label>
          <textarea id="isi" name="isi" rows={7} maxLength={4000} required />
        </Bentuk>
      </Kartu>
      <Kartu judul={`Sudah terbit (${k.pengumuman.length})`}>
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
          <label htmlFor="profil">Teks profil</label>
          <textarea id="profil" name="profil" rows={12} maxLength={6000} defaultValue={k.profil} />
        </div>
      </Bentuk>
    </Kartu>
  );
}

function Galeri({ k }) {
  return (
    <>
      <Kartu judul="Tambah foto">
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
      <Kartu judul={`Foto di galeri (${k.galeri.length})`}>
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
        <h1>Masuk admin</h1>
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
  const isi = { ringkasan: Ringkasan, pengumuman: Pengumuman, pendaftaran: Pendaftaran, profil: Profil, galeri: Galeri }[aktif];
  const Isi = isi;

  return (
    <div className="dasbor">
      <aside className="sisi">
        <div className="logo">
          <img src="/logo.png" width="250" height="58" alt="Politeknik Kesdam VI Banjarmasin" />
        </div>
        <p className="peran">Panel admin</p>
        <nav aria-label="Menu admin">
          {Object.entries(BAGIAN).map(([id, [nama]]) => (
            <Link key={id} href={id === 'ringkasan' ? '/toreka' : `/toreka?bagian=${id}`} aria-current={id === aktif ? 'page' : undefined}>
              <span>{nama}</span>
              {lencana[id] > 0 && <b>{lencana[id]}</b>}
            </Link>
          ))}
        </nav>
        <div className="bawah">
          <a href="/" target="_blank" rel="noopener">Lihat beranda</a>
          <form action={keluar}>
            <button type="submit">Keluar</button>
          </form>
        </div>
      </aside>

      <main className="isi">
        <header>
          <h1>{BAGIAN[aktif][0]}</h1>
          <p>{BAGIAN[aktif][1]}</p>
        </header>
        <Isi k={k} />
      </main>
    </div>
  );
}
