import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  onEnter: () => void;
}

const WORKFLOW = [
  {
    num: '01',
    emoji: '🔥',
    title: '爆款分析',
    tag: '洞察市场趋势',
    body: '输入关键词，AI 扫描抖音爆款规律，提炼高转化话术。',
    accent: '#f97316',
    glow: 'rgba(249,115,22,0.12)',
    border: 'rgba(249,115,22,0.18)',
  },
  {
    num: '02',
    emoji: '✍️',
    title: '脚本创作',
    tag: '三版脚本 · AI 质检',
    body: '自动生成 15s / 30s / 45s 三版脚本，AI 一键排查违规风险。',
    accent: '#a855f7',
    glow: 'rgba(168,85,247,0.12)',
    border: 'rgba(168,85,247,0.22)',
  },
  {
    num: '03',
    emoji: '🎬',
    title: '自动剪辑',
    tag: '上传素材 · 输出成片',
    body: '上传素材，AI 自动编排时间线，输出 1080×1920 竖版成片。',
    accent: '#ec4899',
    glow: 'rgba(236,72,153,0.12)',
    border: 'rgba(236,72,153,0.18)',
  },
];

const STATS = [
  { val: '< 3 分钟', sub: '从输入到出片' },
  { val: '3 版脚本', sub: '15s · 30s · 45s' },
  { val: '全自动', sub: '无需手动剪辑' },
];

const fadeUp = (delay = 0) => ({
  initial: { opacity: 0, y: 28 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] as any },
});

export default function LandingPage({ onEnter }: Props) {
  return (
    <div className="relative min-h-screen overflow-x-hidden flex flex-col text-white select-none"
      style={{ background: '#04020f' }}>

      {/* ════════════════ BACKGROUND MESH ════════════════ */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden>
        {/* Top-left violet */}
        <div style={{
          position: 'absolute', top: -320, left: -280,
          width: 900, height: 900, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(109,40,217,0.28) 0%, transparent 65%)',
          filter: 'blur(30px)',
        }} />
        {/* Bottom-right pink */}
        <div style={{
          position: 'absolute', bottom: -280, right: -200,
          width: 800, height: 800, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(217,70,239,0.2) 0%, transparent 65%)',
          filter: 'blur(30px)',
        }} />
        {/* Center indigo subtle */}
        <div style={{
          position: 'absolute', top: '38%', left: '45%',
          width: 700, height: 700, borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(79,70,229,0.1) 0%, transparent 70%)',
          filter: 'blur(50px)',
          transform: 'translate(-50%,-50%)',
        }} />
        {/* Subtle dot grid */}
        <div style={{
          position: 'absolute', inset: 0, opacity: 0.018,
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
      </div>

      {/* ════════════════ HERO ════════════════ */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 pt-20 pb-16">

        {/* Headline glow */}
        <div className="absolute pointer-events-none" style={{
          top: '32%', left: '50%', transform: 'translate(-50%, -50%)',
          width: 520, height: 280,
          background: 'radial-gradient(ellipse, rgba(139,92,246,0.15) 0%, rgba(139,92,246,0.04) 50%, transparent 70%)',
          filter: 'blur(40px)',
        }} />

        {/* Main headline */}
        <motion.h1 {...fadeUp(0.15)}
          className="relative font-black tracking-tight leading-[1.08] mb-10"
          style={{ fontSize: 'clamp(50px, 9vw, 100px)' }}
        >
          <span style={{ color: '#f4f4f5' }}>一键生成</span>
          <br />
          <span style={{
            background: 'linear-gradient(125deg, #c084fc 0%, #f472b6 45%, #fb923c 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            爆款短视频
          </span>
        </motion.h1>

        {/* CTA */}
        <motion.div {...fadeUp(0.35)}>
          <motion.button
            onClick={onEnter}
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.97 }}
            className="relative inline-flex items-center gap-3 text-base font-bold text-white px-10 py-4 rounded-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #6d28d9 0%, #a855f7 60%, #d946ef 100%)',
              boxShadow: '0 0 40px rgba(139,92,246,0.45), 0 8px 32px rgba(109,40,217,0.35)',
            }}
          >
            <span className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-700"
              style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.1), transparent)' }} />
            <span className="relative">免费开始创作</span>
            <motion.span
              className="relative"
              animate={{ x: [0, 5, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            >→</motion.span>
          </motion.button>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.75 }}
          className="flex items-center gap-10 mt-16"
        >
          {STATS.map(({ val, sub }, i) => (
            <React.Fragment key={i}>
              {i > 0 && (
                <div style={{ width: 1, height: 32, background: 'rgba(255,255,255,0.07)' }} />
              )}
              <div className="text-center">
                <div className="font-black text-white" style={{ fontSize: 22, letterSpacing: '-0.02em' }}>{val}</div>
                <div className="text-xs mt-1" style={{ color: '#52525b' }}>{sub}</div>
              </div>
            </React.Fragment>
          ))}
        </motion.div>
      </section>

      {/* ════════════════ WORKFLOW ════════════════ */}
      <section className="relative z-10 max-w-5xl mx-auto w-full px-6 pb-20">

        {/* Section label */}
        <motion.div {...fadeUp(0.85)} className="text-center mb-14">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase mb-4"
            style={{ color: '#3f3f46' }}>
            工作流程
          </p>
          <h2 className="text-3xl font-black tracking-tight" style={{ color: '#f4f4f5' }}>
            三步，从 0 到成片
          </h2>
          <p className="text-sm mt-3" style={{ color: '#52525b' }}>
            每一步都由 AI 完成，你只需输入关键词
          </p>
        </motion.div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 relative">
          {/* Connecting line between cards */}
          <div className="hidden md:block absolute top-8 left-[36%] right-[36%] h-px"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(168,85,247,0.25), transparent)' }} />

          {WORKFLOW.map((step, i) => (
            <motion.div
              key={step.num}
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 1.0 + i * 0.13, ease: [0.22, 1, 0.36, 1] }}
              className="relative rounded-2xl p-6 group transition-all duration-300 hover:-translate-y-1"
              style={{
                background: step.glow,
                border: `1px solid ${step.border}`,
                backdropFilter: 'blur(12px)',
              }}
            >
              {/* Number badge */}
              <div className="flex items-center justify-between mb-5">
                <span className="text-3xl">{step.emoji}</span>
                <span className="text-4xl font-black"
                  style={{ color: step.accent, opacity: 0.12, lineHeight: 1 }}>
                  {step.num}
                </span>
              </div>

              <h3 className="font-bold text-base text-white mb-0.5">{step.title}</h3>
              <p className="text-xs font-medium mb-3" style={{ color: step.accent }}>
                {step.tag}
              </p>
              <p className="text-sm leading-relaxed" style={{ color: '#71717a' }}>
                {step.body}
              </p>

              {/* Bottom accent line */}
              <div className="absolute bottom-0 left-6 right-6 h-px rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                style={{ background: `linear-gradient(90deg, transparent, ${step.accent}60, transparent)` }} />
            </motion.div>
          ))}
        </div>

        {/* POWERED BY */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.6 }}
          className="flex items-center justify-center gap-4 mt-16 flex-wrap"
        >
          <span className="text-sm font-medium tracking-widest uppercase mr-2" style={{ color: '#3f3f46' }}>
            Powered by
          </span>
          {[
            { icon: '●', color: '#4ade80', name: 'DeepSeek AI' },
            { icon: '✦', color: '#60a5fa', name: 'FFmpeg' },
            { icon: '◈', color: '#38bdf8', name: 'React' },
            { icon: '⚡', color: '#facc15', name: 'FastAPI' },
          ].map((t) => (
            <div
              key={t.name}
              className="flex items-center gap-2.5 px-5 py-2.5 rounded-full"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
            >
              <span style={{ color: t.color, fontSize: 12 }}>{t.icon}</span>
              <span className="text-sm font-semibold text-white/85">{t.name}</span>
            </div>
          ))}
        </motion.div>

      </section>
    </div>
  );
}
