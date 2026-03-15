import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { analyzeAPI } from '../api';

interface Props {
  shared: any;
  updateShared: (d: any) => void;
  onNext: () => void;
}

function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-6 animate-pulse">
      <div className="h-3 bg-white/10 rounded w-1/3 mb-4" />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className={`h-2.5 bg-white/8 rounded mb-2 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

const STEPS = [
  '正在连接 AI 分析引擎...',
  '扫描抖音爆款内容...',
  '提取标题模式与叙事结构...',
  '生成转化话术建议...',
  '输出风险词报告...',
];

function LoadingSteps() {
  const [step, setStep] = useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), 1800);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="space-y-2 mt-4">
      {STEPS.map((s, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: i <= step ? 1 : 0.2, x: 0 }}
          transition={{ delay: i * 0.1 }}
          className="flex items-center gap-2 text-xs"
        >
          <span className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 ${
            i < step ? 'bg-green-500/20 text-green-400' :
            i === step ? 'bg-purple-500/20 text-purple-400' :
            'bg-white/5 text-gray-600'
          }`}>
            {i < step ? '✓' : i === step ? <span className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-pulse block" /> : '·'}
          </span>
          <span className={i <= step ? 'text-gray-300' : 'text-gray-600'}>{s}</span>
        </motion.div>
      ))}
    </div>
  );
}

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.3 } }),
};

export default function AnalyzePage({ shared, updateShared, onNext }: Props) {
  const [keyword, setKeyword] = useState(shared.keyword || '');
  const [audience, setAudience] = useState(shared.audience || '');
  const [category, setCategory] = useState(shared.category || '美妆');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(shared.trendData || null);
  const [error, setError] = useState('');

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
      {/* Page Header */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-1">爆款分析台</h2>
        <p className="text-gray-400 text-sm">输入产品信息，AI 自动扫描抖音爆款规律，生成可执行策略</p>
      </div>

      {/* Input Card */}
      <div className="bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 rounded-2xl p-6 mb-6 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          {[
            { label: '产品关键词', value: keyword, setter: setKeyword, placeholder: '如：奶油肌粉底液、防晒霜...' },
            { label: '目标受众', value: audience, setter: setAudience, placeholder: '如：18-28岁女性，通勤场景...' },
          ].map(({ label, value, setter, placeholder }) => (
            <div key={label}>
              <label className="text-xs text-gray-400 mb-1.5 block font-medium">{label}</label>
              <input
                value={value}
                onChange={e => setter(e.target.value)}
                placeholder={placeholder}
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:border-purple-500/60 focus:outline-none focus:bg-black/50 transition-all"
              />
            </div>
          ))}
          <div>
            <label className="text-xs text-gray-400 mb-1.5 block font-medium">品类</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:border-purple-500/60 focus:outline-none transition-all"
            >
              {['美妆', '服饰', '护肤', '香氛', '箱包'].map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 text-red-400 text-xs mb-4 bg-red-900/20 border border-red-700/30 rounded-lg px-3 py-2">
            <span>⚠️</span> {error}
          </div>
        )}

        <button
          onClick={handleAnalyze}
          disabled={loading}
          className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 disabled:opacity-60 disabled:cursor-not-allowed text-white px-7 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 shadow-lg shadow-purple-900/40 flex items-center gap-2"
        >
          {loading ? (
            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> AI 分析中...</>
          ) : <><span>🔥</span> 开始分析</>}
        </button>

        {loading && <LoadingSteps />}
      </div>

      {/* Skeleton while loading */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
          <SkeletonCard lines={2} />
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
