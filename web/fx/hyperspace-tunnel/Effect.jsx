import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Object3D, MathUtils } from "three";
import SpatialMomentum from "./SpatialMomentum.jsx";
import "./effect.css";
function Corridor({ progress, impulse, reduced, onSelect }) {
  const ref = useRef(),
    phase = useRef(0),
    speed = useRef(2),
    lastImpulse = useRef(impulse),
    cursor = useRef(progress),
    dummy = useMemo(() => new Object3D(), []),
    points = useMemo(
      () =>
        Array.from({ length: 160 }, (_, i) => {
          const angle = i * 2.399963,
            r = 3.5 + (i % 11) * 0.27;
          return {
            x: Math.cos(angle) * r,
            y: Math.sin(angle) * r,
            z: -((i * 37.71) % 160),
          };
        }),
      [],
    );
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.04);
    if (lastImpulse.current !== impulse) {
      speed.current = 9;
      lastImpulse.current = impulse;
    }
    speed.current = MathUtils.damp(speed.current, 2, 3, dt);
    cursor.current = reduced
      ? progress
      : MathUtils.damp(cursor.current, progress, 5, dt);
    if (!reduced) phase.current += dt * speed.current;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      dummy.position.set(p.x, p.y, ((p.z + phase.current + 160) % 160) - 155);
      dummy.scale.set(1, 1, 1 + (reduced ? 0 : speed.current * 0.15));
      dummy.updateMatrix();
      ref.current.setMatrixAt(i, dummy.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    state.camera.position.z = 8 - cursor.current * 35;
    state.camera.position.x = reduced
      ? 0
      : MathUtils.damp(state.camera.position.x, state.pointer.x * 0.25, 5, dt);
    state.camera.position.y = reduced
      ? 0
      : MathUtils.damp(state.camera.position.y, state.pointer.y * 0.15, 5, dt);
    state.camera.lookAt(0, 0, -140);
  });
  return (
    <>
      <Packets reduced={reduced} onSelect={onSelect} />
      <color attach="background" args={["#0c1011"]} />
      <fog attach="fog" args={["#0c1011", 30, 150]} />
      <instancedMesh ref={ref} args={[null, null, 160]}>
        <boxGeometry args={[0.018, 0.018, 1.1]} />
        <meshBasicMaterial color="#719da7" transparent opacity={0.7} />
      </instancedMesh>
      {Array.from({ length: 15 }, (_, i) => (
        <group key={i} position={[0, 0, -i * 10]}>
          <mesh>
            <torusGeometry args={[3.4, 0.018, 4, 6]} />
            <meshBasicMaterial color="#315a66" transparent opacity={0.65} />
          </mesh>
        </group>
      ))}
    </>
  );
}
function Packets({ onSelect, reduced }) {
  const root = useRef();
  useFrame((state, delta) => {
    root.current.position.set(0, -1.35, state.camera.position.z - 6);
  });
  return (
    <group ref={root}>
      {[0, 1, 2].map((i) => (
        <SpatialMomentum
          key={i}
          reduced={reduced}
          position={[(i - 1) * 3.4, 0, 0]}
          onClick={() => onSelect?.(i / 2)}
        >
          <mesh>
            <boxGeometry args={[0.55, 0.55, 0.55]} />
            <meshBasicMaterial
              color={i === 2 ? "#c18f7d" : "#80b8af"}
              wireframe
            />
          </mesh>
          <mesh>
            <boxGeometry args={[0.28, 0.28, 0.28]} />
            <meshBasicMaterial color={i === 2 ? "#9e6b5f" : "#38645d"} />
          </mesh>
        </SpatialMomentum>
      ))}
    </group>
  );
}
class Boundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="fx-tunnel-fallback">
        Request path: gateway / orders / payments
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function HyperspaceTunnel({
  progress = 0,
  impulse = 0,
  onSelect,
}) {
  const ref = useRef(),
    [active, setActive] = useState(true),
    [mounted, setMounted] = useState(false),
    [reduced, setReduced] = useState(false),
    [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([e]) => {
        setActive(e.isIntersecting);
        if (e.isIntersecting) setMounted(true);
      },
      { rootMargin: "100px" },
    );
    observer.observe(ref.current);
    const media = matchMedia("(prefers-reduced-motion: reduce)"),
      change = () => setReduced(media.matches),
      visibility = () => setVisible(!document.hidden);
    change();
    media.addEventListener("change", change);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  return (
    <div className="fx-tunnel" ref={ref} aria-hidden="true">
      <Boundary>
        {mounted && (
          <Canvas
            dpr={[1, 1.5]}
            frameloop={reduced || !active || !visible ? "demand" : "always"}
            camera={{ position: [0, 0, 8], fov: 55, near: 0.1, far: 180 }}
            gl={{ antialias: true, powerPreference: "low-power" }}
          >
            <Corridor
              progress={progress}
              impulse={impulse}
              reduced={reduced}
              onSelect={onSelect}
            />
          </Canvas>
        )}
      </Boundary>
    </div>
  );
}
