'use client';

import { useActionState } from 'react';

// Formulir dengan pesan hasil. Pesan dibacakan pembaca layar lewat role="status".
export function Bentuk({ aksi, tombol, sibuk = 'Menyimpan...', children }) {
  const [hasil, kirim, jalan] = useActionState(aksi, {});
  return (
    <form action={kirim}>
      {children}
      <div className="baris">
        <button type="submit" disabled={jalan}>{jalan ? sibuk : tombol}</button>
        <p role="status" className={hasil.ok ? 'ok' : 'galat'}>{hasil.pesan}</p>
      </div>
    </form>
  );
}

export function TombolHapus({ tanya }) {
  return (
    <button
      type="submit"
      className="hapus"
      onClick={(e) => {
        if (!window.confirm(tanya)) e.preventDefault();
      }}
    >
      Hapus
    </button>
  );
}
