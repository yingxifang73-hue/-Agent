import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateScriptsAPI, qualityCheckAPI } from '../api';
import PageTour, { TOUR_KEYS, type TourStep } from '../tour/PageTour';
import FlowHintBanner from '../components/FlowHintBanner';
import AIGeneratingPanel from '../components/AIGeneratingPanel';

interface Props {
  shared: any;
  updateShared: (d: any) => void;
  onNext: () => void;
  onNavigateToTab?: (tab: string) => void;
}

const SCRIPT_STEPS = [
  '理解品牌调性与爆款规律...',
  '构思开场钩子策略...',
  '生成 15s 精华版脚本...',
  '扩展为 30s 完整版...',
  '生成 45s 深度版脚本...',
  '优化字幕与镜头节奏...',
];

/** 脚本骨架屏：左侧卡片列表 + 右侧时间线，带 shimmer */
function ShimmerScriptCard({ lines, delay = 0 }: { lines: number; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay }}
      className="relative overflow-hidden bg-white/[0.03] border border-white/[0.07] rounded-xl p-4 flex-shrink-0"
    >
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(105deg, transparent 20%, rgba(255,255,255,0.03) 50%, transparent 80%)',
        }}
        animate={{ x: ['-100%', '140%'] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'linear', repeatDelay: 1.1 + delay }}
      />
      <div className="h-[9px] bg-purple-400/15 rounded w-1/4 mb-3" />
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, j) => (
          <div
            key={j}
            className="h-[8px] bg-white/[0.05] rounded"
            style={{ width: j === lines - 1 ? '70%' : '100%' }}
          />
        ))}
      </div>
    </motion.div>
  );
}

function SkeletonScript() {
  const leftCards = [
    { lines: 2, label: '开场钩子' },
    { lines: 2, label: '核心卖点' },
    { lines: 2, label: '信任背书' },
    { lines: 1, label: '收尾 CTA' },
    { lines: 1, label: 'BGM 风格' },
  ];
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Left: script field cards */}
      <div className="space-y-3">
        {leftCards.map((c, i) => (
          <ShimmerScriptCard key={c.label} lines={c.lines} delay={i * 0.05} />
        ))}
      </div>
      {/* Right: timeline */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, delay: 0.08 }}
        className="relative overflow-hidden bg-white/[0.03] border border-white/[0.07] rounded-2xl p-5"
      >
        <motion.div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(105deg, transparent 20%, rgba(255,255,255,0.025) 50%, transparent 80%)',
          }}
          animate={{ x: ['-100%', '140%'] }}
          transition={{ duration: 2.0, repeat: Infinity, ease: 'linear', repeatDelay: 1.4 }}
        />
        {/* Timeline title */}
        <div className="h-[10px] bg-white/[0.07] rounded w-1/3 mb-5" />
        {/* Timeline rows */}
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-3 mb-4">
            <div className="h-[9px] bg-purple-500/20 rounded w-10 flex-shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1.5">
              <div className="h-[9px] bg-white/[0.06] rounded w-full" />
              <div className="h-[8px] bg-white/[0.04] rounded" style={{ width: `${55 + i * 8}%` }} />
            </div>
          </div>
        ))}
      </motion.div>
    </div>
  );
}

const durationColors: Record<number, string> = {
  15: 'from-blue-600 to-blue-700',
  30: 'from-purple-600 to-purple-700',
  45: 'from-pink-600 to-pink-700',
};

const scriptTourSteps: TourStep[] = [
  {
    target: '[data-tour="script-config"]',
    title: '生成广告脚本',
    description:
      '· 可修改品牌调性，让风格更贴合<br>' +
      '· 点「生成脚本」，约 20 秒出结果<br><br>' +
      '<span style="color:#a78bfa">没有关键词？先去爆款分析填一下</span>',
    side: 'bottom',
  },
  {
    target: '[data-tour="script-after-tip"]',
    title: '三个版本，选一个往下走',
    description:
      '· 切换 <b>15s / 30s / 45s</b> 对比内容<br>' +
      '· 用「AI 质检」检查是否有违规风险<br>' +
      '· 选好后点「进入自动剪辑」',
    side: 'top',
  },
];

export default function ScriptPage({ shared, updateShared, onNext, onNavigateToTab }: Props) {
  const [loading, setLoading] = useState(false);
  const [scripts, setScripts] = useState<any>(shared.scriptsData || null);
  const [selected, setSelected] = useState(0);
  const [brandTone, setBrandTone] = useState('高级感、质感优先、场景化叙事');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<any>(null);

  const tourSteps = useMemo(() => scriptTourSteps, []);

  const handleGenerate = async () => {
    if (!shared.keyword) { setError('请先在爆款分析台填写关键词'); return; }
    setError(''); setLoading(true); setCheckResult(null); setScripts(null);
    try {
      const res = await generateScriptsAPI({
        keyword: shared.keyword, audience: shared.audience,
        category: shared.category, brand_tone: brandTone,
        trend_analysis: shared.trendData,
      });
      setScripts(res.data.data);
      // 生成新脚本时，清空自动剪辑台的所有状态
      updateShared({
        scriptsData: res.data.data,
        jobId: '',
        editorFiles: [],
        editorSelectedScript: 0,
        editorVideoUrl: '',
        editorUploadDone: false,
      });
    } catch (e: any) {
      setError('生成失败：' + (e?.response?.data?.detail || e.message));
    } finally { setLoading(false); }
  };

  const handleQualityCheck = async () => {
    if (!scripts) return;
    setChecking(true);
    try {
      const res = await qualityCheckAPI(scripts.scripts[selected], shared.keyword);
      setCheckResult(res.data.data);
    } catch (e: any) {
      setError('质检失败：' + (e?.response?.data?.detail || e.message));
    } finally { setChecking(false); }
  };

  const currentScript = scripts?.scripts?.[selected];

  return (
    <div className="pb-16">
      <PageTour steps={tourSteps} storageKey={TOUR_KEYS.script} />

      {!shared.trendData && onNavigateToTab && (
        <FlowHintBanner
          actionLabel="去爆款分析"
          onAction={() => onNavigateToTab('analyze')}
        >
          还没有趋势分析结果。请先在<strong className="text-amber-100">爆款分析</strong>
          填写产品信息并点击「开始分析」，再回到这里生成脚本会更贴合赛道。
        </FlowHintBanner>
      )}

      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-1">脚本工坊</h2>
        <p className="text-gray-400 text-sm">AI 创意总监生成3条竖版脚本，Agent 质检员自动审核风险</p>
      </div>

      {/* Config Card */}
      <div className="bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 rounded-2xl p-6 mb-6 shadow-xl" data-tour="script-config">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[220px]">
            <label className="text-xs text-gray-400 mb-1.5 block font-medium">品牌调性</label>
            <input value={brandTone} onChange={e => setBrandTone(e.target.value)}
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:border-purple-500/60 focus:outline-none transition-all" />
          </div>
          <div className="text-xs text-gray-500 pb-2.5 flex gap-3">
            <span>关键词：<span className="text-purple-300 font-medium">{shared.keyword || '—'}</span></span>
            <span>受众：<span className="text-purple-300 font-medium">{shared.audience || '—'}</span></span>
          </div>
          <button data-tour="script-generate-btn" onClick={handleGenerate} disabled={loading}
            className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-purple-900/40 flex items-center gap-2">
            {loading
              ? <><div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" /> 生成中...</>
              : <><span>✍️</span> 生成脚本</>}
          </button>
        </div>
        {error && (
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center gap-2 text-red-400 text-xs bg-red-900/20 border border-red-700/30 rounded-lg px-3 py-2">
            <div className="flex items-start gap-2 flex-1 min-w-0">
              <span>⚠️</span>
              <span className="leading-relaxed">{error}</span>
            </div>
            {(error.startsWith('生成失败') || error.startsWith('质检失败')) && (
              <button
                type="button"
                onClick={() => {
                  const q = error.startsWith('质检失败');
                  const g = error.startsWith('生成失败');
                  setError('');
                  if (q && scripts) handleQualityCheck();
                  else if (g && shared.keyword) handleGenerate();
                }}
                disabled={loading || checking}
                className="self-start sm:self-center rounded-md bg-white/10 hover:bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-red-100 disabled:opacity-50"
              >
                重试
              </button>
            )}
          </div>
        )}
        {loading && (
          <AIGeneratingPanel
            steps={SCRIPT_STEPS}
            stepInterval={2800}
            label="脚本创作中"
          />
        )}
      </div>

      <div
        data-tour="script-after-tip"
        className="mb-6 rounded-xl border border-purple-500/20 bg-purple-500/5 px-4 py-3 text-xs text-gray-400 leading-relaxed"
      >
        <span className="text-purple-400 mr-1">💡</span>
        生成脚本后可切换 <strong className="text-gray-300">15 / 30 / 45 秒</strong> 版本，使用「AI 质检」检查风险，再进入自动剪辑上传素材。
      </div>

      {loading && <SkeletonScript />}

      <AnimatePresence>
        {scripts && !loading && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            {/* Duration Selector */}
            <div className="flex gap-2 mb-5">
              {scripts.scripts?.map((s: any, i: number) => (
                <button key={i} onClick={() => { setSelected(i); setCheckResult(null); updateShared({ editorSelectedScript: i }); }}
                  className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    selected === i
                      ? `bg-gradient-to-r ${durationColors[s.duration] || 'from-purple-600 to-purple-700'} text-white shadow-lg`
                      : 'bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
                  }`}>
                  {s.duration}秒版
                </button>
              ))}
            </div>

            {currentScript && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-5 items-stretch">
                <div className="flex flex-col gap-3">
                  {[
                    { icon: '🎣', label: '开场钩子', content: currentScript.hook, color: 'text-purple-400' },
                    { icon: '⭐', label: '核心卖点', content: currentScript.selling_point, color: 'text-yellow-400' },
                    { icon: '🤝', label: '信任背书', content: currentScript.trust, color: 'text-blue-400' },
                    { icon: '📣', label: '收尾 CTA', content: currentScript.cta, color: 'text-green-400' },
                    { icon: '🎵', label: 'BGM 风格', content: currentScript.bgm_style, color: 'text-pink-400' },
                  ].map(({ icon, label, content, color }, i) => (
                    <motion.div key={label} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                      className="flex-1 bg-white/[0.04] border border-white/10 rounded-xl p-4 hover:bg-white/[0.06] transition-colors">
                      <p className={`text-xs font-semibold mb-1.5 flex items-center gap-1.5 ${color}`}>
                        <span>{icon}</span>{label}
                      </p>
                      <p className="text-gray-300 text-sm leading-relaxed">{content}</p>
                    </motion.div>
                  ))}
                  <div className="flex items-center gap-3 pt-1">
                    <button onClick={handleQualityCheck} disabled={checking}
                      className="text-sm text-gray-400 hover:text-white border border-white/10 hover:border-white/20 px-5 py-2.5 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed">
                      {checking ? '质检中...' : '🔍 AI 质检'}
                    </button>
                    <button
                      onClick={() => {
                        updateShared({ editorSelectedScript: selected });
                        onNext();
                      }}
                      className="text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 px-6 py-2.5 rounded-xl transition-all shadow-lg shadow-purple-900/40"
                    >
                      进入自动剪辑 →
                    </button>
                  </div>
                </div>

                <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
                  className="bg-white/[0.04] border border-white/10 rounded-2xl p-5">
                  <h4 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
                    <span className="w-6 h-6 bg-purple-500/20 rounded-lg flex items-center justify-center text-xs">🎬</span>
                    镜头时间线
                  </h4>
                  <div className="space-y-4">
                    {currentScript.shot_list?.map((shot: any, i: number) => (
                      <div key={i} className="flex gap-3">
                        <div className="flex-shrink-0 text-right">
                          <span className="text-purple-400 font-mono text-xs bg-purple-900/20 px-2 py-0.5 rounded">{shot.time}</span>
                        </div>
                        <div className="flex-1 pb-4 border-b border-white/5 last:border-0">
                          <p className="text-gray-200 text-sm">{shot.description}</p>
                          {shot.caption && <p className="text-gray-500 text-xs mt-1">字幕：{shot.caption}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <p className="text-xs text-gray-500 mb-2.5 font-medium flex items-center gap-1.5">
                      <span className="w-4 h-4 bg-white/5 rounded flex items-center justify-center">💬</span>
                      完整字幕文案
                    </p>
                    <div className="space-y-1.5">
                      {currentScript.shot_list && currentScript.shot_list.length > 0
                        ? currentScript.shot_list
                            .map((s: any, idx: number) => {
                              const cap = (s.caption || '').replace(/[（(]\s*\d+[-~到]\d+\s*s?\s*[)）]/g, '').replace(/\d+[-~]\d+s[)）]?/g, '').trim();
                              if (!cap) return null;
                              return (
                                <div key={idx} className="flex items-start gap-2">
                                  <span className="flex-shrink-0 text-purple-500/70 font-mono text-xs pt-0.5 w-12 text-right">{s.time}</span>
                                  <span className="text-gray-300 text-xs leading-relaxed">{cap}</span>
                                </div>
                              );
                            })
                        : <p className="text-gray-400 text-xs leading-relaxed">{currentScript.subtitle_text?.replace(/[（(]\s*\d+[-~到]\d+\s*s?\s*[)）]/g, '').replace(/\d+[-~]\d+s[)）]?/g, '').trim()}</p>
                      }
                    </div>
                  </div>
                </motion.div>
              </div>
            )}

            {/* Quality Check Result */}
            <AnimatePresence>
              {checkResult && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="mt-4 bg-white/[0.04] border border-white/10 rounded-2xl p-5">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="text-4xl font-bold text-white">{checkResult.score}</div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                          checkResult.risk_level === '低' ? 'bg-green-900/40 text-green-400 border border-green-700/30' :
                          checkResult.risk_level === '中' ? 'bg-yellow-900/40 text-yellow-400 border border-yellow-700/30' :
                          'bg-red-900/40 text-red-400 border border-red-700/30'}`}>
                          风险：{checkResult.risk_level}
                        </span>
                      </div>
                      <p className="text-sm text-gray-300">{checkResult.overall_comment}</p>
                    </div>
                  </div>
                  {checkResult.highlights?.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {checkResult.highlights.map((h: string, i: number) => (
                        <span key={i} className="text-xs bg-green-900/20 border border-green-700/30 text-green-300 px-3 py-1 rounded-full">✓ {h}</span>
                      ))}
                    </div>
                  )}
                  {checkResult.issues?.length > 0 && (
                    <div className="space-y-2">
                      {checkResult.issues.map((issue: any, i: number) => (
                        <div key={i} className="bg-red-900/15 border border-red-700/25 rounded-xl p-3 text-xs">
                          <span className="text-red-400 font-semibold">{issue.type}：</span>
                          <span className="text-gray-300">{issue.description}</span>
                          <span className="text-green-400"> → {issue.suggestion}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
