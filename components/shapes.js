import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

const GOLD = '#e6c36a';
const IVORY = '#f4efdf';
const GREEN = '#35b774';
const RED = '#e2645a';

// Sebar `count` partikel di permukaan beberapa mesh, sebanding dengan luasnya.
function sample(parts, count) {
  const items = parts.map(([geometry, color, weight = 1]) => {
    const geo = geometry.index ? geometry.toNonIndexed() : geometry;
    const p = geo.attributes.position;
    const tri = new THREE.Triangle();
    let area = 0;
    for (let i = 0; i < p.count; i += 3) {
      tri.a.fromBufferAttribute(p, i);
      tri.b.fromBufferAttribute(p, i + 1);
      tri.c.fromBufferAttribute(p, i + 2);
      area += tri.getArea();
    }
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
    return { sampler, color: new THREE.Color(color), area: area * weight };
  });
  const total = items.reduce((s, it) => s + it.area, 0);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    let r = Math.random() * total;
    const it = items.find((x) => (r -= x.area) <= 0) || items[items.length - 1];
    it.sampler.sample(v);
    v.toArray(pos, i * 3);
    it.color.toArray(col, i * 3);
  }
  return { pos, col };
}

function ecg(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const gold = new THREE.Color(GOLD);
  const pts = [
    [-3.4, 0], [-2, 0], [-1.7, 0.22], [-1.4, 0], [-0.7, 0], [-0.45, -0.3],
    [-0.1, 1.35], [0.25, -0.85], [0.55, 0], [1.2, 0], [1.55, 0.4], [1.9, 0], [3.4, 0],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  for (let i = 0; i < count; i++) {
    const v = path.getPointAt(Math.random());
    pos[i * 3] = v.x + (Math.random() - 0.5) * 0.04;
    pos[i * 3 + 1] = v.y + (Math.random() - 0.5) * 0.04;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
    gold.toArray(col, i * 3);
  }
  return { pos, col };
}

// Lambang dirakit dari piksel logo asli (bagian bulat di sisi kiri gambar).
function emblem(image, count) {
  const size = 150;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const side = image.height;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, side, side, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  const pixels = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x / size - 0.5;
      const dy = y / size - 0.5;
      if (data[(y * size + x) * 4 + 3] > 140 && dx * dx + dy * dy <= 0.25) pixels.push([x, y]);
    }
  }
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < count; i++) {
    // Urutan berjenjang supaya setiap piksel terisi, tanpa lubang acak.
    const [x, y] = pixels[Math.floor((i * pixels.length) / count)];
    const u = (x + Math.random()) / size - 0.5;
    const w = 0.5 - (y + Math.random()) / size;
    pos[i * 3] = u * 3.1;
    pos[i * 3 + 1] = w * 3.1;
    pos[i * 3 + 2] = (0.25 - u * u - w * w) * 0.9 + (Math.random() - 0.5) * 0.04;
    const k = (y * size + x) * 4;
    c.setRGB(data[k] / 255, data[k + 1] / 255, data[k + 2] / 255, THREE.SRGBColorSpace);
    c.offsetHSL(0, 0, 0.04).toArray(col, i * 3);
  }
  return { pos, col };
}

function heart(count) {
  const s = new THREE.Shape();
  s.moveTo(0, -1.3);
  s.bezierCurveTo(-0.4, -0.9, -1.5, -0.2, -1.5, 0.55);
  s.bezierCurveTo(-1.5, 1.45, -0.35, 1.6, 0, 0.75);
  s.bezierCurveTo(0.35, 1.6, 1.5, 1.45, 1.5, 0.55);
  s.bezierCurveTo(1.5, -0.2, 0.4, -0.9, 0, -1.3);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.15, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.35, bevelSegments: 8, curveSegments: 32,
  });
  g.center();
  return sample([[g, RED]], count);
}

function tube(points, radius) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, 90, radius, 12, false);
}

function stethoscope(count) {
  const tip = (x) => new THREE.SphereGeometry(0.13, 16, 12).translate(x, 1.55, 0.25);
  const ring = new THREE.TorusGeometry(0.36, 0.09, 16, 48).translate(0.95, -0.55, 0);
  const disc = new THREE.CircleGeometry(0.29, 40).translate(0.95, -0.55, 0.05);
  return sample([
    [tube([[-0.45, 1.55, 0.25], [-0.85, 1.25, 0], [-0.8, 0.5, 0], [-0.3, 0.05, 0]], 0.055), IVORY],
    [tube([[0.45, 1.55, 0.25], [0.85, 1.25, 0], [0.8, 0.5, 0], [-0.3, 0.05, 0]], 0.055), IVORY],
    [tube([[-0.3, 0.05, 0], [-0.55, -0.7, 0], [-0.35, -1.35, 0.1], [0.45, -1.4, 0], [0.75, -0.85, 0]], 0.085), GREEN],
    [tip(-0.45), GOLD], [tip(0.45), GOLD], [ring, GOLD, 1.4], [disc, IVORY],
  ], count);
}

function box(w, h, d, x, y, z) {
  return new THREE.BoxGeometry(w, h, d).translate(x, y, z);
}

function records(count) {
  const parts = [
    [box(1.8, 2.4, 0.04, 0.25, 0.15, -0.35), '#1f7a4d', 0.35],
    [box(1.8, 2.4, 0.04, -0.05, -0.05, 0), IVORY, 0.3],
    // palang medis dan baris isian
    [box(0.16, 0.5, 0.08, -0.6, 0.7, 0.08), GREEN, 2.5],
    [box(0.5, 0.16, 0.08, -0.6, 0.7, 0.08), GREEN, 2.5],
  ];
  [0.2, -0.15, -0.5, -0.85].forEach((y, i) => {
    parts.push([box(i % 2 ? 1.0 : 1.35, 0.09, 0.06, i % 2 ? -0.25 : -0.07, y, 0.08), GOLD, 2.5]);
  });
  // blok data yang keluar dari berkas
  [[-1.2, 1.1], [-1.5, 0.65], [-1.15, 0.3], [-1.6, 1.5], [-1.75, 0.05], [-1.35, -0.3]].forEach(([x, y], i) => {
    parts.push([box(0.17, 0.17, 0.17, x, y, 0.2), i % 2 ? GOLD : GREEN, 1.5]);
  });
  return sample(parts, count);
}

function helmet(count) {
  const dome = new THREE.SphereGeometry(1.15, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const brim = new THREE.RingGeometry(1.1, 1.55, 64).rotateX(-Math.PI / 2);
  const band = new THREE.TorusGeometry(1.17, 0.06, 10, 72).rotateX(Math.PI / 2).translate(0, 0.14, 0);
  const ridge = new THREE.TorusGeometry(1.17, 0.09, 10, 48, Math.PI).rotateY(Math.PI / 2);
  const parts = [[dome, GOLD, 0.8], [brim, GOLD], [band, IVORY, 2], [ridge, IVORY, 2]];
  parts.forEach(([g]) => g.translate(0, -0.45, 0).rotateX(0.28));
  return sample(parts, count);
}

export function buildShapes(image, count) {
  // Urutannya mengikuti urutan bagian di halaman.
  return [emblem(image, count), heart(count), stethoscope(count), records(count), helmet(count), ecg(count)];
}
