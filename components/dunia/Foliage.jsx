'use client';

import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

// Angka acak yang tetap, supaya taman tidak berubah tiap dimuat.
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// Material yang bergoyang tertiup angin. `bend` = seberapa jauh ujungnya bergerak.
function useWind(bend, side = THREE.DoubleSide) {
  const time = useRef({ value: 0 });
  const material = useMemo(() => {
    const m = new THREE.MeshLambertMaterial({ side });
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time.current;
      shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 base = instanceMatrix[3].xyz;
        float wave = sin(uTime * 1.6 + base.x * 0.7 + base.z * 0.5);
        transformed.x += wave * ${bend.toFixed(3)} * max(position.y + 0.2, 0.0);
        transformed.z += wave * ${(bend * 0.5).toFixed(3)} * max(position.y + 0.2, 0.0);`,
      );
    };
    return m;
  }, [bend, side]);
  useFrame(({ clock }) => {
    time.current.value = clock.elapsedTime;
  });
  return material;
}

function Instances({ geometry, material, items, ...rest }) {
  const ref = useRef();
  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    items.forEach((it, i) => {
      dummy.position.set(...it.p);
      dummy.rotation.set(...it.r);
      dummy.scale.setScalar(it.s);
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
      ref.current.setColorAt(i, color.set(it.c));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geometry, material, items.length]} {...rest} />;
}

export function Grass({ areas, count }) {
  // Dua sisi dibuat lewat indeks supaya sisi belakang tidak menjadi gelap.
  const material = useWind(0.22, THREE.FrontSide);
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.07, 0, 0, 0.07, 0, 0, 0, 0.32, 0], 3));
    g.setIndex([0, 1, 2, 2, 1, 0]);
    // Normal menghadap ke atas supaya rumput seterang tanah.
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    return g;
  }, []);
  const items = useMemo(() => {
    const random = seeded(7);
    const colors = ['#a9bd5c', '#c2c566', '#93ae52', '#d0c46c'];
    const size = areas.map(([x0, x1, z0, z1]) => (x1 - x0) * (z1 - z0));
    const total = size.reduce((a, b) => a + b, 0);
    return areas.flatMap(([x0, x1, z0, z1], a) => {
      const clumps = Math.round((count * size[a]) / total / 5);
      return Array.from({ length: clumps }, () => {
        const x = x0 + random() * (x1 - x0);
        const z = z0 + random() * (z1 - z0);
        const c = colors[Math.floor(random() * colors.length)];
        return Array.from({ length: 5 }, () => ({
          p: [x + (random() - 0.5) * 0.4, 0, z + (random() - 0.5) * 0.4],
          r: [0, random() * Math.PI, (random() - 0.5) * 0.35],
          s: 0.6 + random() * 0.8,
          c,
        }));
      }).flat();
    });
  }, [areas, count]);
  return <Instances geometry={geometry} material={material} items={items} receiveShadow />;
}

// Pohon rindang: tajuknya ratusan lembar daun kecil.
export function Canopies({ trees }) {
  const material = useWind(0.14);
  const geometry = useMemo(() => new THREE.CircleGeometry(0.3, 5), []);
  const leaves = useMemo(() => {
    const random = seeded(23);
    const colors = ['#3f7a35', '#568f38', '#7a9c3b', '#2f6531'];
    return trees.flatMap(([x, z, size = 1]) =>
      [[0, 3.6, 0, 1.6], [1.1, 3.0, 0.3, 1.0], [-1.0, 3.1, -0.3, 1.1], [0.2, 4.4, -0.2, 1.0]].flatMap(([cx, cy, cz, r]) =>
        Array.from({ length: Math.round(110 * r) }, () => {
          const u = random() * 2 - 1;
          const a = random() * Math.PI * 2;
          const k = Math.sqrt(1 - u * u) * r * size * (0.75 + random() * 0.3);
          return {
            p: [x + cx * size + Math.cos(a) * k, cy * size + u * r * size * 0.8, z + cz * size + Math.sin(a) * k],
            r: [random() * 3, random() * 3, random() * 3],
            s: (0.7 + random() * 0.6) * size,
            c: colors[Math.floor(random() * colors.length)],
          };
        }),
      ),
    );
  }, [trees]);
  return (
    <group>
      <Instances geometry={geometry} material={material} items={leaves} castShadow />
      {trees.map(([x, z, size = 1]) => (
        <mesh key={`${x},${z}`} position={[x, 1.4 * size, z]} castShadow>
          <cylinderGeometry args={[0.16 * size, 0.32 * size, 2.8 * size, 8]} />
          <meshLambertMaterial color="#6b4a33" />
        </mesh>
      ))}
    </group>
  );
}
