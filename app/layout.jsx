import { Marcellus, Source_Sans_3 } from 'next/font/google';
import './globals.css';

// Marcellus: berakar pada huruf prasasti Romawi, terasa resmi dan berwibawa.
const display = Marcellus({ weight: '400', subsets: ['latin'], variable: '--display' });
// Source Sans 3: jelas dibaca di layar HP.
const body = Source_Sans_3({ subsets: ['latin'], variable: '--body' });

export const metadata = {
  title: 'Politeknik Kesdam VI Banjarmasin',
  description: 'Pendidikan vokasi kesehatan di Banjarmasin di bawah naungan Kodam VI/Mulawarman.',
  icons: { icon: '/logo.png' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
