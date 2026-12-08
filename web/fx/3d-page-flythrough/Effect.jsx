import React, { useEffect, useRef } from "react";
import "./effect.css";
const clamp = (n) => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);
const pose = (position, i) => {
  const z = (position - i) * 430;
  return {
    transform: `translate3d(${(i - position) * 22}px,${(i - position) * -13}px,${Math.min(630, z)}px) rotateY(${(i - position) * -4}deg)`,
    opacity: z > 200 ? Math.max(0, 1 - (z - 200) / 270) : z < -900 ? 0 : 1,
  };
};
export default function PageFlythrough({ pages = [], progress = 0 }) {
  const initial = useRef(clamp(progress)),
    position = useRef(initial.current * Math.max(1, pages.length - 1)),
    planes = useRef([]),
    target = clamp(progress) * Math.max(1, pages.length - 1);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let frame,
      last = 0;
    function paint(t) {
      const dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016;
      last = t;
      position.current = media.matches
        ? target
        : position.current +
          (target - position.current) * (1 - Math.exp(-11 * dt));
      if (Math.abs(target - position.current) < 0.0005)
        position.current = target;
      planes.current.forEach((el, i) => {
        if (el) Object.assign(el.style, pose(position.current, i));
      });
      if (position.current !== target) frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }, [target, pages.length]);
  return (
    <div className="fx-flythrough" aria-label="Layered request pages">
      {pages.map((p, i) => (
        <article
          ref={(el) => (planes.current[i] = el)}
          key={p.title}
          aria-hidden={Math.round(target) !== i}
          inert={Math.round(target) !== i}
          style={pose(initial.current * Math.max(1, pages.length - 1), i)}
        >
          <span>{p.title}</span>
          <strong>{p.heading}</strong>
          <pre>{p.code}</pre>
        </article>
      ))}
    </div>
  );
}
