import Header from '../components/home/Header';
import './home.css';

export const metadata = { title: 'Halaman tidak ditemukan | Politeknik Kesdam VI Banjarmasin' };

export default function NotFound() {
  return (
    <div className="home">
      <Header />
      <main>
        <section className="row">
          <h2>Halaman tidak ditemukan</h2>
          <div>
            <p>Alamat yang Anda buka tidak ada atau sudah dipindahkan.</p>
            <p>
              <a href="/">Kembali ke beranda</a>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
