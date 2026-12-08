import React, { useRef } from "react";
import { useFrame } from "@react-three/fiber";
export default function SpatialMomentum({
  children,
  impulse = 0,
  reduced = false,
  onClick,
  ...props
}) {
  const ref = useRef(),
    velocity = useRef(0),
    last = useRef(impulse);
  useFrame((_, delta) => {
    if (last.current !== impulse) {
      velocity.current = Math.min(14, velocity.current + 6);
      last.current = impulse;
    }
    if (reduced) {
      velocity.current = 0;
      return;
    }
    const dt = Math.min(delta, 0.04);
    ref.current.rotation.y =
      (ref.current.rotation.y + velocity.current * dt) % (Math.PI * 2);
    velocity.current *= Math.exp(-3.4 * dt);
    if (Math.abs(velocity.current) < 0.002) velocity.current = 0;
  });
  return (
    <group
      {...props}
      ref={ref}
      onClick={(e) => {
        e.stopPropagation();
        if (!reduced) velocity.current = Math.min(14, velocity.current + 7);
        onClick?.(e);
      }}
    >
      {children}
    </group>
  );
}
