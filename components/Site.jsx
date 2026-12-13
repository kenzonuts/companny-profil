'use client';

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Scene from './Scene';

// TODO: situs PMB dibajak (dicek 13 Des 2026). Kembalikan tautan daftar online setelah dipulihkan.
const DAFTAR = 'tel:0895356249292';
const INFO = 'tel:0895356249292';

const PRODI = [
  {
    id: 'keperawatan',
    side: 'left',
    jenjang: 'Diploma Tiga',
    nama: 'Keperawatan',
    teks: 'Belajar merawat pasien secara langsung: dari pemeriksaan tanda vital sampai pendampingan pemulihan.',
  },
  {
    id: 'mik',
    side: 'right',
    jenjang: 'Sarjana Terapan',
    nama: 'Manajemen Informasi Kesehatan',
    teks: 'Belajar mengelola rekam medis dan data kesehatan agar akurat, aman, dan siap dipakai untuk mengambil keputusan.',
  },
  {
    id: 'k3',
    side: 'left',
    jenjang: 'Sarjana Terapan',
    nama: 'Keselamatan dan Kesehatan Kerja',
    teks: 'Belajar mengenali bahaya di tempat kerja dan mencegah kecelakaan sebelum terjadi.',
  },
];

// Garis detak jantung di tepi kiri, tergambar mengikuti scroll.
const beats = Array.from({ length: 5 }, (_, i) => {
  const y = i * 200;
  return `L20 ${y + 80} L14 ${y + 90} L36 ${y + 105} L4 ${y + 120} L20 ${y + 132} L20 ${y + 200}`;
}).join(' ');

export default function Site() {
  const [open, setOpen] = useState(false);
  const line = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.registerPlugin(ScrollTrigger);
    const tween = gsap.fromTo(
      line.current,
      { strokeDashoffset: 1000 },
      { strokeDashoffset: 0, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 0.4 } },
    );
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, []);

  return (
    <>
      <header className="bar">
        <a href="#beranda" className="brand">
          <img src="/logo.png" width="250" height="58" alt="Politeknik Kesdam VI Banjarmasin" />
        </a>
        <button className="menu" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>
          {open ? 'Tutup' : 'Menu'}
        </button>
        <nav id="nav" className={open ? 'open' : ''} onClick={() => setOpen(false)}>
          <a href="/jelajah">Kampus 3D</a>
          <a href="#tentang">Tentang</a>
          <a href="#keperawatan">Program studi</a>
          <a href="#daftar">Kontak</a>
          <a className="btn" href={DAFTAR}>Tanya pendaftaran</a>
        </nav>
      </header>

      <svg className="thread" viewBox="0 0 40 1000" preserveAspectRatio="none" aria-hidden="true">
        <path ref={line} d={`M20 0 ${beats}`} pathLength="1000" />
      </svg>

      <Scene />

      <main>
        <section id="beranda" className="panel left" data-scene>
          <div className="copy">
            <h1>Tenaga kesehatan yang siap mengabdi</h1>
            <p>
              Pendidikan vokasi kesehatan di Banjarmasin, di bawah naungan Komando Daerah Militer
              VI/Mulawarman.
            </p>
            <div className="actions">
              <a className="btn" href={DAFTAR}>Tanya pendaftaran</a>
              <a className="link" href="/jelajah">Jelajahi kampus 3D</a>
              <a className="link" href="#keperawatan">Lihat program studi</a>
            </div>
          </div>
        </section>

        <section id="tentang" className="panel right" data-scene>
          <div className="copy">
            <h2>Disiplin prajurit, hati perawat</h2>
            <p>
              Politeknik Kesdam VI Banjarmasin berkomitmen menghasilkan lulusan yang unggul,
              profesional, dan siap bersaing di dunia kerja, khususnya di bidang kesehatan dan
              penunjangnya.
            </p>
            <p>
              Didukung fasilitas belajar yang representatif, tenaga pendidik berpengalaman, serta
              kerja sama dengan instansi kesehatan dan militer.
            </p>
          </div>
        </section>

        {PRODI.map((p) => (
          <section key={p.id} id={p.id} className={`panel ${p.side}`} data-scene>
            <div className="copy">
              <h2>{p.nama}</h2>
              <p className="jenjang">{p.jenjang}</p>
              <p>{p.teks}</p>
              <a className="link" href={INFO}>Tanya lewat telepon</a>
            </div>
          </section>
        ))}

        <section id="daftar" className="panel center" data-scene>
          <div className="copy">
            <h2>Mulai pengabdianmu dari sini</h2>
            <p>Tersedia tiga jalur pendaftaran:</p>
            <ul className="jalur">
              <li>Reguler, umum, dan KIP Kuliah</li>
              <li>Tugas belajar TNI AD</li>
              <li>Khusus pekerja</li>
            </ul>
            <a className="btn" href={DAFTAR}>Tanya pendaftaran</a>
          </div>
        </section>
      </main>

      <footer>
        <address>
          Jl. Mayjend Sutoyo S. No. 408, Banjarmasin
        </address>
        <a href="tel:0895356249292">0895356249292</a>
        <a href="tel:085819779041">085819779041</a>
        <a href="mailto:poltekkesdam6@gmail.com">poltekkesdam6@gmail.com</a>
        <span>© 2026 Politeknik Kesdam VI Banjarmasin</span>
      </footer>
    </>
  );
}
