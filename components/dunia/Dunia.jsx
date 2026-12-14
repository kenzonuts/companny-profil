'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { EffectComposer, N8AO, SMAA, TiltShift2, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeTexture } from '../campus/World';
import { Joystick, KEYS } from '../campus/Explore';
import Letters from './Letters';
import Figure from './Figure';
import Scenery, { BENCHES, CARS, LAMPS, TREES } from './Scenery';

const SPAWN = [0, 30.5];
const BOUNDS = { minX: -28, maxX: 27, minZ: 6, maxZ: 40 };
const HAZE = '#e6e2d3';

const POINTS = [
  {
    id: 'gerbang', nama: 'Gerbang utama', pos: [0, 18.5],
    teks: 'Jl. Mayjend Sutoyo S. No. 408, Banjarmasin. Kampus berada di bawah naungan Kodam VI/Mulawarman.',
    link: { label: 'Hubungi kampus', href: 'tel:0895356249292' },
  },
  {
    id: 'daftar', nama: 'Pendaftaran', pos: [0, 26.5],
    teks: 'Tiga jalur: reguler, umum, dan KIP Kuliah; tugas belajar TNI AD; serta khusus pekerja.',
    link: { label: 'Tanya lewat telepon', href: 'tel:0895356249292' },
  },
];

const rect = (x, z, w, d) => [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
const COLLIDERS = [
  rect(-3.8, 18, 1.2, 1.2),
  rect(3.8, 18, 1.2, 1.2),
  rect(-18.6, 18, 28, 0.5),
  rect(13.4, 18, 17.6, 0.5),
  ...TREES.map(([x, z]) => rect(x, z, 0.6, 0.6)),
  ...LAMPS.map(([x, z]) => rect(x, z, 0.3, 0.3)),
  ...CARS.map(([x, z]) => rect(x, z, 2, 4.2)),
  ...BENCHES.map(([x, z]) => rect(x, z, 2.2, 0.7)),
];
const blocked = (x, z, r = 0.4) =>
  x < BOUNDS.minX || x > BOUNDS.maxX || z < BOUNDS.minZ || z > BOUNDS.maxZ ||
  COLLIDERS.some(([a, b, c, d]) => x > a - r && x < b + r && z > c - r && z < d + r);

// Cahaya pantulan lembut dari ruangan studio bawaan three.js.
function Studio() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.26;
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Decal({ text, x, z, w, font, color = '#1f5c42', align = 'left', size = 66 }) {
  const texture = useMemo(
    () =>
      makeTexture(1024, 128, (ctx) => {
        ctx.fillStyle = color;
        ctx.font = `700 ${size}px ${font}`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = align;
        ctx.fillText(text, align === 'center' ? 512 : 8, 68, 1008);
      }),
    [text, color, font, align, size],
  );
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, 0.075, z]}>
      <planeGeometry args={[w, w / 8]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

const Strip = ({ w, d, x, z }) => (
  <mesh position={[x, 0.052, z]} receiveShadow>
    <boxGeometry args={[w, 0.02, d]} />
    <meshStandardMaterial color="#b89454" roughness={0.35} metalness={0.7} />
  </mesh>
);

// Tiga jalur pendaftaran sebagai garis kuningan tertanam di paving.
function Routes({ font }) {
  return [
    [27.6, 'Reguler, umum, KIP Kuliah'],
    [29.3, 'Tugas belajar TNI AD'],
    [31, 'Khusus pekerja'],
  ].map(([z, text], i) => {
    const end = -2.1 + i * 0.4;
    return (
      <group key={text}>
        <Strip w={end + 12} d={0.09} x={(end - 12) / 2} z={z} />
        <Strip w={0.09} d={z - 26.5} x={end} z={(z + 26.5) / 2} />
        <mesh position={[-12, 0.07, z]}>
          <cylinderGeometry args={[0.2, 0.2, 0.05, 24]} />
          <meshStandardMaterial color="#b89454" roughness={0.3} metalness={0.7} />
        </mesh>
        <Decal text={text} font={font} x={-6.8} z={z - 0.6} w={9.6} size={82} />
      </group>
    );
  });
}

function Pad({ at, radius = 1.6 }) {
  const ring = useRef();
  useFrame(({ clock }) => {
    ring.current.scale.setScalar(1 + Math.sin(clock.elapsedTime * 1.8) * 0.035);
  });
  return (
    <mesh ref={ring} rotation-x={-Math.PI / 2} position={[at[0], 0.08, at[1]]}>
      <ringGeometry args={[radius, radius + 0.1, 72]} />
      <meshStandardMaterial color="#b89454" roughness={0.3} metalness={0.6} />
    </mesh>
  );
}

function Passerby({ z, speed, shirt, offset }) {
  const person = useRef();
  useFrame(({ clock }) => {
    const x = ((clock.elapsedTime * speed + offset) % 64) - 32;
    person.current.root.position.set(x, 0.16, z);
    person.current.root.rotation.y = Math.PI / 2;
    person.current.walk(clock.elapsedTime * speed * 3.2, 0.8);
  });
  return <Figure ref={person} shirt={shirt} pants="#3c4a52" />;
}

function Player({ input, player, onNear, onMove, reduced, view }) {
  const person = useRef();
  const sun = useRef();
  const state = useRef({ x: SPAWN[0], z: SPAWN[1], heading: Math.PI, phase: 0, near: null, stuck: 0, intro: reduced ? 1 : 0, moved: false });
  const { camera, size } = useThree();
  const focus = useRef(new THREE.Vector3(SPAWN[0], 1.4, SPAWN[1] - 6));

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
      strength = 1;
      if (Math.hypot(dx, dz) < 0.3) {
        i.path.shift();
        strength = 0;
      }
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
      if (!s.moved) {
        s.moved = true;
        onMove();
      }
    }
    s.stuck = i.path.length && moved < 0.005 ? s.stuck + delta : 0;
    if (s.stuck > 0.6) i.path = [];

    s.phase += moved * 3.2;
    const ground = s.z > 33.3 && s.z < 35.9 ? 0.16 : 0.05;
    person.current.root.position.set(s.x, ground, s.z);
    person.current.root.rotation.y = s.heading;
    person.current.walk(s.phase, moved > 0.001 ? 1 : 0);
    Object.assign(player.current, { x: s.x, z: s.z, dx, dz, speed: moved > 0.001 ? (i.run ? 8 : 4.6) * strength : 0 });
    i.position = [s.x, s.z];

    // Pembukaan: kamera turun dari atas menuju gerbang.
    s.intro = Math.min(1, s.intro + delta / 3.2);
    const arrive = 1 - Math.pow(1 - s.intro, 3);
    const far = (size.width < size.height ? 1.45 : 0.9) * (1 + (1 - arrive) * 0.9);
    focus.current.lerp(new THREE.Vector3(s.x, 1.4, s.z - 6), 1 - Math.exp(-4 * delta));
    const f = focus.current;
    camera.position.set(f.x + 13 * far - (1 - arrive) * 14, f.y + 19 * far, f.z + 31 * far);
    if (view?.length === 6) {
      f.set(view[0], view[1], view[2]);
      camera.position.set(f.x + view[3], f.y + view[4], f.z + view[5]);
    }
    camera.lookAt(f);

    // Matahari ikut berpindah supaya bayangan tetap tajam.
    sun.current.position.set(f.x - 24, 19, f.z + 13);
    sun.current.target.position.copy(f);
    sun.current.target.updateMatrixWorld();

    const near = POINTS.find((p) => Math.hypot(p.pos[0] - s.x, p.pos[1] - s.z) < 2.3);
    if ((near?.id ?? null) !== s.near) {
      s.near = near?.id ?? null;
      onNear(near ?? null);
    }
  });

  return (
    <>
      <Figure ref={person} />
      <directionalLight
        ref={sun}
        color="#fff0d6"
        intensity={2.35}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
        shadow-radius={5}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-camera-far={90}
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
  const [env, setEnv] = useState(null);
  const [ready, setReady] = useState(false);
  const [walked, setWalked] = useState(false);

  useEffect(() => {
    const webgl = !!document.createElement('canvas').getContext('webgl2');
    document.fonts.ready.then(() => {
      setEnv({
        webgl,
        touch: window.matchMedia('(pointer: coarse)').matches,
        small: window.innerWidth < 900,
        // ?foto: adegan bersih tanpa antarmuka, untuk memotret gambar beranda.
        photo: new URLSearchParams(window.location.search).has('foto'),
        // ?foto=x,y,z,kx,ky,kz: titik bidik lalu jarak kamera darinya.
        view: new URLSearchParams(window.location.search).get('foto')?.split(',').map(Number),
        reduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        font: getComputedStyle(document.body).fontFamily,
      });
    });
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
    <div className={env?.photo ? 'dunia photo' : 'dunia'}>
      <header>
        <a className="mark" href="/" aria-label="Beranda Politeknik Kesdam VI Banjarmasin">
          <img src="/logo.png" width="250" height="58" alt="" />
        </a>
        <a className="call" href="tel:0895356249292">Hubungi kampus</a>
      </header>

      {env && !env.webgl && (
        <p className="veil" role="alert">
          Perangkat ini tidak bisa menampilkan 3D. Informasi kampus tersedia di <a href="/">beranda</a>.
        </p>
      )}
      {(!env || (env.webgl && !ready)) && <p className="veil" role="status">Memuat kampus</p>}

      {env?.webgl && (
        <>
          <div className="stage">
            <Canvas
              shadows
              camera={{ fov: 26, near: 1, far: 260, position: [20, 60, 90] }}
              dpr={[1, env.small ? 1.5 : 1.75]}
              gl={{ antialias: env.small, toneMapping: THREE.NeutralToneMapping }}
              onCreated={() => setReady(true)}
            >
              <color attach="background" args={[HAZE]} />
              <fog attach="fog" args={[HAZE, 80, 150]} />
              <Studio />
              <hemisphereLight args={['#f4f6ff', '#8f8a6c', 0.5]} />
              <Scenery onGround={onGround} font={env.font} />
              <Letters player={player} resetSignal={reset} />
              <Routes font={env.font} />
              <Pad at={POINTS[1].pos} />
              <Pad at={[0, 20.9]} radius={1.2} />
              <Decal text="DAFTAR" font={env.font} x={0} z={26.5} w={8} align="center" size={96} />
              <Passerby z={34.3} speed={1.5} shirt="#dfe9e2" offset={8} />
              <Passerby z={34.9} speed={1.1} shirt="#e8d9b0" offset={44} />
              <Player input={input} player={player} onNear={setNear} onMove={() => setWalked(true)} reduced={env.reduced || env.photo} view={env.view} />
              {!env.small && (
                <EffectComposer multisampling={0}>
                  <N8AO aoRadius={1.4} distanceFalloff={1} intensity={3} color="#26261a" halfRes />
                  <TiltShift2 blur={0.05} />
                  <Vignette offset={0.28} darkness={0.38} />
                  <ToneMapping mode={ToneMappingMode.NEUTRAL} />
                  <SMAA />
                </EffectComposer>
              )}
            </Canvas>
          </div>

          {!walked && (
            <p className="hint">
              {env.touch ? 'Ketuk tanah atau geser tombol bulat untuk berjalan' : 'Berjalan dengan tombol panah, lari dengan Shift'}
            </p>
          )}

          <nav aria-label="Pintasan">
            {POINTS.map((p) => (
              <button key={p.id} onClick={() => goTo(p)}>{p.nama}</button>
            ))}
            <button onClick={() => setReset((n) => n + 1)}>Susun huruf</button>
          </nav>

          {env.touch && <Joystick input={input} />}

          {near && !open && <button className="check" onClick={() => setOpen(near)}>Lihat {near.nama.toLowerCase()}</button>}

          {open && (
            <div className="card" role="dialog" aria-labelledby="card-title">
              <h2 id="card-title">{open.nama}</h2>
              <p>{open.teks}</p>
              <div>
                <a href={open.link.href}>{open.link.label}</a>
                <button onClick={() => setOpen(null)} autoFocus>Tutup</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
