'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { BUILDINGS } from '../campus/layout';
import { Building, Car, Fence, Gate, Label, makeTexture } from '../campus/World';
import { Joystick, KEYS } from '../campus/Explore';
import Person from '../campus/Person';
import Letters from './Letters';
import { Canopies, Grass } from './Foliage';

const SPAWN = [0, 30];
const LAMPS = [[-4.2, 20], [4.2, 20], [-4.2, 32.5], [4.2, 32.5], [-18.5, 32.5], [18.5, 32.5]];
const TREES = [
  [-19.5, 21, 1.15], [19.5, 22, 1.2], [18, 29, 0.9], [-21, 29.5, 1], [8, 12, 1.1], [13, 7, 1],
  [-13, 14, 0.9], [23, 14, 1.3], [-27, 22, 1.2], [26, 30, 1],
];
const CARS = [[-9, 10, '#b02a30'], [-12.4, 10, '#e9e9e6']];
const GRASS = [[-30, -3.6, 19, 25.5], [-30, -16, 25.5, 32.6], [3.6, 30, 19, 32.6], [-30, -16, 4, 17], [3.6, 30, 4, 17]];
const BOUNDS = { minX: -24, maxX: 24, minZ: 6, maxZ: 39 };

const POINTS = [
  {
    id: 'gerbang', nama: 'Gerbang utama', pos: [0, 18],
    teks: 'Jl. Mayjend Sutoyo S. No. 408, Banjarmasin. Kampus berada di bawah naungan Kodam VI/Mulawarman.',
    link: { label: 'Tanya lewat telepon', href: 'tel:0895356249292' },
  },
  {
    id: 'daftar', nama: 'Titik daftar', pos: [0, 26.5],
    teks: 'Tiga jalur pendaftaran: reguler, umum, dan KIP Kuliah; tugas belajar TNI AD; dan khusus pekerja.',
    link: { label: 'Tanya pendaftaran', href: 'tel:0895356249292' },
  },
];

const rect = (x, z, w, d) => [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
const COLLIDERS = [
  rect(-3.6, 18, 0.9, 0.9),
  rect(3.6, 18, 0.9, 0.9),
  rect(-17.4, 18, 27.2, 0.4),
  rect(12.4, 18, 17.2, 0.4),
  ...TREES.map(([x, z]) => rect(x, z, 0.7, 0.7)),
  ...LAMPS.map(([x, z]) => rect(x, z, 0.3, 0.3)),
  ...CARS.map(([x, z]) => rect(x, z, 2, 4.2)),
];
const blocked = (x, z, r = 0.4) =>
  x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ ||
  COLLIDERS.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r);

function Flat({ w, d, x, z, y, color, onClick }) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, y, z]} receiveShadow onClick={onClick}>
      <planeGeometry args={[w, d]} />
      <meshLambertMaterial color={color} />
    </mesh>
  );
}

// Tulisan yang dicat di tanah.
function GroundText({ text, x, z, w, color = '#fdf6e3' }) {
  const texture = useMemo(
    () =>
      makeTexture(1024, 128, (ctx) => {
        ctx.fillStyle = color;
        ctx.font = '700 72px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 8, 68, 1008);
      }),
    [text, color],
  );
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, 0.09, z]}>
      <planeGeometry args={[w, w / 8]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

function Routes() {
  const routes = [
    [27.3, '#f4c65d', 'Reguler, umum, KIP Kuliah'],
    [29.3, '#5ecf94', 'Tugas belajar TNI AD'],
    [31.3, '#f08a6a', 'Khusus pekerja'],
  ];
  return routes.map(([z, color, text], i) => {
    const end = -2.2 + i * 0.45;
    return (
      <group key={text}>
        <Flat w={end + 14} d={0.16} x={(end - 14) / 2} z={z} y={0.075 + i * 0.002} color={color} />
        <Flat w={0.16} d={z - 26.5} x={end} z={(z + 26.5) / 2} y={0.076 + i * 0.002} color={color} />
        <mesh rotation-x={-Math.PI / 2} position={[-14, 0.085, z]}>
          <circleGeometry args={[0.32, 20]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <GroundText text={text} x={-9.4} z={z - 0.62} w={8} />
      </group>
    );
  });
}

function Pad({ at, color }) {
  const ring = useRef();
  useFrame(({ clock }) => {
    ring.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2.2) * 0.06);
  });
  return (
    <mesh ref={ring} rotation-x={-Math.PI / 2} position={[at[0], 0.1, at[1]]}>
      <ringGeometry args={[1.5, 1.75, 48]} />
      <meshBasicMaterial color={color} transparent opacity={0.9} />
    </mesh>
  );
}

function Lamp({ x, z, glow, light }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 3.2, 8]} />
        <meshLambertMaterial color="#24362d" />
      </mesh>
      <mesh position={[0, 3.35, 0]}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshBasicMaterial color="#ffe3a3" toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.11, 0]}>
        <planeGeometry args={[5, 5]} />
        <meshBasicMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {light && <pointLight position={[0, 3.2, 0]} color="#ffbe62" intensity={14} distance={11} />}
    </group>
  );
}

function Flag() {
  const cloth = useRef();
  useFrame(({ clock }) => {
    const p = cloth.current.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 1.1;
      p.setZ(i, Math.sin(x * 2.6 - clock.elapsedTime * 4) * 0.12 * x);
    }
    p.needsUpdate = true;
  });
  const texture = useMemo(
    () =>
      makeTexture(8, 8, (ctx) => {
        ctx.fillStyle = '#c9262c';
        ctx.fillRect(0, 0, 8, 4);
        ctx.fillStyle = '#f7f4ee';
        ctx.fillRect(0, 4, 8, 4);
      }),
    [],
  );
  return (
    <group position={[-7, 0, 15]}>
      <mesh position={[0, 4, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 8, 8]} />
        <meshLambertMaterial color="#e4e0d6" />
      </mesh>
      <mesh ref={cloth} position={[1.15, 7.2, 0]}>
        <planeGeometry args={[2.2, 1.4, 20, 2]} />
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Scenery({ onGround }) {
  const glow = useMemo(
    () =>
      makeTexture(128, 128, (ctx) => {
        const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, 'rgba(255,185,90,0.55)');
        g.addColorStop(1, 'rgba(255,185,90,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
      }),
    [],
  );
  return (
    <group>
      <Flat w={260} d={260} x={0} z={0} y={0} color="#7ea35c" onClick={onGround} />
      <Flat w={6.4} d={28} x={0} z={19} y={0.02} color="#c9ae8c" />
      <Flat w={32} d={10} x={-1} z={28.5} y={0.015} color="#b08f72" />
      <Flat w={260} d={2.4} x={0} z={34} y={0.04} color="#d8c3a2" />
      <Flat w={260} d={7} x={0} z={38.7} y={0.05} color="#56505a" />
      {Array.from({ length: 24 }, (_, i) => (
        <Flat key={i} w={1.8} d={0.2} x={-46 + i * 4} z={38.7} y={0.06} color="#efe3c4" />
      ))}
      <Flat w={260} d={20} x={0} z={53} y={0.045} color="#6f8d8c" />

      <Gate />
      <Fence />
      {BUILDINGS.map((b) => <Building key={b.id} {...b} lit />)}
      {CARS.map(([x, z, c]) => <Car key={x} x={x} z={z} color={c} />)}
      {LAMPS.map(([x, z], i) => <Lamp key={`${x},${z}`} x={x} z={z} glow={glow} light={i < 4} />)}
      <Flag />
      <Grass areas={GRASS} count={9000} />
      <Canopies trees={TREES} />
      <Routes />
    </group>
  );
}

function Passerby({ z, speed, shirt, offset }) {
  const person = useRef();
  useFrame(({ clock }) => {
    const x = ((clock.elapsedTime * speed + offset) % 70) - 35;
    person.current.root.position.set(x, 0, z);
    person.current.root.rotation.y = Math.PI / 2;
    person.current.walk(clock.elapsedTime * speed * 3.4, 0.8);
  });
  return <Person ref={person} shirt={shirt} pants="#22303f" />;
}

function Player({ input, player, onNear }) {
  const person = useRef();
  const state = useRef({ x: SPAWN[0], z: SPAWN[1], heading: Math.PI, phase: 0, near: null, stuck: 0 });
  const sun = useRef();
  const { camera, size } = useThree();
  const focus = useRef(new THREE.Vector3(SPAWN[0], 0.8, SPAWN[1] - 5));

  useFrame((_, raw) => {
    const delta = Math.min(raw, 0.05);
    const s = state.current;
    const i = input.current;

    // Arah mengikuti layar: atas = menjauh dari kamera.
    const sx = (i.keys.has('right') ? 1 : 0) - (i.keys.has('left') ? 1 : 0) + i.stick.x;
    const sy = (i.keys.has('up') ? 1 : 0) - (i.keys.has('down') ? 1 : 0) - i.stick.y;
    let dx = sx * 0.925 - sy * 0.38;
    let dz = -sx * 0.38 - sy * 0.925;
    let strength = Math.min(1, Math.hypot(sx, sy));
    if (strength > 0.1) i.path = [];
    else if (i.path.length) {
      const [tx, tz] = i.path[0];
      dx = tx - s.x;
      dz = tz - s.z;
      if (Math.hypot(dx, dz) < 0.3) {
        i.path.shift();
        strength = 0;
      } else strength = 1;
    } else strength = 0;

    let moved = 0;
    if (strength > 0) {
      const length = Math.hypot(dx, dz) || 1;
      dx /= length;
      dz /= length;
      const step = strength * (i.run ? 8 : 4.6) * delta;
      if (!blocked(s.x + dx * step, s.z)) { moved += Math.abs(dx * step); s.x += dx * step; }
      if (!blocked(s.x, s.z + dz * step)) { moved += Math.abs(dz * step); s.z += dz * step; }
      const diff = Math.atan2(dx, dz) - s.heading;
      s.heading += Math.atan2(Math.sin(diff), Math.cos(diff)) * Math.min(1, delta * 12);
    }
    s.stuck = i.path.length && moved < 0.005 ? s.stuck + delta : 0;
    if (s.stuck > 0.6) i.path = [];

    s.phase += moved * 3.4;
    person.current.root.position.set(s.x, 0, s.z);
    person.current.root.rotation.y = s.heading;
    person.current.walk(s.phase, moved > 0.001 ? 1 : 0);
    Object.assign(player.current, { x: s.x, z: s.z, dx, dz, speed: moved > 0.001 ? (i.run ? 8 : 4.6) * strength : 0 });
    i.position = [s.x, s.z];

    const far = size.width < size.height ? 1.45 : 1;
    focus.current.lerp(new THREE.Vector3(s.x, 0.8, s.z - 5), 1 - Math.exp(-5 * delta));
    const f = focus.current;
    camera.position.set(f.x + 9 * far, f.y + 16 * far, f.z + 22 * far);
    camera.lookAt(f);
    // Matahari ikut berpindah supaya bayangan tetap tajam di sekitar orang.
    sun.current.position.set(f.x - 26, 17, f.z + 12);
    sun.current.target.position.copy(f);
    sun.current.target.updateMatrixWorld();

    const near = POINTS.find((p) => Math.hypot(p.pos[0] - s.x, p.pos[1] - s.z) < 2.4);
    if ((near?.id ?? null) !== s.near) {
      s.near = near?.id ?? null;
      onNear(near ?? null);
    }
  });

  return (
    <>
      <Person ref={person} />
      <directionalLight
        ref={sun}
        color="#ffd2a0"
        intensity={2.3}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={28}
        shadow-camera-bottom={-28}
      />
    </>
  );
}

export default function Dunia() {
  const input = useRef({ keys: new Set(), stick: { x: 0, y: 0 }, path: [], run: false, position: SPAWN });
  const player = useRef({ x: SPAWN[0], z: SPAWN[1], dx: 0, dz: -1, speed: 0 });
  const [near, setNear] = useState(null);
  const [open, setOpen] = useState(null);
  const [reset, setReset] = useState(0);
  const [supported, setSupported] = useState(null);

  useEffect(() => {
    setSupported(!!document.createElement('canvas').getContext('webgl2'));
  }, []);

  useEffect(() => {
    const down = (e) => {
      input.current.run = e.shiftKey;
      if (e.code === 'Escape') return setOpen(null);
      if (e.code === 'KeyE' && near) return setOpen(near);
      if (!KEYS[e.code]) return;
      e.preventDefault();
      input.current.keys.add(KEYS[e.code]);
    };
    const up = (e) => {
      input.current.run = e.shiftKey;
      input.current.keys.delete(KEYS[e.code]);
    };
    const clear = () => { input.current.keys.clear(); input.current.run = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, [near]);

  const goTo = useCallback((point) => {
    const [, z] = input.current.position;
    input.current.path = [[0, z], [...point.pos]];
    setOpen(null);
  }, []);

  const onGround = (e) => {
    input.current.path = [[e.point.x, e.point.z]];
  };

  return (
    <div className="explore dunia">
      <header>
        <a className="back" href="/">Kembali ke beranda</a>
        <h1>Politeknik Kesdam VI Banjarmasin</h1>
      </header>

      {supported === null && <p className="status" role="status">Memuat kampus 3D</p>}
      {supported === false && (
        <p className="status" role="alert">
          Perangkat ini tidak bisa menampilkan 3D. Informasi kampus tersedia di <a href="/">beranda</a>.
        </p>
      )}

      {supported && (
        <>
          <div className="stage">
            <Canvas shadows camera={{ fov: 34, far: 260, position: [8, 15, 46] }} dpr={[1, 1.75]}>
              <fog attach="fog" args={['#e7a883', 46, 100]} />
              <hemisphereLight args={['#fff0dc', '#6d7ba6', 1.55]} />
              <Scenery onGround={onGround} />
              <Letters player={player} resetSignal={reset} />
              <Pad at={POINTS[1].pos} color="#ffd36b" />
              <Pad at={[0, 20.6]} color="#fff3cf" />
              <GroundText text="DAFTAR" x={2.3} z={26.5} w={6.4} color="#4a2f16" />
              <Label text="Bagian dalam menyusul" at={[0, 3, 7]} />
              <Passerby z={34} speed={1.6} shirt="#cfe8d8" offset={8} />
              <Passerby z={33.6} speed={1.1} shirt="#e6c36a" offset={46} />
              <Player input={input} player={player} onNear={setNear} />
            </Canvas>
          </div>

          <p className="help">Jalan: panah atau WASD, ketuk tanah, atau tombol bulat. Tahan Shift untuk lari. Coba tabrak hurufnya.</p>

          <nav aria-label="Pintasan">
            {POINTS.map((p) => (
              <button key={p.id} onClick={() => goTo(p)}>{p.nama}</button>
            ))}
            <button onClick={() => setReset((n) => n + 1)}>Tegakkan huruf</button>
          </nav>

          <Joystick input={input} />

          {near && !open && <button className="check" onClick={() => setOpen(near)}>Cek {near.nama}</button>}

          {open && (
            <div className="card" role="dialog" aria-labelledby="card-title">
              <h2 id="card-title">{open.nama}</h2>
              <p>{open.teks}</p>
              <div>
                <a className="btn" href={open.link.href}>{open.link.label}</a>
                <button onClick={() => setOpen(null)} autoFocus>Tutup</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
