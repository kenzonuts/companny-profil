'use client';

import { forwardRef, useImperativeHandle, useRef } from 'react';

function Limb({ joint, at, color, length, width, foot }) {
  return (
    <group ref={joint} position={at}>
      <mesh position={[0, -length / 2, 0]} castShadow>
        <boxGeometry args={[width, length, width]} />
        <meshLambertMaterial color={color} />
      </mesh>
      {foot && (
        <mesh position={[0, -length, 0.07]} castShadow>
          <boxGeometry args={[width + 0.02, 0.12, width + 0.16]} />
          <meshLambertMaterial color={foot} />
        </mesh>
      )}
    </group>
  );
}

// Orang sederhana dengan ayunan tangan dan kaki. Menghadap +Z.
const Person = forwardRef(function Person({ shirt = '#f4f4f0', pants = '#14573a', hair = '#1d1712' }, ref) {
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
      const s = Math.sin(phase) * 0.7 * amount;
      legL.current.rotation.x = s;
      legR.current.rotation.x = -s;
      armL.current.rotation.x = -s * 0.8;
      armR.current.rotation.x = s * 0.8;
      body.current.position.y = Math.abs(Math.cos(phase)) * 0.06 * amount;
    },
  }));

  return (
    <group ref={root}>
      <group ref={body}>
        <mesh position={[0, 1.14, 0]} castShadow>
          <capsuleGeometry args={[0.23, 0.34, 4, 12]} />
          <meshLambertMaterial color={shirt} />
        </mesh>
        <mesh position={[0, 1.68, 0]} castShadow>
          <sphereGeometry args={[0.19, 18, 14]} />
          <meshLambertMaterial color="#d9a47c" />
        </mesh>
        <mesh position={[0, 1.73, -0.03]}>
          <sphereGeometry args={[0.205, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.1]} />
          <meshLambertMaterial color={hair} />
        </mesh>
        {/* tas ransel */}
        <mesh position={[0, 1.15, -0.27]} castShadow>
          <boxGeometry args={[0.34, 0.42, 0.18]} />
          <meshLambertMaterial color="#d9b24c" />
        </mesh>
        <Limb joint={armL} at={[-0.31, 1.4, 0]} color={shirt} length={0.6} width={0.12} />
        <Limb joint={armR} at={[0.31, 1.4, 0]} color={shirt} length={0.6} width={0.12} />
      </group>
      <Limb joint={legL} at={[-0.13, 0.82, 0]} color={pants} length={0.74} width={0.18} foot="#17181a" />
      <Limb joint={legR} at={[0.13, 0.82, 0]} color={pants} length={0.74} width={0.18} foot="#17181a" />
    </group>
  );
});

export default Person;
