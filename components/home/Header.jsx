'use client';

import { useEffect, useState } from 'react';

// Tautan hanya muncul untuk bagian yang benar-benar ada di halaman.
function tautan(ada) {
  return [
    ada.pengumuman && ['#pengumuman', 'Pengumuman'],
    ['#profil', 'Profil'],
    ['#program-studi', 'Program studi'],
    ['#pendaftaran', 'Pendaftaran'],
    ada.galeri && ['#galeri', 'Galeri'],
    ['#kontak', 'Kontak'],
  ].filter(Boolean);
}

export default function Header({ ada = {} }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className="top">
      <a href="#beranda" className="brand">
        <img src="/logo.png" width="250" height="58" alt="Politeknik Kesdam VI Banjarmasin" />
      </a>
      <button className="toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? 'Tutup' : 'Menu'}
      </button>
      <nav id="menu" className={open ? 'open' : ''} onClick={() => setOpen(false)} aria-label="Utama">
        {tautan(ada).map(([href, label]) => (
          <a key={href} href={href}>{label}</a>
        ))}
        <a href="/dunia">Kampus 3D</a>
      </nav>
    </header>
  );
}
