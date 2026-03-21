import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeAPI } from '../api';
import PageTour, { TOUR_KEYS, type TourStep } from '../tour/PageTour';
import AIGeneratingPanel from '../components/AIGeneratingPanel';

interface Props {
  shared: any;
  updateShared: (d: any) => void;
  onNext: () => void;
}

const ANALYZE_STEPS = [
  '正在连接 AI 分析引擎...',
  '扫描抖音爆款内容...',
  '提取标题模式与叙事结构...',
  '生成转化话术建议...',
  '输出风险词报告...',
];

/** 单张骨架卡片，带扫光 shimmer 效果 */
function ShimmerCard({ lines = 3, delay = 0 }: { lines?: number; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="relative overflow-hidden bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5"
    >
      {/* 扫光 */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(105deg, transparent 25%, rgba(255,255,255,0.032) 50%, transparent 75%)',
        }}
        animate={{ x: ['-100%', '130%'] }}
        transition={{ duration: 1.7, repeat: Infinity, ease: 'linear', repeatDelay: 1.0 + delay }}
      />
      {/* 标题占位 */}
      <div className="h-[11px] bg-white/[0.07] rounded-md w-2/5 mb-4" />
      {/* 内容行占位 */}
      <div className="space-y-[9px]">
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className="h-[9px] bg-white/[0.05] rounded"
            style={{ width: i === lines - 1 ? '65%' : i % 2 === 0 ? '100%' : '88%' }}
          />
        ))}
      </div>
    </motion.div>
  );
}

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.3 } }),
};

const CATEGORY_OPTIONS = ['美妆', '服饰', '护肤', '香氛', '箱包'] as const;

function CategorySelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        id="analyze-category-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center justify-between gap-2 bg-black/30 border rounded-xl px-4 py-2.5 text-white text-sm text-left transition-all hover:border-white/[0.14] focus:outline-none focus:ring-2 focus:ring-purple-500/20 ${
          open ? 'border-purple-500/50' : 'border-white/10 focus:border-purple-500/55'
        }`}
      >
        <span className="truncate">{value}</span>
        <svg
          className={`w-4 h-4 flex-shrink-0 text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
          aria-hidden
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="absolute z-50 mt-1.5 w-full py-1.5 rounded-xl border border-white/10 bg-[#0f0f14]/98 backdrop-blur-md shadow-[0_16px_48px_rgba(0,0,0,0.55)] ring-1 ring-purple-500/20 overflow-hidden"
            role="listbox"
            aria-labelledby="analyze-category-trigger"
          >
            {CATEGORY_OPTIONS.map((c) => (
              <li key={c} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={value === c}
                  onClick={() => {
                    onChange(c);
                    setOpen(false);
                  }}
                  className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${
                    value === c
                      ? 'bg-purple-600/30 text-white font-medium'
                      : 'text-gray-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {c}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

const analyzeTourSteps: TourStep[] = [
  {
    target: '[data-tour="flow-nav"]',
    title: '四步走完一条广告',
    description:
      '分析 → 脚本 → 剪辑 → 成片库<br><br>' +
      '· 点击顶部步骤随时跳转<br>' +
      '· 每步数据会自动传到下一步',
    side: 'bottom',
  },
  {
    target: '[data-tour="analyze-fields"]',
    title: '填写你的产品信息',
    description:
      '· <b>关键词</b>：产品名称或核心卖点<br>' +
      '· <b>受众</b>：谁会买它，用一句话描述<br>' +
      '· <b>品类</b>：选对赛道，分析结果更准',
    side: 'top',
  },
  {
    target: '[data-tour="analyze-submit"]',
    title: '点击开始分析',
    description:
      '约 15 秒生成结果，包含：<br><br>' +
      '· 爆款标题模式<br>' +
      '· 高转化话术<br>' +
      '· 违规风险词提示',
    side: 'top',
  },
];

export default function AnalyzePage({ shared, updateShared, onNext }: Props) {
  const [keyword, setKeyword] = useState(shared.keyword || '');
  const [audience, setAudience] = useState(shared.audience || '');
  const [category, setCategory] = useState(shared.category || '美妆');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(shared.trendData || null);
  const [error, setError] = useState('');

  const tourSteps = useMemo(() => analyzeTourSteps, []);

  const handleAnalyze = async () => {
    if (!keyword || !audience) { setError('请填写产品关键词和目标受众'); return; }
    setError(''); setLoading(true); setResult(null);
    try {
      const res = await analyzeAPI({ keyword, audience, category });
      setResult(res.data.data);
      updateShared({
        keyword, audience, category, trendData: res.data.data,
        scriptsData: null,
        jobId: '',
        editorFiles: [],
        editorSelectedScript: 0,
        editorVideoUrl: '',
        editorUploadDone: false,
      });
    } catch (e: any) {
      setError('分析失败：' + (e?.response?.data?.detail || e.message));
    } finally { setLoading(false); }
  };

  return (
    <div className="pb-16">
      <PageTour steps={tourSteps} storageKey={TOUR_KEYS.analyze} />

      {/* Page Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-1">爆款分析台</h2>
        <p className="text-gray-400 text-sm">输入产品信息，AI 自动扫描抖音爆款规律，生成可执行策略</p>
      </div>

      {/* Input Card */}
      <div className="bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 rounded-2xl p-6 mb-6 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5" data-tour="analyze-fields">
          <div data-tour="analyze-keyword">
            <label className="text-xs text-gray-400 mb-1.5 block font-medium">产品关键词</label>
            <input
              value={keyword}
              onChange={e => setKeyword(e.target.value)}
              placeholder="如：奶油肌粉底液、防晒霜..."
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:border-purple-500/60 focus:outline-none focus:bg-black/50 transition-all"
            />
          </div>
          <div data-tour="analyze-audience">
            <label className="text-xs text-gray-400 mb-1.5 block font-medium">目标受众</label>
            <input
              value={audience}
              onChange={e => setAudience(e.target.value)}
              placeholder="如：18-28岁女性，通勤场景..."
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:border-purple-500/60 focus:outline-none focus:bg-black/50 transition-all"
            />
          </div>
          <div data-tour="analyze-category">
            <label className="text-xs text-gray-400 mb-1.5 block font-medium">品类</label>
            <CategorySelect value={category} onChange={setCategory} />
          </div>
        </div>

        {error && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-red-400 text-xs mb-4 bg-red-900/20 border border-red-700/30 rounded-lg px-3 py-2">
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <span>⚠️</span>
              <span className="leading-relaxed">{error}</span>
            </div>
            {error.startsWith('分析失败') && keyword && audience && (
              <button
                type="button"
                onClick={() => handleAnalyze()}
                disabled={loading}
                className="self-start sm:self-center rounded-md bg-white/10 hover:bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-red-100 disabled:opacity-50"
              >
                重试分析
              </button>
            )}
          </div>
        )}

        <button
          data-tour="analyze-submit"
          onClick={handleAnalyze}
          disabled={loading}
          className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 disabled:opacity-60 disabled:cursor-not-allowed text-white px-7 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 shadow-lg shadow-purple-900/40 flex items-center gap-2"
        >
          {loading ? (
            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> AI 分析中...</>
          ) : <><span>🔥</span> 开始分析</>}
        </button>

        {loading && (
          <AIGeneratingPanel
            steps={ANALYZE_STEPS}
            stepInterval={2400}
            label="爆款扫描中"
          />
        )}
      </div>

      {/* Skeleton while loading */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ShimmerCard lines={4} delay={0} />
          <ShimmerCard lines={3} delay={0.06} />
          <ShimmerCard lines={3} delay={0.12} />
          <ShimmerCard lines={2} delay={0.18} />
        </div>
      )}

      {/* Results */}
      <AnimatePresence>
        {result && !loading && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
            {/* Trend Banner */}
            <motion.div custom={0} variants={cardVariants} initial="hidden" animate="visible"
              className="bg-gradient-to-r from-purple-900/40 to-blue-900/20 border border-purple-700/30 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">📊</span>
                <h3 className="text-purple-300 font-semibold text-sm">赛道趋势洞察</h3>
              </div>
              <p className="text-gray-200 text-sm leading-relaxed">{result.trend_analysis}</p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <motion.div custom={1} variants={cardVariants} initial="hidden" animate="visible"
                className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 hover:border-purple-500/30 transition-colors">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-7 h-7 bg-orange-500/15 rounded-lg flex items-center justify-center text-sm">🎯</span>
                  <h3 className="text-sm font-semibold text-gray-200">爆款标题模式</h3>
                </div>
                <ul className="space-y-2">
                  {result.title_patterns?.map((item: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-300 leading-relaxed">
                      <span className="text-purple-400 mt-0.5 flex-shrink-0">▸</span> {item}
                    </li>
                  ))}
                </ul>
              </motion.div>

              <motion.div custom={2} variants={cardVariants} initial="hidden" animate="visible"
                className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 hover:border-green-500/30 transition-colors">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-7 h-7 bg-green-500/15 rounded-lg flex items-center justify-center text-sm">💬</span>
                  <h3 className="text-sm font-semibold text-gray-200">高转化话术</h3>
                </div>
                <ul className="space-y-2">
                  {result.conversion_scripts?.map((item: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-300 leading-relaxed">
                      <span className="text-green-400 mt-0.5 flex-shrink-0">▸</span> {item}
                    </li>
                  ))}
                </ul>
              </motion.div>

              <motion.div custom={3} variants={cardVariants} initial="hidden" animate="visible"
                className="bg-white/[0.04] border border-white/10 rounded-2xl p-5 hover:border-yellow-500/30 transition-colors">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-7 h-7 bg-yellow-500/15 rounded-lg flex items-center justify-center text-sm">✨</span>
                  <h3 className="text-sm font-semibold text-gray-200">内容机会点</h3>
                </div>
                <ul className="space-y-2">
                  {result.opportunity_points?.map((item: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-300 leading-relaxed">
                      <span className="text-yellow-400 mt-0.5 flex-shrink-0">▸</span> {item}
                    </li>
                  ))}
                </ul>
              </motion.div>

              <motion.div custom={4} variants={cardVariants} initial="hidden" animate="visible"
                className="bg-white/[0.04] border border-red-900/20 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-7 h-7 bg-red-500/15 rounded-lg flex items-center justify-center text-sm">⚠️</span>
                  <h3 className="text-sm font-semibold text-gray-200">违规风险词</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {result.risk_words?.map((word: string, i: number) => (
                    <span key={i} className="bg-red-900/30 border border-red-700/40 text-red-300 text-xs px-3 py-1 rounded-full">
                      {word}
                    </span>
                  ))}
                </div>
              </motion.div>
            </div>

            <motion.div custom={5} variants={cardVariants} initial="hidden" animate="visible"
              className="flex justify-end pt-2">
              <button
                onClick={onNext}
                className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white px-7 py-3 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-purple-900/40 flex items-center gap-2"
              >
                进入脚本工坊 <span>→</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
