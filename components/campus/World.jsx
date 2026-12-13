'use client';

import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { BUILDINGS, CARS, TREES } from './layout';

const WALL = '#bfe04a';
const TRIM = '#1f8a55';
const GLASS = '#2f4a55';

export function Box({ at, size, color, cast = true, ...rest }) {
  return (
    <mesh position={at} castShadow={cast} receiveShadow {...rest}>
      <boxGeometry args={size} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

// Atap pelana memanjang mengikuti sisi terpanjang bangunan.
function Roof({ w, d, y, color }) {
  const alongX = w > d;
  const geometry = useMemo(() => {
    const span = Math.min(w, d) / 2 + 0.7;
    const length = Math.max(w, d) + 1;
    const shape = new THREE.Shape();
    shape.moveTo(-span, 0);
    shape.lineTo(0, span * 0.42);
    shape.lineTo(span, 0);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false });
    g.translate(0, 0, -length / 2);
    return g;
  }, [w, d]);
  return (
    <mesh geometry={geometry} position={[0, y, 0]} rotation-y={alongX ? Math.PI / 2 : 0} castShadow receiveShadow>
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

// Jendela, pintu, dan tiang pada satu sisi. `length` = panjang sisi, menghadap +Z lokal.
function Facade({ length, floors, lit }) {
  const bays = Math.floor(length / 3);
  const step = length / bays;
  return Array.from({ length: floors }, (_, f) =>
    Array.from({ length: bays }, (_, i) => {
      const x = -length / 2 + step * (i + 0.5);
      const y = f * 3.2;
      const door = f === 0 && i % 3 === 1;
      return (
        <group key={`${f}-${i}`} position={[x, y, 0]}>
          <Box at={[0, door ? 1.15 : 1.7, 0.04]} size={[door ? 1.2 : 1.6, door ? 2.3 : 1.2, 0.08]} color={door ? '#17663f' : GLASS} cast={false} />
          {lit && !door && (i + f) % 3 !== 0 && (
            <mesh position={[0, 1.7, 0.09]}>
              <planeGeometry args={[1.45, 1.05]} />
              <meshBasicMaterial color="#ffd27a" />
            </mesh>
          )}
          <Box at={[0, door ? 2.4 : 2.4, 0.08]} size={[1.8, 0.14, 0.16]} color="#f4f4ee" cast={false} />
          <Box at={[step / 2, 1.6, 0.5]} size={[0.22, 3.2, 0.22]} color={TRIM} />
        </group>
      );
    }),
  );
}

function Stairs() {
  return Array.from({ length: 10 }, (_, i) => (
    <Box key={i} at={[0, 0.16 + i * 0.32, -i * 0.4]} size={[1.4, 0.32, 0.45]} color="#d9d6b8" />
  ));
}

export function Building({ x, z, w, d, floors, roof, face, stairs, lit }) {
  const h = floors * 3.2;
  const alongZ = face !== 0;
  const length = alongZ ? d : w;
  const depth = alongZ ? w : d;
  return (
    <group position={[x, 0, z]}>
      <Box at={[0, h / 2, 0]} size={[w, h, d]} color={WALL} />
      <Box at={[0, 0.3, 0]} size={[w + 0.1, 0.6, d + 0.1]} color={TRIM} />
      <Roof w={w} d={d} y={h} color={roof} />
      <group rotation-y={alongZ ? (face * Math.PI) / 2 : 0}>
        <group position={[0, 0, depth / 2]}>
          <Facade length={length} floors={floors} lit={lit} />
          {floors > 1 && (
            <>
              <Box at={[0, 3.2, 0.55]} size={[length, 0.18, 1.1]} color="#e8e6d2" />
              <Box at={[0, 4.15, 1.05]} size={[length, 0.1, 0.08]} color={TRIM} />
            </>
          )}
          {stairs && (
            <group position={[length / 2 - 0.9, 0, 1.6]}>
              <group rotation-y={Math.PI / 2} position={[-1.8, 0, 0]}>
                <Stairs />
              </group>
            </group>
          )}
        </group>
      </group>
    </group>
  );
}

export function makeTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function arcText(ctx, text, cx, cy, radius, spread) {
  const step = spread / (text.length - 1);
  [...text].forEach((ch, i) => {
    const a = -spread / 2 + i * step;
    ctx.save();
    ctx.translate(cx + Math.sin(a) * radius, cy - Math.cos(a) * radius);
    ctx.rotate(a);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
}

// Gerbang lengkung sesuai tampak depan kampus.
export function Gate() {
  const [logo, setLogo] = useState(null);
  useEffect(() => {
    const img = new Image();
    img.onload = () => setLogo(img);
    img.src = '/logo.png';
  }, []);

  const arch = useMemo(
    () =>
      makeTexture(1024, 1024, (ctx) => {
        ctx.fillStyle = '#b4342a';
        ctx.fillRect(0, 0, 1024, 1024);
        ctx.fillStyle = '#2f9a5b';
        ctx.beginPath();
        ctx.arc(512, 512, 468, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 46px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        arcText(ctx, 'POLITEKNIK KESDAM VI BANJARMASIN', 512, 512, 415, 2.5);
        if (logo) ctx.drawImage(logo, 0, 0, logo.height, logo.height, 362, 160, 300, 300);
      }),
    [logo],
  );

  const band = useMemo(
    () =>
      makeTexture(1024, 112, (ctx) => {
        ctx.fillStyle = '#b4342a';
        ctx.fillRect(0, 0, 1024, 112);
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 66px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('KESDAM VI/MULAWARMAN', 512, 60);
      }),
    [],
  );

  return (
    <group position={[0, 0, 18]}>
      {[-3.6, 3.6].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Box at={[0, 2.2, 0]} size={[0.8, 4.4, 0.8]} color={TRIM} />
          <Box at={[0, 4.5, 0]} size={[1.1, 0.25, 1.1]} color="#d9b24c" />
        </group>
      ))}
      <mesh position={[0, 5.2, 0.32]}>
        <planeGeometry args={[8, 0.875]} />
        <meshBasicMaterial map={band} />
      </mesh>
      <Box at={[0, 5.2, 0]} size={[8, 0.875, 0.6]} color="#8f2a22" />
      {[0.06, -0.06].map((z) => (
        <mesh key={z} position={[0, 5.64, z]} rotation-y={z > 0 ? 0 : Math.PI}>
          <circleGeometry args={[3.6, 48, 0, Math.PI]} />
          <meshBasicMaterial map={arch} />
        </mesh>
      ))}
    </group>
  );
}

export function Fence() {
  const posts = [];
  for (let x = -30.5; x <= 20.5; x += 0.75) {
    if (Math.abs(x) < 4.2) continue;
    posts.push(x);
  }
  return (
    <group position={[0, 0, 18]}>
      {posts.map((x, i) => (
        <Box key={x} at={[x, i % 5 ? 0.75 : 0.95, 0]} size={i % 5 ? [0.14, 1.5, 0.14] : [0.42, 1.9, 0.42]} color={i % 5 ? '#9ccc52' : TRIM} cast={false} />
      ))}
      {[[-17.4, 26.4], [12.4, 16.4]].map(([x, w]) => (
        <Box key={x} at={[x, 1.25, 0]} size={[w, 0.12, 0.12]} color={TRIM} cast={false} />
      ))}
    </group>
  );
}

function Tree({ x, z }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.3, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, 2.6, 7]} />
        <meshLambertMaterial color="#6d5138" />
      </mesh>
      {[[0, 3.4, 0, 1.6], [0.9, 2.9, 0.3, 1.0], [-0.8, 3.0, -0.4, 1.1]].map(([a, b, c, r]) => (
        <mesh key={a} position={[a, b, c]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
          <meshLambertMaterial color="#3f7f3a" flatShading />
        </mesh>
      ))}
    </group>
  );
}

export function Car({ x, z, color }) {
  return (
    <group position={[x, 0, z]}>
      <Box at={[0, 0.65, 0]} size={[1.9, 0.7, 4]} color={color} />
      <Box at={[0, 1.25, -0.2]} size={[1.75, 0.6, 2.2]} color={GLASS} />
      <Box at={[0, 1.6, -0.2]} size={[1.8, 0.14, 2.1]} color={color} />
      {[[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]].map(([a, b]) => (
        <mesh key={`${a}${b}`} position={[a, 0.34, b]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.34, 0.34, 0.25, 14]} />
          <meshLambertMaterial color="#17181a" />
        </mesh>
      ))}
    </group>
  );
}

// Papan nama melayang di atas sebuah titik.
export function Label({ text, at }) {
  const texture = useMemo(
    () =>
      makeTexture(512, 128, (ctx) => {
        ctx.fillStyle = 'rgba(8,35,26,0.92)';
        ctx.roundRect(4, 4, 504, 120, 16);
        ctx.fill();
        ctx.fillStyle = '#f3f1e8';
        ctx.font = '600 54px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 256, 68, 470);
      }),
    [text],
  );
  return (
    <sprite position={at} scale={[4, 1, 1]}>
      <spriteMaterial map={texture} />
    </sprite>
  );
}

const flat = (w, d, color, x, y, z) => (
  <mesh rotation-x={-Math.PI / 2} position={[x, y, z]} receiveShadow>
    <planeGeometry args={[w, d]} />
    <meshLambertMaterial color={color} />
  </mesh>
);

export default function World({ onGround }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow onClick={onGround}>
        <planeGeometry args={[220, 220]} />
        <meshLambertMaterial color="#86a85a" />
      </mesh>
      {/* Lapisan jalan tidak ikut menangkap klik, klik diteruskan ke tanah. */}
      {flat(6.4, 78, '#8d8d88', 0, 0.02, -17)}
      {flat(19, 15, '#99978f', -12.6, 0.03, 9)}
      {flat(30, 8, '#8d8d88', -6, 0.04, -49)}
      {flat(220, 4, '#b9b5a8', 0, 0.05, 23)}
      {flat(220, 11, '#4b4e53', 0, 0.06, 31)}
      {flat(220, 0.25, '#e8e6da', 0, 0.07, 31)}
      {flat(220, 16, '#5f8b8a', 0, 0.05, 47)}

      {BUILDINGS.map((b) => <Building key={b.id} {...b} />)}
      <Gate />
      <Fence />
      {TREES.map(([x, z]) => <Tree key={`${x},${z}`} x={x} z={z} />)}
      {CARS.map(([x, z, c]) => <Car key={x} x={x} z={z} color={c} />)}

      {/* Tiang bendera dan papan biru di dekat gerbang. */}
      <Box at={[-6.5, 4, 14]} size={[0.14, 8, 0.14]} color="#d8d8d8" />
      <Box at={[-5.7, 7.6, 14]} size={[1.5, 0.45, 0.05]} color="#c62f2f" />
      <Box at={[-5.7, 7.15, 14]} size={[1.5, 0.45, 0.05]} color="#f4f4f4" />
      <Box at={[-4.9, 3, 19.4]} size={[0.9, 3.4, 0.16]} color="#1f4d9e" />
      <Box at={[-4.9, 0.7, 19.4]} size={[0.14, 1.4, 0.14]} color="#555a60" />
    </group>
  );
}
