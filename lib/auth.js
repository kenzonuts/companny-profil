import { cookies } from 'next/headers';
import { buatToken, MASA_SESI, tokenSah } from './sandi.mjs';

const NAMA = process.env.NODE_ENV === 'production' ? '__Host-toreka' : 'toreka';

export function adminAktif() {
  return Boolean(process.env.TOREKA_SANDI && (process.env.TOREKA_RAHASIA ?? '').length >= 32);
}

export async function sudahMasuk() {
  if (!adminAktif()) return false;
  const token = (await cookies()).get(NAMA)?.value;
  return tokenSah(token, process.env.TOREKA_RAHASIA, process.env.TOREKA_SANDI);
}

export async function mulaiSesi() {
  (await cookies()).set(NAMA, buatToken(process.env.TOREKA_RAHASIA, process.env.TOREKA_SANDI), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: MASA_SESI,
  });
}

export async function akhiriSesi() {
  (await cookies()).delete(NAMA);
}
