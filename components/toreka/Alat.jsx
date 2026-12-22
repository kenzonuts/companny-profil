'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

// Pencarian di menu, pengumuman, dan keterangan foto. Dibuka dengan klik atau Ctrl + K.
export function Cari({ item }) {
  const dialog = useRef(null);
  const router = useRouter();
  const [q, setQ] = useState('');
  const [pilih, setPilih] = useState(0);

  const kata = q.trim().toLowerCase();
  const hasil = (kata ? item.filter((i) => `${i.judul} ${i.isi ?? ''}`.toLowerCase().includes(kata)) : item).slice(0, 8);

  const tutup = () => dialog.current?.close();
  useEffect(() => {
    const tekan = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        dialog.current?.showModal();
      }
    };
    window.addEventListener('keydown', tekan);
    return () => window.removeEventListener('keydown', tekan);
  }, []);

  const tombol = (e) => {
    if (e.key === 'ArrowDown') (e.preventDefault(), setPilih((p) => Math.min(p + 1, hasil.length - 1)));
    if (e.key === 'ArrowUp') (e.preventDefault(), setPilih((p) => Math.max(p - 1, 0)));
    if (e.key === 'Enter' && hasil[pilih]) {
      e.preventDefault();
      router.push(hasil[pilih].href);
      tutup();
    }
  };

  return (
    <>
      <button type="button" className="cari" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" aria-keyshortcuts="Control+K">
        <span>Cari menu, pengumuman, atau foto</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="palet"
        aria-label="Pencarian"
        onClick={(e) => e.target === dialog.current && tutup()}
        onClose={() => (setQ(''), setPilih(0))}
      >
        <div className="isian">
          <input autoFocus aria-label="Kata kunci" placeholder="Ketik untuk mencari" value={q} onChange={(e) => (setQ(e.target.value), setPilih(0))} onKeyDown={tombol} />
          <button type="button" className="tutup" onClick={tutup}>Tutup</button>
        </div>
        {hasil.length === 0 ? (
          <p className="tak-ada">Tidak ada hasil untuk &ldquo;{q}&rdquo;.</p>
        ) : (
          <ul>
            {hasil.map((h, i) => (
              <li key={`${h.jenis}-${h.href}-${h.judul}-${i}`}>
                <Link href={h.href} onClick={tutup} className={i === pilih ? 'pilih' : ''} onMouseEnter={() => setPilih(i)}>
                  <span>
                    <strong>{h.judul}</strong>
                    {h.ket && <small>{h.ket}</small>}
                  </span>
                  <em>{h.jenis}</em>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </dialog>
    </>
  );
}
