import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';

export function ScrollReveal({ children, className = '', delay = 0, y = 22 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.52, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCounter({ value, suffix = '', prefix = '', duration = 1350 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let start = null;
    const target = Number(value) || 0;
    let rafId;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, duration]);

  return (
    <span ref={ref}>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

export function FloatingElement({ children, className = '', duration = 5, distance = 8, delay = 0 }) {
  return (
    <motion.div
      animate={{ y: [-distance, distance, -distance] }}
      transition={{ duration, repeat: Infinity, ease: 'easeInOut', delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ScanOverlay({ active, stageLabel = 'Processing image…', progressPct = 40 }) {
  if (!active) return null;
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl bg-forest-950/45 backdrop-blur-[1.5px]"
    >
      {/* Subtle diagnostic grid overlay */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(163,230,53,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(163,230,53,0.45) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Targeting reticle frame */}
      <div className="absolute inset-4 rounded-xl border border-lime-300/45">
        <span className="absolute -left-px -top-px h-6 w-6 rounded-tl-xl border-l-[3px] border-t-[3px] border-lime-300" />
        <span className="absolute -right-px -top-px h-6 w-6 rounded-tr-xl border-r-[3px] border-t-[3px] border-lime-300" />
        <span className="absolute -bottom-px -left-px h-6 w-6 rounded-bl-xl border-b-[3px] border-l-[3px] border-lime-300" />
        <span className="absolute -bottom-px -right-px h-6 w-6 rounded-br-xl border-b-[3px] border-r-[3px] border-lime-300" />
      </div>

      {/* Glowing scan beam */}
      <div className="scan-beam absolute left-3 right-3 h-1 rounded-full bg-gradient-to-r from-transparent via-lime-300 to-transparent shadow-[0_0_24px_5px_rgba(163,230,53,0.85)]" />

      {/* HUD readout */}
      <div className="absolute left-5 top-5 flex items-center gap-2 rounded-full bg-forest-950/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-lime-300 border border-lime-400/30">
        <span className="h-2 w-2 rounded-full bg-lime-400 animate-ping" />
        Analyzing
      </div>

      <div className="absolute bottom-4 left-4 right-4 rounded-xl bg-forest-950/90 px-4 py-3 text-white border border-lime-400/25 shadow-xl space-y-2">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-lime-200 truncate">{stageLabel}</span>
          <span className="font-mono font-bold text-white shrink-0">{progressPct}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-lime-300 to-emerald-400"
            initial={{ width: '8%' }}
            animate={{ width: `${Math.min(100, Math.max(8, progressPct))}%` }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        </div>
      </div>
    </motion.div>
  );
}

export function ShimmerSkeleton({ className = 'h-24 w-full rounded-2xl' }) {
  return <div className={`skeleton-shimmer ${className}`} aria-hidden="true" />;
}
