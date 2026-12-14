import Header from '../components/home/Header';
import './home.css';

// TODO: situs PMB dibajak (dicek 13 Des 2026). Ganti dengan tautan daftar online setelah dipulihkan.
const TELEPON = 'tel:0895356249292';

const PRODI = [
  ['Keperawatan', 'Diploma Tiga (D-3)'],
  ['Manajemen Informasi Kesehatan', 'Sarjana Terapan'],
  ['Keselamatan dan Kesehatan Kerja', 'Sarjana Terapan'],
];

const JALUR = ['Reguler, umum, dan KIP Kuliah', 'Tugas belajar TNI AD', 'Khusus pekerja'];

export default function Page() {
  return (
    <div className="home" id="beranda">
      <Header />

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

        <section id="profil" className="row">
          <h2>Profil</h2>
          <div>
            <p>
              Kami berkomitmen menghasilkan lulusan yang unggul, profesional, dan siap bersaing di
              dunia kerja, khususnya di bidang kesehatan dan penunjangnya.
            </p>
            <p>
              Proses belajar didukung fasilitas yang representatif, tenaga pendidik berpengalaman,
              serta kerja sama dengan instansi kesehatan dan militer.
            </p>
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
            <p className="phones">
              <a href="tel:0895356249292">0895356249292</a>
              <a href="tel:085819779041">085819779041</a>
            </p>
          </div>
        </section>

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
