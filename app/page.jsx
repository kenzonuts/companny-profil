import Header from '../components/home/Header';
import { bacaKonten } from '../lib/konten';
import './home.css';

// TODO: situs PMB dibajak (dicek 13 Des 2026). Ganti dengan tautan daftar online setelah dipulihkan.
const TELEPON = 'tel:0895356249292';

const PRODI = [
  ['Keperawatan', 'Diploma Tiga (D-3)'],
  ['Manajemen Informasi Kesehatan', 'Sarjana Terapan'],
  ['Keselamatan dan Kesehatan Kerja', 'Sarjana Terapan'],
];

// Data terstruktur untuk Google, hanya berisi data yang sudah ada di halaman ini.
const DATA_TERSTRUKTUR = {
  '@context': 'https://schema.org',
  '@type': 'CollegeOrUniversity',
  name: 'Politeknik Kesdam VI Banjarmasin',
  address: { '@type': 'PostalAddress', streetAddress: 'Jl. Mayjend Sutoyo S. No. 408', addressLocality: 'Banjarmasin', addressCountry: 'ID' },
  telephone: ['0895356249292', '085819779041'],
  email: 'poltekkesdam6@gmail.com',
};

const JALUR = ['Reguler, umum, dan KIP Kuliah', 'Tugas belajar TNI AD', 'Khusus pekerja'];

const PROFIL_BAWAAN = [
  'Kami berkomitmen menghasilkan lulusan yang unggul, profesional, dan siap bersaing di dunia kerja, khususnya di bidang kesehatan dan penunjangnya.',
  'Proses belajar didukung fasilitas yang representatif, tenaga pendidik berpengalaman, serta kerja sama dengan instansi kesehatan dan militer.',
];

const paragraf = (t) => t.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean);
const tanggal = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Makassar' });

export default async function Page() {
  // Isi yang disunting lewat admin. Bagian yang kosong tidak ditampilkan, kecuali profil yang punya teks bawaan.
  const k = await bacaKonten();
  const profil = paragraf(k.profil);
  const info = [['Jadwal', k.pendaftaran.jadwal], ['Syarat', k.pendaftaran.syarat], ['Biaya', k.pendaftaran.biaya]].filter(([, t]) => t);
  const ada = { pengumuman: k.pengumuman.length > 0, galeri: k.galeri.length > 0 };

  return (
    <div className="home" id="beranda">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(DATA_TERSTRUKTUR) }} />
      <Header ada={ada} />

      <main>
        <section className="hero">
          <div>
            <h1>Politeknik Kesdam&nbsp;VI Banjarmasin</h1>
            <p>
              Perguruan tinggi vokasi bidang kesehatan di bawah naungan Komando Daerah Militer
              VI/Mulawarman.
            </p>
            <div className="actions">
              <a className="primary" href={TELEPON}>Tanya pendaftaran</a>
              <a className="secondary" href="#program-studi">Lihat program studi</a>
            </div>
          </div>
          <aside aria-labelledby="jalur">
            <h2 id="jalur">Jalur pendaftaran</h2>
            <ul>
              {JALUR.map((j) => (
                <li key={j}>{j}</li>
              ))}
            </ul>
            <p>Jadwal dan syarat ditanyakan langsung ke kampus.</p>
          </aside>
        </section>

        {ada.pengumuman && (
          <section id="pengumuman" className="row">
            <h2>Pengumuman</h2>
            <ul className="news">
              {k.pengumuman.slice(0, 5).map((a) => (
                <li key={a.id}>
                  <h3>{a.judul}</h3>
                  <time dateTime={a.tanggal}>{tanggal(a.tanggal)}</time>
                  {paragraf(a.isi).map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section id="profil" className="row">
          <h2>Profil</h2>
          <div>
            {(profil.length ? profil : PROFIL_BAWAAN).map((t, i) => (
              <p key={i}>{t}</p>
            ))}
          </div>
        </section>

        <section id="program-studi" className="row">
          <h2>Program studi</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">Program</th>
                <th scope="col">Jenjang</th>
              </tr>
            </thead>
            <tbody>
              {PRODI.map(([nama, jenjang]) => (
                <tr key={nama}>
                  <th scope="row">{nama}</th>
                  <td>{jenjang}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section id="pendaftaran" className="row">
          <h2>Pendaftaran</h2>
          <div>
            <p>
              Hubungi kampus untuk menanyakan jalur yang sesuai, jadwal, dan persyaratan terbaru.
            </p>
            {info.length > 0 && (
              <dl className="info">
                {info.map(([nama, isi]) => (
                  <div key={nama}>
                    <dt>{nama}</dt>
                    <dd>{isi}</dd>
                  </div>
                ))}
              </dl>
            )}
            <p className="phones">
              <a href="tel:0895356249292">0895356249292</a>
              <a href="tel:085819779041">085819779041</a>
            </p>
          </div>
        </section>

        {ada.galeri && (
          <section id="galeri" className="row">
            <h2>Galeri</h2>
            <ul className="gallery">
              {k.galeri.map((f) => (
                <li key={f.id}>
                  <img src={`/media/${f.file}`} alt={f.keterangan || 'Foto kampus'} loading="lazy" />
                  {f.keterangan && <span>{f.keterangan}</span>}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="row">
          <h2>Kampus</h2>
          <figure>
            <img src="/kampus.jpg" width="2000" height="1254" loading="lazy" alt="Ilustrasi 3D gerbang dan halaman depan kampus" />
            <figcaption>
              Ilustrasi 3D, bukan foto. <a href="/dunia">Jelajahi kampus 3D</a>
            </figcaption>
          </figure>
        </section>
      </main>

      <footer id="kontak">
        <div>
          <h2>Kontak</h2>
          <address>Jl. Mayjend Sutoyo S. No. 408, Banjarmasin</address>
          <a href="https://www.google.com/maps/search/?api=1&query=Politeknik+Kesdam+VI+Banjarmasin">Buka di Google Maps</a>
        </div>
        <div>
          <a href="tel:0895356249292">0895356249292</a>
          <a href="tel:085819779041">085819779041</a>
          <a href="mailto:poltekkesdam6@gmail.com">poltekkesdam6@gmail.com</a>
        </div>
        <small>© 2026 Politeknik Kesdam VI Banjarmasin</small>
      </footer>
    </div>
  );
}
