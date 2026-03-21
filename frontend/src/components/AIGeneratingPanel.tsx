import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface Props {
  steps: string[];
  stepInterval?: number;
  label?: string;
}

const ICON = 26;
const TRACK = 2;

export default function AIGeneratingPanel({ steps, stepInterval = 2200 }: Props) {
  const [current, setCurrent] = useState(0);
  const [trackWidth, setTrackWidth] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrent(0);
    const t = setInterval(
      () => setCurrent((s) => Math.min(s + 1, steps.length - 1)),
      stepInterval
    );
    return () => clearInterval(t);
  }, [steps.length, stepInterval]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setTrackWidth(e.contentRect.width));
    ro.observe(el);
    setTrackWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  const pct = current / Math.max(steps.length - 1, 1);
  const iconX = trackWidth > 0 ? pct * (trackWidth - ICON) : 0;
  const fillW = Math.max(iconX + ICON / 2 - ICON / 2, iconX);
  const trackTop = (ICON - TRACK) / 2;

  return (
    <div ref={wrapRef} className="mt-7 relative select-none" style={{ height: ICON }}>

      {/* ── 轨道底色 ── */}
      <div
        className="absolute rounded-full"
        style={{
          top: trackTop,
          height: TRACK,
          left: ICON / 2,
          right: ICON / 2,
          background: 'rgba(255,255,255,0.04)',
          boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.6)',
        }}
      />

      {/* ── 已填充段（带亮尾 + 柔光）── */}
      <motion.div
        style={{
          position: 'absolute',
          top: trackTop,
          height: TRACK,
          left: ICON / 2,
          borderRadius: 99,
          background:
            'linear-gradient(90deg, rgba(109,40,217,0.25) 0%, rgba(139,92,246,0.7) 70%, rgba(196,167,254,0.95) 100%)',
          filter: 'blur(0.5px)',
        }}
        animate={{ width: Math.max(fillW, 0) }}
        transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }}
      />

      {/* ── 图标头部 ── */}
      <motion.div
        style={{ position: 'absolute', top: 0, width: ICON, height: ICON }}
        animate={{ x: iconX }}
        transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }}
      >
        {/* 外层脉冲光环 */}
        <motion.div
          style={{
            position: 'absolute',
            inset: -5,
            borderRadius: 12,
            background: 'radial-gradient(circle, rgba(139,92,246,0.35) 0%, transparent 70%)',
          }}
          animate={{ opacity: [0.5, 1, 0.5], scale: [0.85, 1.15, 0.85] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* 内层柔和光晕 */}
        <motion.div
          style={{
            position: 'absolute',
            inset: -2,
            borderRadius: 10,
            border: '1px solid rgba(167,139,250,0.3)',
          }}
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* 主图标体 */}
        <div
          style={{
            width: ICON,
            height: ICON,
            borderRadius: 8,
            background: 'linear-gradient(145deg, #5b21b6 0%, #7c3aed 45%, #a78bfa 100%)',
            boxShadow:
              '0 0 18px rgba(139,92,246,0.75), 0 0 6px rgba(167,139,250,0.5), inset 0 1px 0 rgba(255,255,255,0.22)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
          }}
        >
          {/* 顶部反光条 */}
          <div
            style={{
              position: 'absolute',
              top: 3,
              left: '20%',
              right: '20%',
              height: 1,
              borderRadius: 99,
              background: 'rgba(255,255,255,0.3)',
            }}
          />
          <svg width="13" height="13" viewBox="0 0 18 18" fill="none">
            <path
              d="M9 2L11.5 7H16.5L12.5 10.5L14 15.5L9 12.5L4 15.5L5.5 10.5L1.5 7H6.5L9 2Z"
              fill="white"
              fillOpacity="0.96"
            />
          </svg>
        </div>
      </motion.div>
    </div>
  );
}
