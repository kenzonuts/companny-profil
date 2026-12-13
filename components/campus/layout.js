// Denah perkiraan, dibaca dari peta satelit dan foto jalan. Satuan kira-kira meter.
// x positif = timur, z positif = selatan (arah Jalan Sutoyo S.).

export const BUILDINGS = [
  // Gedung dua lantai hijau di sisi barat jalan masuk (terlihat di foto).
  { id: 'a', x: -10, z: -20, w: 9, d: 30, floors: 2, roof: '#4f8577', face: 1, stairs: true },
  // Bangunan panjang beratap merah karat di belakangnya.
  { id: 'r', x: -22, z: -18, w: 8, d: 42, floors: 1, roof: '#7a4032', face: 1 },
  { id: 's', x: -18, z: 1.5, w: 13, d: 6, floors: 1, roof: '#dcdcd6', face: 1 },
  // Sisi timur.
  { id: 'b', x: 10.5, z: -18, w: 10, d: 26, floors: 1, roof: '#668f7f', face: -1 },
  { id: 'd', x: 10.5, z: -42, w: 10, d: 14, floors: 1, roof: '#8c4a38', face: -1 },
  // Bangunan di ujung utara.
  { id: 'c', x: -6, z: -57, w: 30, d: 9, floors: 2, roof: '#668f7f', face: 0 },
];

export const CARS = [
  [-15, 10, '#b02a30'], [-11.8, 10, '#e9e9e6'], [-8.6, 10, '#8d939a'], [-18.4, 10, '#23262b'],
];

export const TREES = [
  [6.5, 14], [10, 9], [14.5, 14], [18, 6], [12, 2], [6, -1], [-22, 14], [-24, 7],
  [-4.6, -2], [-4.6, -40], [-4.6, -46], [18, -18], [18, -34], [-29, -40], [-29, -10], [13, -55],
];

export const POINTS = [
  {
    id: 'gerbang', nama: 'Gerbang utama', pos: [0, 21],
    teks: 'Jl. Mayjend Sutoyo S. No. 408, Banjarmasin. Kampus berada di bawah naungan Kodam VI/Mulawarman.',
    link: { label: 'Daftar sekarang', href: 'https://pmb.poltekkesdam6bjm.ac.id/pendaftaran' },
  },
  {
    id: 'parkir', nama: 'Halaman parkir', pos: [-6, 6],
    teks: 'Halaman depan di sebelah barat jalan masuk.',
  },
  {
    id: 'a', nama: 'Gedung A', pos: [-2.6, -16],
    teks: 'Gedung dua lantai berwarna hijau muda. Nama resmi dan fungsi ruangannya menunggu data dari kampus.',
  },
  {
    id: 'b', nama: 'Gedung B', pos: [2.6, -24],
    teks: 'Gedung di sisi timur. Nama resmi dan fungsi ruangannya menunggu data dari kampus.',
  },
  {
    id: 'c', nama: 'Gedung C', pos: [0, -49],
    teks: 'Gedung di ujung utara. Nama resmi dan fungsi ruangannya menunggu data dari kampus.',
  },
];

export const SPAWN = [0, 26];
export const BOUNDS = { minX: -31, maxX: 21, minZ: -63, maxZ: 27 };

const rect = (x, z, w, d) => [x - w / 2, x + w / 2, z - d / 2, z + d / 2];

export const COLLIDERS = [
  ...BUILDINGS.map((b) => rect(b.x, b.z, b.w, b.d)),
  ...CARS.map(([x, z]) => rect(x, z, 2, 4.2)),
  ...TREES.map(([x, z]) => rect(x, z, 0.6, 0.6)),
  // Pagar depan, dengan bukaan selebar gerbang.
  rect(-17.4, 18, 27.2, 0.4),
  rect(12.4, 18, 17.2, 0.4),
];

export function blocked(x, z, r = 0.45) {
  if (x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ) return true;
  return COLLIDERS.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r);
}
