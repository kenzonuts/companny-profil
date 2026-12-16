import { Marcellus, Source_Sans_3 } from 'next/font/google';
import './globals.css';

// Marcellus: berakar pada huruf prasasti Romawi, terasa resmi dan berwibawa.
const display = Marcellus({ weight: '400', subsets: ['latin'], variable: '--display' });
// Source Sans 3: jelas dibaca di layar HP.
const body = Source_Sans_3({ subsets: ['latin'], variable: '--body' });

// Alamat situs resmi: isi NEXT_PUBLIC_SITE_URL saat tayang agar pratinjau tautan memakai alamat yang benar.
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const DESKRIPSI =
  'Politeknik Kesdam VI Banjarmasin, perguruan tinggi vokasi kesehatan di bawah Kodam VI/Mulawarman. Program studi Keperawatan, Manajemen Informasi Kesehatan, serta Keselamatan dan Kesehatan Kerja.';

export const metadata = {
  metadataBase: new URL(SITE),
  title: 'Politeknik Kesdam VI Banjarmasin',
  description: DESKRIPSI,
  icons: { icon: '/logo.png' },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: 'Politeknik Kesdam VI Banjarmasin',
    title: 'Politeknik Kesdam VI Banjarmasin',
    description: DESKRIPSI,
    images: [{ url: '/kampus.jpg', width: 2000, height: 1254, alt: 'Ilustrasi 3D gerbang kampus' }],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
