'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BUILDINGS } from '../campus/layout';
import { makeTexture } from '../campus/World';

// Palet maket: batu gading, hijau tua, kuningan, dan hijau daun yang diredam.
export const PALETTE = {
  ground: ['#c7bea6', 1],
  lawn: ['#8fa66c', 1],
  paving: ['#d6ccb4', 0.95],
  kerb: ['#e6dfcc', 0.85],
  road: ['#55585a', 0.95],
  wall: ['#d3dcb0', 0.9],
  trim: ['#f3eee0', 0.8],
  green: ['#1f5c42', 0.6],
  glass: ['#35514d', 0.2],
  roof: ['#55786a', 0.7],
  brick: ['#a5634c', 0.75],
  brass: ['#b89454', 0.35, 0.7],
  trunk: ['#8a6f55', 1],
  leafA: ['#557845', 0.95],
  leafB: ['#6f9150', 0.95],
  leafC: ['#3f664a', 0.95],
  dark: ['#2c322f', 0.6],
  red: ['#a4473c', 0.55],
  ivory: ['#f6f2e6', 0.5],
  water: ['#8fb0ab', 0.15],
};

export const TREES = [
  [-19.5, 21, 1.15], [19.5, 22, 1.2], [15.5, 29.5, 0.9], [-21, 29.5, 1], [8, 11, 1.1], [13.5, 6.5, 1],
  [-14.5, 14.5, 0.9], [23, 14, 1.3], [-27, 22, 1.2], [25, 30.5, 1], [4.8, -1, 0.85], [-4.8, -3, 0.85],
  [-27, 6, 1.2], [20, -6, 1.1], [21, -26, 1.2], [-31, -16, 1.3], [-30, -36, 1.1], [3, -52, 0.9],
];
export const LAMPS = [[-4.2, 20.5], [4.2, 20.5], [-4.2, 32.6], [4.2, 32.6], [-18.5, 32.6], [18.5, 32.6]];
export const CARS = [[-9.4, 10, '#8d3b35'], [-13, 10, '#eceae2'], [-16.6, 10, '#47606a']];
export const BENCHES = [[-10, 32.2], [10, 32.2]];

const box = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

// Semua benda diam dikumpulkan per warna lalu digabung, supaya tetap ringan.
function buildStatic() {
  const bins = {};
  const matrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);

  const add = (key, geometry, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.deleteAttribute('uv');
    matrix.compose(new THREE.Vector3(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), one);
    g.applyMatrix4(matrix);
    (bins[key] ||= []).push(g);
  };
  const slab = (key, w, d, x, z, top, h = 0.12) => add(key, box(w, h, d, 0.05), x, top - h / 2, z);

  // Tanah, halaman, jalan.
  slab('ground', 90, 112, 0, -23, 0, 1.6);
  slab('paving', 6.4, 30, 0, 18, 0.05);
  slab('paving', 34, 9, -1, 29, 0.04);
  slab('paving', 30, 8, -6, -49, 0.04);
  slab('paving', 19, 15, -12.8, 9.5, 0.035);
  slab('paving', 6.4, 56, 0, -24, 0.045);
  [[-25.5, 22.5, 16, 7], [-13.5, 21.8, 18, 5.4], [13.5, 21.8, 18, 5.4], [27, 24, 12, 10], [12.5, 8.5, 17, 16], [20, -22, 10, 42], [-31, -20, 8, 52], [23, 29, 9, 5]]
    .forEach(([x, z, w, d]) => slab('lawn', w, d, x, z, 0.1, 0.2));
  slab('kerb', 90, 2.6, 0, 34.6, 0.16, 0.24);
  slab('road', 90, 7, 0, 39.4, 0.02);
  slab('water', 90, 2.6, 0, 44.4, -0.2);
  for (let i = -10; i <= 10; i++) slab('trim', 1.8, 0.16, i * 4.2, 39.4, 0.035, 0.03);
  // Garis nat paving.
  for (let z = 25.5; z < 33; z += 1.5) slab('ground', 34, 0.035, -1, z, 0.047, 0.01);
  for (let z = 5; z < 25; z += 1.5) slab('ground', 6.4, 0.035, 0, z, 0.057, 0.01);

  // Gedung.
  BUILDINGS.forEach((b) => {
    const h = b.floors * 3.2;
    const alongZ = b.face !== 0;
    const length = alongZ ? b.d : b.w;
    const depth = alongZ ? b.w : b.d;
    const turn = alongZ ? (b.face * Math.PI) / 2 : 0;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    // Koordinat lokal fasad (menghadap +z) ke koordinat dunia.
    const face = (key, geometry, lx, y, lz) =>
      add(key, geometry, b.x + lx * cos + lz * sin, y, b.z - lx * sin + lz * cos, 0, turn, 0);

    add('wall', box(b.w, h, b.d, 0.08), b.x, h / 2, b.z);
    add('green', box(b.w + 0.14, 0.55, b.d + 0.14, 0.04), b.x, 0.27, b.z);
    add('trim', box(b.w + 0.5, 0.22, b.d + 0.5, 0.05), b.x, h + 0.05, b.z);

    // Atap limasan pendek.
    const span = depth / 2 + 0.55;
    const long = length + 0.9;
    const shape = new THREE.Shape([new THREE.Vector2(-span, 0), new THREE.Vector2(0, span * 0.4), new THREE.Vector2(span, 0)]);
    const roof = new THREE.ExtrudeGeometry(shape, { depth: long, bevelEnabled: false });
    roof.translate(0, 0, -long / 2);
    const key = b.roof.startsWith('#8') || b.roof.startsWith('#7') ? 'brick' : 'roof';
    add(key, roof, b.x, h + 0.16, b.z, 0, b.w > b.d ? Math.PI / 2 : 0, 0);
    add('trim', box(b.w > b.d ? long : 0.22, 0.14, b.w > b.d ? 0.22 : long), b.x, h + 0.16 + span * 0.4, b.z);

    const bays = Math.floor(length / 2.6);
    const step = length / bays;
    for (let f = 0; f < b.floors; f++) {
      for (let i = 0; i < bays; i++) {
        const lx = -length / 2 + step * (i + 0.5);
        const y = f * 3.2;
        const door = f === 0 && i % 3 === 1;
        const tall = door ? 2.3 : 1.45;
        const mid = y + (door ? 1.2 : 1.75);
        face('trim', box(1.34, tall + 0.18, 0.12), lx, mid, depth / 2 + 0.01);
        face(door ? 'green' : 'glass', box(1.14, tall, 0.14), lx, mid, depth / 2 + 0.035);
        if (!door) {
          face('trim', box(0.06, tall, 0.04), lx, mid, depth / 2 + 0.12);
          face('trim', box(1.5, 0.1, 0.28), lx, mid - tall / 2 - 0.1, depth / 2 + 0.1);
        }
      }
    }
    // Selasar bertiang.
    for (let i = 0; i <= bays; i++) {
      const lx = -length / 2 + step * i;
      face('green', new THREE.CylinderGeometry(0.09, 0.09, h, 10), lx, h / 2, depth / 2 + 1);
    }
    for (let f = 1; f <= b.floors; f++) {
      face('trim', box(length + 0.2, 0.16, 1.25), 0, f * 3.2 - 0.04, depth / 2 + 0.6);
      if (f < b.floors) {
        face('green', box(length, 0.07, 0.07), 0, f * 3.2 + 0.95, depth / 2 + 1.12);
        for (let x = -length / 2; x < length / 2; x += 0.45) face('green', box(0.035, 0.9, 0.035, 0), x, f * 3.2 + 0.5, depth / 2 + 1.12);
      }
    }
  });

  // Gerbang: dua pilar berundak dan balok.
  [-3.8, 3.8].forEach((x) => {
    add('trim', box(1.3, 0.4, 1.3, 0.06), x, 0.2, 18);
    add('green', box(0.9, 4.3, 0.9, 0.08), x, 2.5, 18);
    add('brass', box(0.96, 0.08, 0.96, 0.02), x, 0.75, 18);
    add('brass', box(0.96, 0.08, 0.96, 0.02), x, 4.35, 18);
    add('trim', box(1.25, 0.32, 1.25, 0.06), x, 4.8, 18);
  });
  add('green', box(8.9, 0.95, 0.7, 0.08), 0, 5.44, 18);
  add('brass', box(9.1, 0.07, 0.8, 0.02), 0, 4.96, 18);
  add('brass', new THREE.TorusGeometry(3.75, 0.11, 12, 80, Math.PI), 0, 5.93, 18);
  add('brass', new THREE.TorusGeometry(3.75, 0.05, 8, 80, Math.PI), 0, 5.93, 18.18);

  // Pagar: jeruji halus di atas dinding rendah.
  [[-18.6, 28], [13.4, 17.6]].forEach(([x, w]) => {
    add('trim', box(w, 0.45, 0.45, 0.06), x, 0.22, 18);
    add('green', box(w, 0.07, 0.09, 0.02), x, 1.55, 18);
    for (let p = x - w / 2 + 0.2; p < x + w / 2; p += 0.42) add('green', new THREE.CylinderGeometry(0.028, 0.028, 1.3, 6), p, 1.05, 18);
    for (let p = x - w / 2; p <= x + w / 2 + 0.1; p += w / Math.round(w / 3.6)) {
      add('trim', box(0.38, 1.75, 0.38, 0.05), p, 0.88, 18);
      add('brass', new THREE.SphereGeometry(0.13, 12, 8), p, 1.88, 18);
    }
  });

  // Pohon maket: batang ramping, tajuk dari bola-bola halus.
  TREES.forEach(([x, z, s], i) => {
    const leaf = ['leafA', 'leafB', 'leafC'][i % 3];
    add('trunk', new THREE.CylinderGeometry(0.09 * s, 0.17 * s, 2.6 * s, 8), x, 1.3 * s, z);
    [[0, 3.3, 0, 1.35], [0.75, 2.8, 0.35, 0.85], [-0.8, 2.9, -0.2, 0.9], [0.1, 4.2, -0.15, 0.85]].forEach(([a, b, c, r]) => {
      add(leaf, new THREE.IcosahedronGeometry(r * s, 3), x + a * s, b * s, z + c * s);
    });
  });

  // Perdu pangkas di sepanjang pagar.
  for (let x = -29; x <= 21; x += 1.15) {
    if (Math.abs(x) < 5) continue;
    add('leafC', new THREE.IcosahedronGeometry(0.46, 2), x, 0.4, 19);
  }

  LAMPS.forEach(([x, z]) => {
    add('dark', new THREE.CylinderGeometry(0.11, 0.16, 0.3, 12), x, 0.15, z);
    add('dark', new THREE.CylinderGeometry(0.045, 0.065, 3.4, 10), x, 1.8, z);
    add('brass', new THREE.ConeGeometry(0.34, 0.2, 20), x, 3.72, z);
    add('ivory', new THREE.SphereGeometry(0.17, 16, 12), x, 3.52, z);
  });

  BENCHES.forEach(([x, z]) => {
    add('trunk', box(2.2, 0.12, 0.6), x, 0.55, z);
    add('trunk', box(2.2, 0.4, 0.09), x, 0.95, z + 0.3);
    [-0.9, 0.9].forEach((a) => add('dark', box(0.1, 0.55, 0.55), x + a, 0.28, z));
  });

  // Tiang bendera.
  add('trim', box(1.1, 0.3, 1.1, 0.06), -7, 0.15, 15);
  add('ivory', new THREE.CylinderGeometry(0.05, 0.08, 8.4, 10), -7, 4.2, 15);
  add('brass', new THREE.SphereGeometry(0.13, 12, 8), -7, 8.45, 15);

  return Object.entries(bins).map(([key, list]) => [key, mergeGeometries(list)]);
}

function Car({ x, z, color }) {
  const geo = useMemo(
    () => ({
      body: box(1.9, 0.62, 4, 0.28),
      cab: box(1.72, 0.62, 2.1, 0.28),
      glass: box(1.76, 0.34, 1.8, 0.14),
      wheel: new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24),
    }),
    [],
  );
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={geo.body} position={[0, 0.62, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      <mesh geometry={geo.cab} position={[0, 1.15, -0.2]} castShadow>
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      <mesh geometry={geo.glass} position={[0, 1.18, -0.2]}>
        <meshStandardMaterial color="#35514d" roughness={0.15} />
      </mesh>
      {[[-0.92, 1.3], [0.92, 1.3], [-0.92, -1.3], [0.92, -1.3]].map(([a, b]) => (
        <mesh key={`${a}${b}`} geometry={geo.wheel} position={[a, 0.34, b]} rotation-z={Math.PI / 2} castShadow>
          <meshStandardMaterial color="#262a29" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function arcText(ctx, text, cx, cy, radius, spread) {
  ctx.save();
  ctx.translate(cx, cy);
  const widths = [...text].map((c) => ctx.measureText(c).width + 6);
  const total = widths.reduce((a, b) => a + b, 0);
  let angle = -spread / 2;
  [...text].forEach((ch, i) => {
    const half = (widths[i] / total) * spread * 0.5;
    angle += half;
    ctx.save();
    ctx.rotate(angle);
    ctx.fillText(ch, 0, -radius);
    ctx.restore();
    angle += half;
  });
  ctx.restore();
}

// Papan lengkung gerbang: tulisan hijau di atas gading.
function GateSigns({ font }) {
  const [logo, setLogo] = useState(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(img);
    img.src = '/logo.png';
  }, []);

  const arch = useMemo(
    () =>
      makeTexture(2048, 2048, (ctx) => {
        ctx.fillStyle = '#f6f2e6';
        ctx.fillRect(0, 0, 2048, 2048);
        ctx.fillStyle = '#1f5c42';
        ctx.font = `800 146px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        arcText(ctx, 'POLITEKNIK KESDAM VI BANJARMASIN', 1024, 1024, 830, 2.9);
        if (logo) ctx.drawImage(logo, 0, 0, logo.height, logo.height, 704, 340, 640, 640);
      }),
    [logo, font],
  );
  const band = useMemo(
    () =>
      makeTexture(2048, 200, (ctx) => {
        ctx.fillStyle = '#1f5c42';
        ctx.fillRect(0, 0, 2048, 200);
        ctx.fillStyle = '#f3dfa8';
        ctx.font = `700 112px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('KESDAM VI / MULAWARMAN', 1024, 108);
      }),
    [font],
  );

  return (
    <group position={[0, 0, 18]}>
      <mesh position={[0, 5.44, 0.36]}>
        <planeGeometry args={[8.6, 0.84]} />
        <meshBasicMaterial map={band} toneMapped={false} />
      </mesh>
      {[0.08, -0.08].map((z) => (
        <mesh key={z} position={[0, 5.93, z]} rotation-y={z > 0 ? 0 : Math.PI}>
          <circleGeometry args={[3.7, 80, 0, Math.PI]} />
          <meshStandardMaterial map={arch} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function Flag() {
  const cloth = useRef();
  const texture = useMemo(
    () =>
      makeTexture(8, 8, (ctx) => {
        ctx.fillStyle = '#b8342f';
        ctx.fillRect(0, 0, 8, 4);
        ctx.fillStyle = '#f7f4ee';
        ctx.fillRect(0, 4, 8, 4);
      }),
    [],
  );
  useFrame(({ clock }) => {
    const p = cloth.current.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 1.1;
      p.setZ(i, Math.sin(x * 2.4 - clock.elapsedTime * 3.4) * 0.11 * x);
    }
    p.needsUpdate = true;
    cloth.current.geometry.computeVertexNormals();
  });
  return (
    <mesh ref={cloth} position={[-5.86, 7.65, 15]} castShadow>
      <planeGeometry args={[2.2, 1.35, 24, 4]} />
      <meshStandardMaterial map={texture} side={THREE.DoubleSide} roughness={0.8} />
    </mesh>
  );
}

export default function Scenery({ onGround, font }) {
  const parts = useMemo(buildStatic, []);
  useEffect(() => () => parts.forEach(([, g]) => g.dispose()), [parts]);

  return (
    <group>
      {parts.map(([key, geometry]) => {
        const [color, roughness, metalness = 0] = PALETTE[key];
        return (
          <mesh key={key} geometry={geometry} castShadow={key !== 'ground'} receiveShadow>
            <meshStandardMaterial color={color} roughness={roughness} metalness={metalness} />
          </mesh>
        );
      })}
      {/* Bidang tak terlihat untuk menangkap ketukan di tanah. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.06, 0]} onClick={onGround}>
        <planeGeometry args={[90, 120]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {CARS.map(([x, z, c]) => <Car key={x} x={x} z={z} color={c} />)}
      <GateSigns font={font} />
      <Flag />
    </group>
  );
}
