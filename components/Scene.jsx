'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildShapes } from './shapes';

// Posisi objek per bagian di layar lebar: berlawanan dengan sisi teksnya.
const SIDE = [1, -1, 1, -1, 1, 0];
const LIFT = [0, 0, 0, 0, 0, -1.25];

const vertexShader = /* glsl */ `
  attribute vec3 aTo;
  attribute vec3 aEcg;
  attribute vec3 cFrom;
  attribute vec3 cTo;
  attribute float aRand;
  uniform float uMix;
  uniform float uIntro;
  uniform float uTime;
  uniform float uDrift;
  uniform float uSize;
  varying vec3 vColor;
  void main() {
    float m = smoothstep(aRand * 0.25, 0.75 + aRand * 0.25, uMix);
    vec3 p = mix(position, aTo, m);
    float scatter = sin(m * 3.14159);
    p += vec3(sin(aRand * 40.0), cos(aRand * 71.0), sin(aRand * 97.0)) * scatter * 0.55;
    float intro = smoothstep(aRand * 0.3, 0.7 + aRand * 0.3, uIntro);
    p = mix(aEcg, p, intro);
    p += vec3(sin(uTime * 0.7 + aRand * 50.0), cos(uTime * 0.6 + aRand * 30.0), 0.0) * 0.012 * uDrift;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (0.75 + aRand * 0.6) / -mv.z;
    vColor = mix(cFrom, cTo, m);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    gl_FragColor = vec4(vColor, smoothstep(0.5, 0.25, d));
    #include <colorspace_fragment>
  }
`;

// Indeks bagian yang sedang dilihat, dengan pecahan untuk transisinya.
function scrollIndex() {
  const els = document.querySelectorAll('[data-scene]');
  const y = window.scrollY;
  for (let i = els.length - 1; i >= 0; i--) {
    const top = els[i].offsetTop - els[0].offsetTop;
    if (y >= top) {
      if (i === els.length - 1) return i;
      const next = els[i + 1].offsetTop - els[0].offsetTop;
      return i + (y - top) / (next - top);
    }
  }
  return 0;
}

function Particles({ shapes, reduced }) {
  const group = useRef();
  const points = useRef();
  const segment = useRef(-1);
  const elapsed = useRef(0);
  const { size, gl } = useThree();

  const { geometry, uniforms } = useMemo(() => {
    const count = shapes[0].pos.length / 3;
    const g = new THREE.BufferGeometry();
    const attr = (a, n = 3) => new THREE.BufferAttribute(a, n);
    g.setAttribute('position', attr(shapes[0].pos.slice()));
    g.setAttribute('aTo', attr(shapes[1].pos.slice()));
    g.setAttribute('cFrom', attr(shapes[0].col.slice()));
    g.setAttribute('cTo', attr(shapes[1].col.slice()));
    g.setAttribute('aEcg', attr(shapes[shapes.length - 1].pos.slice()));
    g.setAttribute('aRand', attr(Float32Array.from({ length: count }, Math.random), 1));
    return {
      geometry: g,
      uniforms: {
        uMix: { value: 0 }, uIntro: { value: reduced ? 1 : 0 }, uTime: { value: 0 },
        uDrift: { value: reduced ? 0 : 1 }, uSize: { value: 30 },
      },
    };
  }, [shapes, reduced]);

  useEffect(() => {
    segment.current = -1;
    return () => geometry.dispose();
  }, [geometry]);

  useFrame((state, delta) => {
    const u = points.current.material.uniforms;
    elapsed.current += delta;
    const f = Math.min(scrollIndex(), shapes.length - 1);
    const i = Math.min(Math.floor(f), shapes.length - 2);
    const t = THREE.MathUtils.smoothstep(f - i, 0.15, 0.85);

    if (segment.current !== i) {
      segment.current = i;
      const set = (name, data) => {
        const a = geometry.attributes[name];
        a.array.set(data);
        a.needsUpdate = true;
      };
      set('position', shapes[i].pos);
      set('aTo', shapes[i + 1].pos);
      set('cFrom', shapes[i].col);
      set('cTo', shapes[i + 1].col);
    }

    u.uMix.value = t;
    u.uTime.value = elapsed.current;
    u.uIntro.value = Math.min(1, reduced ? 1 : Math.max(0, elapsed.current - 0.5) / 2.2);

    const narrow = size.width < 900;
    const viewWidth = state.viewport.width;
    const x = narrow ? 0 : THREE.MathUtils.lerp(SIDE[i], SIDE[i + 1], t) * Math.min(2.1, viewWidth * 0.26);
    const y = THREE.MathUtils.lerp(LIFT[i], LIFT[i + 1], t) * (narrow ? 0 : 1) + (narrow ? 0.95 : 0);
    const scale = narrow ? Math.min(0.72, viewWidth / 3.8) : Math.min(1, viewWidth / 8.6);
    u.uSize.value = (narrow ? 26 : 34) * gl.getPixelRatio() * (size.height / 800);

    const g = group.current;
    const beat = !reduced && Math.round(f) === 1 ? Math.pow(Math.max(0, Math.sin(elapsed.current * 5)), 12) * 0.06 : 0;
    g.position.set(x, y, 0);
    g.scale.setScalar(scale * (1 + beat));
    if (!reduced) {
      const sway = Math.sin(elapsed.current * 0.35) * 0.28;
      g.rotation.y = THREE.MathUtils.damp(g.rotation.y, sway + state.pointer.x * 0.55, 3, delta);
      g.rotation.x = THREE.MathUtils.damp(g.rotation.x, -state.pointer.y * 0.25, 3, delta);
    }
  });

  return (
    <group ref={group}>
      <points ref={points} geometry={geometry} frustumCulled={false}>
        <shaderMaterial
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={uniforms}
          transparent
          depthWrite={false}
        />
      </points>
    </group>
  );
}

export default function Scene() {
  const [shapes, setShapes] = useState(null);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (!document.createElement('canvas').getContext('webgl2')) {
      setFailed(true);
      return;
    }
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const image = new Image();
    image.onload = () => setShapes(buildShapes(image, window.innerWidth < 900 ? 9000 : 20000));
    image.onerror = () => setFailed(true);
    image.src = '/logo.png';
  }, []);

  if (failed) {
    return (
      <p className="scene-note" role="status">
        Animasi 3D tidak bisa dimuat di perangkat ini. Seluruh informasi tetap bisa dibaca.
      </p>
    );
  }
  if (!shapes) return <p className="scene-note" role="status">Memuat animasi</p>;

  return (
    <div className="scene" aria-hidden="true">
      {/* eventSource = body supaya gerak mouse terbaca walau kanvas ada di belakang teks */}
      <Canvas
        camera={{ position: [0, 0, 6], fov: 42 }}
        dpr={[1, 2]}
        eventSource={document.body}
        eventPrefix="client"
      >
        <Particles shapes={shapes} reduced={reduced} />
      </Canvas>
    </div>
  );
}
