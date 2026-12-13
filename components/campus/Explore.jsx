'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { POINTS, SPAWN, blocked } from './layout';
import World, { Label } from './World';
import Person from './Person';

export const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
};

// Mahasiswa lain yang berjalan bolak-balik.
const WALKERS = [
  { from: [1.8, -8], to: [1.8, -44], speed: 1.5, shirt: '#f4f4f0', pants: '#22303f' },
  { from: [-20, -49], to: [8, -49], speed: 1.2, shirt: '#cfe8d8', pants: '#14573a' },
  { from: [-19, 15], to: [-5, 4], speed: 1.0, shirt: '#e6c36a', pants: '#2b2b2b' },
];

function Walker({ from, to, speed, shirt, pants }) {
  const person = useRef();
  const t = useRef(Math.random());
  const dir = useRef(1);
  useFrame((_, delta) => {
    const dx = to[0] - from[0];
    const dz = to[1] - from[1];
    const length = Math.hypot(dx, dz);
    t.current += (dir.current * speed * Math.min(delta, 0.05)) / length;
    if (t.current > 1 || t.current < 0) {
      dir.current *= -1;
      t.current = THREE.MathUtils.clamp(t.current, 0, 1);
    }
    const root = person.current.root;
    root.position.set(from[0] + dx * t.current, 0, from[1] + dz * t.current);
    root.rotation.y = Math.atan2(dx * dir.current, dz * dir.current);
    person.current.walk(t.current * length * 3.6, 0.8);
  });
  return <Person ref={person} shirt={shirt} pants={pants} />;
}

function Player({ input, onNear }) {
  const person = useRef();
  const state = useRef({
    pos: new THREE.Vector2(...SPAWN), heading: Math.PI, phase: 0, look: 0, near: null, stuck: 0,
  });
  const { camera, size } = useThree();
  const eye = useRef(new THREE.Vector3(SPAWN[0], 6, SPAWN[1] + 12));

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const s = state.current;
    const i = input.current;

    const turn = (i.keys.has('left') ? 1 : 0) - (i.keys.has('right') ? 1 : 0) - i.stick.x;
    let move = (i.keys.has('up') ? 1 : 0) - (i.keys.has('down') ? 1 : 0) - i.stick.y;
    move = THREE.MathUtils.clamp(move, -1, 1);
    if (turn || move) i.path = [];
    s.heading += turn * 2.2 * delta;

    // Berjalan otomatis ke titik yang diketuk atau dipilih.
    if (i.path.length) {
      const [tx, tz] = i.path[0];
      const dx = tx - s.pos.x;
      const dz = tz - s.pos.y;
      if (Math.hypot(dx, dz) < 0.35) i.path.shift();
      else {
        const want = Math.atan2(dx, dz);
        const diff = Math.atan2(Math.sin(want - s.heading), Math.cos(want - s.heading));
        s.heading += diff * Math.min(1, delta * 8);
        move = 1;
      }
    }

    let moved = 0;
    if (move) {
      const step = move * (i.path.length ? 6.5 : 4.6) * delta;
      const nx = s.pos.x + Math.sin(s.heading) * step;
      const nz = s.pos.y + Math.cos(s.heading) * step;
      // Sumbu diperiksa terpisah supaya bisa menyusuri dinding.
      if (!blocked(nx, s.pos.y)) { moved += Math.abs(nx - s.pos.x); s.pos.x = nx; }
      if (!blocked(s.pos.x, nz)) { moved += Math.abs(nz - s.pos.y); s.pos.y = nz; }
    }

    // Jalur otomatis yang terhalang: langsung pindah ke tujuan terakhir.
    s.stuck = i.path.length && moved < 0.01 ? s.stuck + delta : 0;
    if (s.stuck > 0.5) {
      const [tx, tz] = i.path[i.path.length - 1];
      if (!blocked(tx, tz)) s.pos.set(tx, tz);
      i.path = [];
    }

    s.phase += moved * 3.4;
    const root = person.current.root;
    root.position.set(s.pos.x, 0, s.pos.y);
    root.rotation.y = s.heading;
    person.current.walk(s.phase, moved > 0.001 ? 1 : 0);

    // Kamera mengikuti dari belakang; seret layar untuk melihat sekeliling.
    if (move || turn) i.look = THREE.MathUtils.damp(i.look, 0, 3, delta);
    const a = s.heading + i.look;
    const tall = size.width < size.height;
    const back = tall ? 13 : 10;
    const height = (tall ? 7.5 : 5.2) + i.tilt;
    const target = new THREE.Vector3(s.pos.x - Math.sin(a) * back, height, s.pos.y - Math.cos(a) * back);
    eye.current.lerp(target, 1 - Math.exp(-6 * delta));
    camera.position.copy(eye.current);
    camera.lookAt(s.pos.x + Math.sin(a) * 4, 1.8, s.pos.y + Math.cos(a) * 4);

    const near = POINTS.find((p) => Math.hypot(p.pos[0] - s.pos.x, p.pos[1] - s.pos.y) < 4.5);
    if ((near?.id ?? null) !== s.near) {
      s.near = near?.id ?? null;
      onNear(near ?? null);
    }
    i.position = [s.pos.x, s.pos.y];
  });

  return <Person ref={person} />;
}

export function Joystick({ input }) {
  const knob = useRef();
  const move = (e) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / (r.width / 2);
    let y = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    const len = Math.max(1, Math.hypot(x, y));
    x /= len;
    y /= len;
    input.current.stick = { x, y };
    knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
  };
  const end = () => {
    input.current.stick = { x: 0, y: 0 };
    knob.current.style.transform = '';
  };
  return (
    <div
      className="stick"
      aria-hidden="true"
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span ref={knob} />
    </div>
  );
}

export default function Explore() {
  const input = useRef({ keys: new Set(), stick: { x: 0, y: 0 }, path: [], look: 0, tilt: 0, position: SPAWN });
  const drag = useRef(null);
  const [near, setNear] = useState(null);
  const [open, setOpen] = useState(null);
  const [supported, setSupported] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSupported(!!document.createElement('canvas').getContext('webgl2'));
    setReady(true);
  }, []);

  const goTo = useCallback((point) => {
    const [, z] = input.current.position;
    input.current.path = [[0, z], [0, point.pos[1]], [...point.pos]];
    input.current.look = 0;
    setOpen(null);
  }, []);

  useEffect(() => {
    const down = (e) => {
      if (e.code === 'Escape') return setOpen(null);
      if (e.code === 'KeyE' && near) return setOpen(near);
      const k = KEYS[e.code];
      if (!k) return;
      e.preventDefault();
      input.current.keys.add(k);
    };
    const up = (e) => input.current.keys.delete(KEYS[e.code]);
    const clear = () => input.current.keys.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
    };
  }, [near]);

  const onGround = (e) => {
    if (e.delta > 6) return; // gerakan seret, bukan ketukan
    input.current.path = [[e.point.x, e.point.z]];
  };

  const dragStart = (e) => { drag.current = { x: e.clientX, y: e.clientY }; };
  const dragMove = (e) => {
    if (!drag.current) return;
    input.current.look -= (e.clientX - drag.current.x) * 0.006;
    input.current.tilt = THREE.MathUtils.clamp(input.current.tilt + (e.clientY - drag.current.y) * 0.03, -2.5, 12);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const dragEnd = () => { drag.current = null; };

  return (
    <div className="explore">
      <header>
        <a className="back" href="/">Kembali ke beranda</a>
        <h1>Jelajahi kampus</h1>
      </header>

      {!ready && <p className="status" role="status">Memuat kampus 3D</p>}
      {ready && !supported && (
        <p className="status" role="alert">
          Perangkat ini tidak bisa menampilkan 3D. Informasi kampus tetap tersedia di <a href="/">beranda</a>.
        </p>
      )}

      {ready && supported && (
        <>
          <div
            className="stage"
            onPointerDown={dragStart}
            onPointerMove={dragMove}
            onPointerUp={dragEnd}
            onPointerCancel={dragEnd}
            onPointerLeave={dragEnd}
          >
            <Canvas shadows camera={{ fov: 55, far: 300 }} dpr={[1, 1.75]}>
              <color attach="background" args={['#bfdcef']} />
              <fog attach="fog" args={['#bfdcef', 60, 140]} />
              <hemisphereLight args={['#ffffff', '#6f7f55', 1.5]} />
              <directionalLight
                position={[25, 40, 20]}
                intensity={1.6}
                castShadow
                shadow-mapSize={[2048, 2048]}
                shadow-camera-left={-55}
                shadow-camera-right={55}
                shadow-camera-top={70}
                shadow-camera-bottom={-70}
              />
              <World onGround={onGround} />
              {POINTS.map((p) => (
                <Label key={p.id} text={p.nama} at={[p.pos[0], p.id === 'gerbang' ? 10.6 : 4.4, p.pos[1]]} />
              ))}
              {WALKERS.map((w) => <Walker key={w.shirt} {...w} />)}
              <Player input={input} onNear={setNear} />
            </Canvas>
          </div>

          <p className="help">
            Jalan: tombol panah atau WASD, ketuk tanah, atau geser tombol bulat. Seret layar untuk melihat sekeliling.
          </p>

          <nav aria-label="Antar ke tempat">
            {POINTS.map((p) => (
              <button key={p.id} onClick={() => goTo(p)}>{p.nama}</button>
            ))}
          </nav>

          <Joystick input={input} />

          {near && !open && (
            <button className="check" onClick={() => setOpen(near)}>Cek {near.nama}</button>
          )}

          {open && (
            <div className="card" role="dialog" aria-labelledby="card-title">
              <h2 id="card-title">{open.nama}</h2>
              <p>{open.teks}</p>
              <div>
                {open.link && <a className="btn" href={open.link.href}>{open.link.label}</a>}
                <button onClick={() => setOpen(null)} autoFocus>Tutup</button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
