'use client';

import { forwardRef, useImperativeHandle, useRef } from 'react';

const SKIN = '#c9946f';

function Limb({ joint, at, color, length, radius, end }) {
  return (
    <group ref={joint} position={at}>
      <mesh position={[0, -length / 2, 0]} castShadow>
        <capsuleGeometry args={[radius, length - radius, 6, 14]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      <mesh position={[0, -length, end.z]} scale={end.scale} castShadow>
        <sphereGeometry args={[radius, 14, 10]} />
        <meshStandardMaterial color={end.color} roughness={0.6} />
      </mesh>
    </group>
  );
}

// Mahasiswa berseragam dengan proporsi halus. Menghadap +Z.
const Figure = forwardRef(function Figure({ shirt = '#f7f5ee', pants = '#1f5c42' }, ref) {
  const root = useRef();
  const body = useRef();
  const legL = useRef();
  const legR = useRef();
  const armL = useRef();
  const armR = useRef();

  useImperativeHandle(ref, () => ({
    get root() {
      return root.current;
    },
    walk(phase, amount) {
      const s = Math.sin(phase) * 0.6 * amount;
      legL.current.rotation.x = s;
      legR.current.rotation.x = -s;
      armL.current.rotation.x = -s * 0.75;
      armR.current.rotation.x = s * 0.75;
      body.current.position.y = Math.abs(Math.cos(phase)) * 0.05 * amount;
      body.current.rotation.x = 0.06 * amount;
    },
  }));

  const shoe = { color: '#22211f', z: 0.06, scale: [1.15, 0.7, 1.7] };
  const hand = { color: SKIN, z: 0, scale: [1.1, 1.1, 1.1] };

  return (
    <group ref={root} scale={1.08}>
      <group ref={body}>
        <mesh position={[0, 1.2, 0]} scale={[1.15, 1, 0.82]} castShadow>
          <capsuleGeometry args={[0.21, 0.32, 8, 20]} />
          <meshStandardMaterial color={shirt} roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.73, 0]} castShadow>
          <sphereGeometry args={[0.175, 28, 20]} />
          <meshStandardMaterial color={SKIN} roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.765, -0.025]} castShadow>
          <sphereGeometry args={[0.192, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2.05]} />
          <meshStandardMaterial color="#211a16" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.22, -0.22]} scale={[1, 1.2, 0.6]} castShadow>
          <capsuleGeometry args={[0.14, 0.14, 6, 14]} />
          <meshStandardMaterial color="#b89454" roughness={0.6} />
        </mesh>
        <Limb joint={armL} at={[-0.31, 1.42, 0]} color={shirt} length={0.56} radius={0.065} end={hand} />
        <Limb joint={armR} at={[0.31, 1.42, 0]} color={shirt} length={0.56} radius={0.065} end={hand} />
      </group>
      <Limb joint={legL} at={[-0.12, 0.88, 0]} color={pants} length={0.8} radius={0.095} end={shoe} />
      <Limb joint={legR} at={[0.12, 0.88, 0]} color={pants} length={0.8} radius={0.095} end={shoe} />
    </group>
  );
});

export default Figure;
