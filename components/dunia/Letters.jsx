'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

// Bentuk huruf buatan sendiri pada kisi 10 x 14: [garis luar, lubang].
const GLYPHS = {
  P: ['0,0 3,0 3,5 8,5 10,7 10,12 8,14 0,14', '3,8 7,8 7,11 3,11'],
  O: ['2,0 8,0 10,2 10,12 8,14 2,14 0,12 0,2', '3,3 7,3 7,11 3,11'],
  L: ['0,0 9,0 9,3 3,3 3,14 0,14'],
  T: ['3.5,0 6.5,0 6.5,11 10,11 10,14 0,14 0,11 3.5,11'],
  E: ['0,0 9,0 9,3 3,3 3,5.5 8,5.5 8,8.5 3,8.5 3,11 9,11 9,14 0,14'],
  K: ['0,0 3,0 3,5 4,5.8 7,0 10.5,0 6,8 10.5,14 7,14 3,8.5 3,14 0,14'],
  S: ['0,0 8,0 10,2 10,6.5 8,8.5 3,8.5 3,11 10,11 10,14 2,14 0,12 0,7.5 2,5.5 7,5.5 7,3 0,3'],
  D: ['0,0 7,0 10,3 10,11 7,14 0,14', '3,3 7,3 7,11 3,11'],
  A: ['0,0 3,0 3,4 7,4 7,0 10,0 10,11 7,14 3,14 0,11', '3,7 7,7 7,11 3,11'],
  M: ['0,0 3,0 3,8.5 6,5 9,8.5 9,0 12,0 12,14 9,14 6,10 3,14 0,14'],
  V: ['3.5,0 6.5,0 10,14 6.8,14 5,5 3.2,14 0,14'],
  I: ['0,0 3,0 3,14 0,14'],
};

const UNIT = 0.13;
const DEPTH = 0.55;

const points = (text) => text.split(' ').map((p) => new THREE.Vector2(...p.split(',').map((n) => n * UNIT)));

function glyph(char) {
  const [outer, hole] = GLYPHS[char];
  const shape = new THREE.Shape(points(outer));
  if (hole) shape.holes.push(new THREE.Path(points(hole)));
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: DEPTH, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2,
  });
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  geometry.translate(-(min.x + max.x) / 2, -min.y, -DEPTH / 2);
  return { geometry, width: max.x - min.x };
}

function layoutWord(text, startX, z) {
  let x = startX;
  const out = [];
  for (const char of text) {
    if (char === ' ') {
      x += 0.8;
      continue;
    }
    const g = glyph(char);
    out.push({ ...g, home: [x + g.width / 2, z] });
    x += g.width + 0.22;
  }
  return out;
}

const fresh = (home) => ({ x: home[0], z: home[1], vx: 0, vz: 0, angle: 0, spin: 0, dx: 0, dz: 1, touched: false });

export default function Letters({ player, resetSignal }) {
  const letters = useMemo(() => [...layoutWord('POLTEKKES', -17.4, 23.2), ...layoutWord('KESDAM VI', 4.8, 23.2)], []);
  const bodies = useRef(letters.map((l) => fresh(l.home)));
  const meshes = useRef([]);
  const axis = useRef(new THREE.Vector3());

  useEffect(() => {
    bodies.current = letters.map((l) => fresh(l.home));
  }, [resetSignal, letters]);

  useFrame((_, raw) => {
    const delta = Math.min(raw, 0.05);
    const p = player.current;
    letters.forEach((letter, i) => {
      const b = bodies.current[i];
      // Tersenggol orang: roboh searah langkah, atau terdorong kalau sudah rebah.
      const near = Math.abs(p.x - b.x) < letter.width / 2 + 0.35 && Math.abs(p.z - b.z) < 0.75;
      if (near && p.speed > 0.5 && !b.touched) {
        if (b.angle < 0.3) {
          b.dx = p.dx;
          b.dz = p.dz;
          b.spin = 1.4 + p.speed * 0.25;
        }
        b.vx = p.dx * p.speed * 0.55;
        b.vz = p.dz * p.speed * 0.55;
      }
      b.touched = near;

      if (b.spin !== 0 || (b.angle > 0 && b.angle < Math.PI / 2)) {
        b.spin += 9 * Math.sin(Math.max(b.angle, 0.2)) * delta;
        b.angle += b.spin * delta;
        if (b.angle >= Math.PI / 2) {
          b.angle = Math.PI / 2;
          b.spin = Math.abs(b.spin) > 1.5 ? -b.spin * 0.22 : 0;
        }
      }
      b.x += b.vx * delta;
      b.z += b.vz * delta;
      const drag = Math.exp(-4 * delta);
      b.vx *= drag;
      b.vz *= drag;

      const mesh = meshes.current[i];
      axis.current.set(b.dz, 0, -b.dx).normalize();
      mesh.quaternion.setFromAxisAngle(axis.current, b.angle);
      const lift = (Math.abs(b.dx) * letter.width + Math.abs(b.dz) * DEPTH) / 2;
      mesh.position.set(b.x, Math.sin(b.angle) * lift + 0.07, b.z);
    });
  });

  return letters.map((letter, i) => (
    <mesh
      key={i}
      ref={(el) => (meshes.current[i] = el)}
      geometry={letter.geometry}
      position={[letter.home[0], 0.05, letter.home[1]]}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial attach="material-0" color="#1f5c42" roughness={0.55} />
      <meshStandardMaterial attach="material-1" color="#b89454" roughness={0.35} metalness={0.7} />
    </mesh>
  ));
}
