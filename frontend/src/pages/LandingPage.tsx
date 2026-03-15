import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface Props {
  onEnter: () => void;
}

const steps = [
  {
    num: '01',
    icon: '🔥',
    title: '爆款分析',
    desc: 'AI 深度解析行业趋势，提炼高转化内容方向',
    color: 'from-orange-500/20 to-red-500/10',
    border: 'border-orange-500/20',
    glow: 'shadow-orange-900/20',
  },
  {
    num: '02',
    icon: '✍️',
    title: '脚本工坊',
    desc: '基于趋势数据自动生成多版本广告脚本，AI 一键质检',
    color: 'from-purple-500/20 to-violet-500/10',
    border: 'border-purple-500/20',
    glow: 'shadow-purple-900/20',
  },
  {
    num: '03',
    icon: '🎬',
    title: '自动剪辑',
    desc: '上传素材包，AI 导演自动编排时间线，输出竖版成片',
    color: 'from-pink-500/20 to-rose-500/10',
    border: 'border-pink-500/20',
    glow: 'shadow-pink-900/20',
  },
];

const techs = [
  { name: 'DeepSeek AI', icon: '🧠', desc: '趋势分析 & 脚本生成' },
  { name: 'FFmpeg', icon: '🎞', desc: '专业视频合成引擎' },
  { name: 'React', icon: '⚛️', desc: '现代化前端框架' },
  { name: 'FastAPI', icon: '⚡', desc: '高性能后端服务' },
];

export default function LandingPage({ onEnter }: Props) {
  return (
    <div className="relative min-h-screen bg-[#050508] overflow-hidden flex flex-col">

      {/* ── 背景光晕 ── */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* 左上紫色大光晕 */}
        <motion.div
          className="absolute -top-40 -left-40 w-[700px] h-[700px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(139,92,246,0.18) 0%, transparent 70%)' }}
          animate={{ scale: [1, 1.12, 1], opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        />
        {/* 右下粉色光晕 */}
        <motion.div
          className="absolute -bottom-60 -right-40 w-[800px] h-[800px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(236,72,153,0.13) 0%, transparent 70%)' }}
          animate={{ scale: [1, 1.08, 1], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        />
        {/* 中间蓝色微光 */}
        <motion.div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, transparent 70%)' }}
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        />
        {/* 网格背景 */}
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)`,
            backgroundSize: '60px 60px',
          }}
        />
      </div>


      {/* ── Hero ── */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 pt-16 pb-12">

        {/* Tag pill */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 text-xs font-medium mb-8 backdrop-blur-sm"
        >
          <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse" />
          AI 驱动 · 全流程自动化 · 抖音竖版成片
        </motion.div>

        {/* Main headline */}
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tight leading-[1.1] mb-6"
        >
          <span className="text-white">一键生成</span>
          <br />
          <span
            className="bg-clip-text text-transparent"
            style={{ backgroundImage: 'linear-gradient(135deg, #a78bfa 0%, #f472b6 50%, #fb923c 100%)' }}
          >
            爆款广告视频
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.45 }}
          className="text-gray-400 text-lg max-w-xl leading-relaxed mb-12"
        >
          输入关键词，AI 自动完成趋势分析、脚本创作、视频剪辑
          <br />
          <span className="text-gray-500 text-base">从创意到成片，全程不到 3 分钟</span>
        </motion.p>

        {/* CTA Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
        >
          <motion.button
            onClick={onEnter}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            className="relative group px-10 py-4 rounded-2xl text-white font-bold text-base overflow-hidden"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #db2777)' }}
          >
            {/* Glow behind button */}
            <span
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #db2777)', transform: 'scale(1.3)' }}
            />
            <span className="relative z-10 flex items-center gap-3">
              开始创作
              <motion.span
                animate={{ x: [0, 4, 0] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
              >
                →
              </motion.span>
            </span>
          </motion.button>
        </motion.div>

        {/* Stats Row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.9 }}
          className="flex items-center gap-8 mt-12 text-center"
        >
          {[
            { val: '< 3min', label: '生成速度' },
            { val: '1080×1920', label: '视频规格' },
            { val: '多版本', label: '脚本输出' },
          ].map(({ val, label }) => (
            <div key={label}>
              <div className="text-xl font-bold text-white/90">{val}</div>
              <div className="text-xs text-gray-500 mt-0.5">{label}</div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* ── 流程卡片 ── */}
      <div className="relative z-10 max-w-5xl mx-auto w-full px-6 pb-16">

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="text-center text-xs text-gray-600 uppercase tracking-widest mb-8 font-medium"
        >
          工作流程
        </motion.p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {steps.map((s, i) => (
            <motion.div
              key={s.num}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1.1 + i * 0.12 }}
              className={`relative bg-gradient-to-br ${s.color} border ${s.border} rounded-2xl p-6 backdrop-blur-sm shadow-xl ${s.glow} group hover:scale-[1.02] transition-transform duration-300`}
            >
              <div className="flex items-start justify-between mb-4">
                <span className="text-2xl">{s.icon}</span>
                <span className="text-4xl font-black text-white/[0.04] select-none">{s.num}</span>
              </div>
              <h3 className="text-white font-bold text-base mb-2">{s.title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{s.desc}</p>

              {/* Connector arrow (except last) */}
              {i < steps.length - 1 && (
                <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-6 h-6 bg-white/5 border border-white/10 rounded-full items-center justify-center text-gray-500 text-xs">
                  →
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* ── 技术栈 ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.5 }}
          className="mt-12 flex flex-wrap items-center justify-center gap-3"
        >
          <span className="text-xs text-gray-600 mr-2">POWERED BY</span>
          {techs.map(t => (
            <div
              key={t.name}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:border-white/[0.12] transition-colors cursor-default"
            >
              <span className="text-sm">{t.icon}</span>
              <div>
                <div className="text-xs text-white/70 font-semibold leading-none">{t.name}</div>
                <div className="text-[10px] text-gray-600 mt-0.5 leading-none">{t.desc}</div>
              </div>
            </div>
          ))}
        </motion.div>

      </div>
    </div>
  );
}
