"use client";

import { useEffect, useRef, useState } from "react";

type Props = { to: number; suffix?: string; label: string };

export default function CountUp({ to, suffix = "", label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (typeof IntersectionObserver === "undefined") return;
    setValue(0);
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const dur = 1600;
        const tick = (now: number) => {
          const t = Math.min((now - start) / dur, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          setValue(Math.round(to * eased));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);

  return (
    <div ref={ref} className="text-center">
      <p className="font-title text-4xl font-black text-copper sm:text-5xl" aria-label={`${to}${suffix} ${label}`}>
        <span aria-hidden="true">
          {value}
          {suffix}
        </span>
      </p>
      <p className="mt-1 text-base font-semibold text-navy">{label}</p>
    </div>
  );
}
