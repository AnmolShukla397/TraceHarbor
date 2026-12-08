import React, { useEffect, useRef } from "react";
import "./effect.css";
export default function MomentumButton({
  children,
  onClick,
  className = "",
  ...props
}) {
  const ref = useRef(),
    state = useRef({ x: 0, y: 0, vx: 0, vy: 0, frame: 0, last: 0 });
  useEffect(() => () => cancelAnimationFrame(state.current.frame), []);
  function impulse(e) {
    onClick?.(e);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const s = state.current,
      r = ref.current.getBoundingClientRect(),
      x = e.detail ? (e.clientX - r.left) / r.width - 0.5 : 0.2,
      y = e.detail ? (e.clientY - r.top) / r.height - 0.5 : -0.2;
    s.vx += -y * 110;
    s.vy += x * 150;
    function step(t) {
      const dt = s.last ? Math.min((t - s.last) / 1000, 0.025) : 0.016;
      s.last = t;
      s.vx = (s.vx - s.x * 95 * dt) * Math.exp(-10 * dt);
      s.vy = (s.vy - s.y * 95 * dt) * Math.exp(-10 * dt);
      s.x = Math.max(-22, Math.min(22, s.x + s.vx * dt));
      s.y = Math.max(-28, Math.min(28, s.y + s.vy * dt));
      ref.current.style.transform = `perspective(650px) rotateX(${s.x}deg) rotateY(${s.y}deg)`;
      if (
        Math.abs(s.x) + Math.abs(s.y) + Math.abs(s.vx) + Math.abs(s.vy) >
        0.03
      )
        s.frame = requestAnimationFrame(step);
      else {
        s.frame = 0;
        s.last = 0;
        ref.current.style.transform = "none";
      }
    }
    if (!s.frame) {
      s.last = 0;
      s.frame = requestAnimationFrame(step);
    }
  }
  return (
    <button
      {...props}
      ref={ref}
      className={"fx-momentum " + className}
      onClick={impulse}
    >
      {children}
    </button>
  );
}
