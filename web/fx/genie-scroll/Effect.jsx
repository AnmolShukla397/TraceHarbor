import React, { useEffect, useRef } from "react";
import "./effect.css";
export default function GenieScroll({
  title = "A request, kept in context",
  lines = [],
}) {
  const ref = useRef(),
    canvas = useRef();
  useEffect(() => {
    const host = ref.current,
      el = canvas.current,
      ctx = el.getContext("2d");
    if (!ctx) return;
    const source = document.createElement("canvas");
    source.width = 600;
    source.height = 300;
    const src = source.getContext("2d");
    src.fillStyle = "#1b2326";
    src.fillRect(0, 0, 600, 300);
    src.fillStyle = "#cfe8ee";
    src.font = "22px sans-serif";
    src.fillText(title, 28, 48);
    src.font = "15px monospace";
    lines.slice(0, 7).forEach((line, i) => {
      src.fillStyle = i === 2 ? "#c58b7a" : "#9dbac1";
      src.fillText(line.slice(0, 60), 28, 92 + i * 27);
    });
    let frame = 0,
      p = 0,
      target = 0,
      last = 0,
      active = true;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    function draw(t) {
      const dt = last ? Math.min((t - last) / 1000, 0.05) : 0.016;
      last = t;
      p = media.matches ? 0 : p + (target - p) * (1 - Math.exp(-9 * dt));
      const r = el.getBoundingClientRect(),
        dpr = Math.min(devicePixelRatio, 1.5);
      if (
        el.width !== Math.round(r.width * dpr) ||
        el.height !== Math.round(r.height * dpr)
      ) {
        el.width = Math.round(r.width * dpr);
        el.height = Math.round(r.height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      const width = Math.min(r.width * 0.94, 600),
        height = width * 0.5,
        baseX = (r.width - width) / 2;
      for (let i = 0; i < 100; i++) {
        const u = i / 100,
          bend = Math.sin(u * Math.PI),
          compression = 1 - p * 0.86,
          dw = (width / 100) * compression + 0.5,
          dx =
            r.width / 2 +
            (baseX + (i * width) / 100 - r.width / 2) * compression,
          dy = 20 + p * (r.height - height - 20) + bend * p * height * 0.27,
          dh = height * (1 - p * 0.78) * (1 - bend * p * 0.22);
        ctx.globalAlpha = 1 - p * 0.65;
        ctx.drawImage(source, i * 6, 0, 6, 300, dx, dy, dw, dh);
      }
      ctx.globalAlpha = 1;
      if (
        active &&
        !document.hidden &&
        Math.abs(p - target) > 0.001 &&
        !media.matches
      )
        frame = requestAnimationFrame(draw);
      else frame = 0;
    }
    function schedule() {
      if (!active || document.hidden) return;
      const r = host.getBoundingClientRect();
      target = media.matches
        ? 0
        : Math.max(
            0,
            Math.min(1, -r.top / Math.max(150, r.height - el.clientHeight)),
          );
      if (!frame) {
        last = 0;
        frame = requestAnimationFrame(draw);
      }
    }
    const observer = new IntersectionObserver(
      ([e]) => {
        active = e.isIntersecting;
        if (active) schedule();
        else {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      },
      { rootMargin: "100px" },
    );
    observer.observe(host);
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);
    schedule();
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", schedule);
    };
  }, [title, lines.join("|")]);
  return (
    <div className="fx-genie" ref={ref} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
