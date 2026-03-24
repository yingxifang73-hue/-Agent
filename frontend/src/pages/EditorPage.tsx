import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { uploadMaterialsAPI, renderVideoAPI, deletePreviewAPI, saveJobAPI, listVoicesAPI, renderStatusAPI } from '../api';
import PageTour, { TOUR_KEYS, markFirstFlowCompleted, type TourStep } from '../tour/PageTour';
import FlowHintBanner from '../components/FlowHintBanner';

interface Props {
  shared: any;
  updateShared: (d: any) => void;
  onNext: () => void;
  onNavigateToTab?: (tab: string) => void;
  onSavedToLibrary?: () => void;
}

function RenderProgress() {
  const [pct, setPct] = useState(4);

  useEffect(() => {
    const t = setInterval(() => {
      setPct(p => {
        if (p >= 90) return p;
        const step = p < 40 ? 6 : p < 70 ? 4 : 2;
        return Math.min(p + step, 90);
      });
    }, 2800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="px-1">
      <div className="flex items-center justify-between text-xs text-gray-400 mb-2">
        <span className="font-medium">渲染进度</span>
        <span className="tabular-nums text-purple-300">{pct}%</span>
      </div>
      <div className="h-2 bg-white/8 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-purple-500 via-fuchsia-500 to-pink-500"
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

const editorTourSteps: TourStep[] = [
  {
    target: '[data-tour="editor-upload"]',
    title: '上传素材（可选）',
    description:
      '· 支持图片（JPG / PNG）和视频（MP4）<br>' +
      '· 点虚线框选文件，再点「上传素材」<br>' +
      '· 不上传也能出片，会用默认占位画面',
    side: 'bottom',
  },
  {
    target: '[data-tour="editor-scripts"]',
    title: '选择脚本版本',
    description:
      '· 选 <b>15s / 30s / 45s</b> 中的一个<br>' +
      '· 短视频建议先用 15s 测试效果<br>' +
      '· 选好后点「一键生成视频」',
    side: 'bottom',
  },
  {
    target: '[data-tour="editor-preview"]',
    title: '预览并保存',
    description:
      '· 视频生成后在这里播放检查<br>' +
      '· 不满意点「重新生成」重来<br>' +
      '· 满意后点「保存到成片库」完成',
    side: 'left',
  },
];

export default function EditorPage({ shared, updateShared, onNext, onNavigateToTab, onSavedToLibrary }: Props) {
  // 从 shared 读取持久化字段，切换 tab 后状态不丢失
  const files: File[] = shared.editorFiles || [];
  const selectedScript: number = shared.editorSelectedScript ?? 0;
  const videoUrl: string = shared.editorVideoUrl || '';
  const uploadDone: boolean = shared.editorUploadDone || false;
  const jobId: string = shared.jobId || '';

  const setFiles = (updater: File[] | ((prev: File[]) => File[])) => {
    const next = typeof updater === 'function' ? updater(files) : updater;
    updateShared({ editorFiles: next });
  };
  const setSelectedScript = (v: number) => updateShared({ editorSelectedScript: v });
  const setVideoUrl = (v: string) => updateShared({ editorVideoUrl: v });
  const setUploadDone = (v: boolean) => updateShared({ editorUploadDone: v });
  const setJobId = (v: string) => updateShared({ jobId: v });

  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [rendering, setRendering] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // TTS 音色
  const [voices, setVoices] = useState<string[]>([]);
  const [selectedVoice, setSelectedVoice] = useState<string>('温柔女声');
  const [ttsEnabled, setTtsEnabled] = useState(true);

  const tourSteps = useMemo(() => editorTourSteps, []);

  // 拉取可用音色列表
  useEffect(() => {
    listVoicesAPI().then(res => {
      if (res.data?.voices?.length) setVoices(res.data.voices);
    }).catch(() => {});
  }, []);

  // 统一管理 object URL，文件列表变化时重新生成
  useEffect(() => {
    const urls = files.map(f => f.type.startsWith('image/') ? URL.createObjectURL(f) : '');
    setPreviewUrls(urls);
    return () => { urls.forEach(u => u && URL.revokeObjectURL(u)); };
  }, [files]);

  const scripts = shared.scriptsData?.scripts || [];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const incoming = Array.from(e.target.files);
      setFiles(prev => {
        const names = new Set(prev.map(f => f.name));
        return [...prev, ...incoming.filter(f => !names.has(f.name))];
      });
      setUploadDone(false);
    }
    e.target.value = '';
  };

  const removeFile = (idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
    setUploadDone(false);
  };

  const handleUpload = async () => {
    setUploading(true);
    try {
      const res = await uploadMaterialsAPI(files);
      const id = res.data.job_id;
      setJobId(id);
      setUploadDone(true);
    } catch (e: any) {
      setError('上传失败：' + (e?.response?.data?.detail || e.message));
    } finally { setUploading(false); }
  };

  const pollRenderStatus = async (renderId: string): Promise<void> => {
    const MAX_WAIT_MS = 600_000; // 最长等 10 分钟
    const INTERVAL_MS = 4_000;
    const start = Date.now();

    while (Date.now() - start < MAX_WAIT_MS) {
      await new Promise(r => setTimeout(r, INTERVAL_MS));
      try {
        const res = await renderStatusAPI(renderId);
        const data = res.data;
        if (data.status === 'done') {
          setVideoUrl((process.env.REACT_APP_API_URL || '') + data.video_url);
          setRendering(false);
          return;
        }
        if (data.status === 'error') {
          setError('渲染失败：' + (data.error || '未知错误'));
          setRendering(false);
          return;
        }
        // status === 'rendering' 继续等
      } catch (_) {
        // 网络抖动，继续重试
      }
    }
    setError('渲染超时，请重试');
    setRendering(false);
  };

  const handleRender = async () => {
    if (!shared.scriptsData) { setError('请先在脚本工坊生成脚本'); return; }
    setError(''); setRendering(true); setVideoUrl('');
    try {
      const voice = ttsEnabled ? selectedVoice : '';
      const res = await renderVideoAPI(jobId || 'demo', selectedScript, shared.keyword || '', JSON.stringify(shared.scriptsData), voice);
      const renderId = res.data.render_id;
      // 异步轮询，不阻塞
      pollRenderStatus(renderId);
    } catch (e: any) {
      setError('渲染失败：' + (e?.response?.data?.detail || e.message));
      setRendering(false);
    }
  };

  const handleDiscard = async () => {
    if (!videoUrl) return;
    const filename = videoUrl.split('/').pop() || '';
    try { await deletePreviewAPI(filename); } catch (_) {}
    setVideoUrl('');
    setError(''); setRendering(true);
    try {
      const voice = ttsEnabled ? selectedVoice : '';
      const res = await renderVideoAPI(jobId || 'demo', selectedScript, shared.keyword || '', JSON.stringify(shared.scriptsData), voice);
      const renderId = res.data.render_id;
      pollRenderStatus(renderId);
    } catch (e: any) {
      setError('渲染失败：' + (e?.response?.data?.detail || e.message));
      setRendering(false);
    }
  };

  const handleSave = async () => {
    if (!videoUrl) return;
    const filename = videoUrl.split('/').pop() || '';
    setSaving(true);
    try {
      await saveJobAPI(filename);
      markFirstFlowCompleted();
      onSavedToLibrary?.();
      setVideoUrl('');
      updateShared({ editorVideoUrl: '' });
      onNext();
    } catch (e: any) {
      setError('保存失败：' + (e?.response?.data?.detail || e.message));
    } finally { setSaving(false); }
  };

  return (
    <div className="pb-16">
      <PageTour steps={tourSteps} storageKey={TOUR_KEYS.editor} />

      {!shared.scriptsData && onNavigateToTab && (
        <FlowHintBanner
          actionLabel="去脚本工坊"
          onAction={() => onNavigateToTab('script')}
        >
          还没有可用的广告脚本。请先在<strong className="text-amber-100">脚本工坊</strong>
          生成脚本，再回到这里合成视频。
        </FlowHintBanner>
      )}

      <div className="mb-8">
        <h2 className="text-2xl font-bold text-white mb-1">自动剪辑台</h2>
        <p className="text-gray-400 text-sm">上传素材包，AI 剪辑导演自动编排时间线，输出抖音 1080×1920 竖版成片</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Panel */}
        <div className="space-y-4">
          {/* Upload */}
          <div className="bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 rounded-2xl p-5" data-tour="editor-upload">
            <h3 className="text-sm font-semibold text-gray-200 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-orange-500/15 rounded-lg flex items-center justify-center text-xs">📁</span>
              素材包上传
              <span className="text-xs text-gray-500 font-normal">（可选，不上传使用占位画面）</span>
            </h3>

            {/* Drop zone */}
            <div onClick={() => fileRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
                files.length > 0 ? 'border-purple-500/40 bg-purple-900/10' : 'border-white/15 hover:border-purple-500/40 hover:bg-white/[0.02]'
              }`}>
              <input ref={fileRef} type="file" multiple accept="image/*,video/*" onChange={handleFileChange} className="hidden" />
              <p className="text-gray-400 text-sm">点击添加图片 / 视频素材</p>
              <p className="text-gray-600 text-xs mt-0.5">JPG · PNG · MP4 均支持</p>
            </div>

            {/* Thumbnails */}
            {files.length > 0 && (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap gap-2">
                  {files.map((f, i) => {
                    const isImg = f.type.startsWith('image/');
                    const url = previewUrls[i] || '';
                    return (
                      <div key={i} className="relative group w-14 h-14 rounded-lg overflow-hidden bg-white/5 border border-white/10 flex-shrink-0">
                        {isImg && url ? (
                          <img
                            src={url}
                            alt=""
                            className="w-full h-full object-cover cursor-pointer"
                            onClick={() => setPreviewIndex(i)}
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-gray-500 gap-0.5">
                            <span className="text-base">🎬</span>
                            <span className="text-[9px] truncate w-full text-center px-0.5">{f.name.slice(0, 6)}</span>
                          </div>
                        )}
                        <button
                          onClick={e => { e.stopPropagation(); removeFile(i); }}
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/60 hover:bg-red-500/90 text-white text-[9px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all z-10">
                          ✕
                        </button>
                      </div>
                    );
                  })}
                </div>

                {!uploadDone ? (
                  <button onClick={handleUpload} disabled={uploading}
                    className="bg-white/10 hover:bg-white/15 border border-white/10 text-gray-300 px-4 py-2 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5">
                    {uploading
                      ? <><div className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" />上传中...</>
                      : <><span>⬆️</span> 上传素材 ({files.length} 个)</>}
                  </button>
                ) : (
                  <span className="text-xs text-green-400 flex items-center gap-1.5">
                    <span>✓</span> 素材已上传 · {files.length} 个文件
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Script Selector */}
          <div className="bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 rounded-2xl p-5" data-tour="editor-scripts">
            <h3 className="text-sm font-semibold text-gray-200 mb-4 flex items-center gap-2">
              <span className="w-6 h-6 bg-purple-500/15 rounded-lg flex items-center justify-center text-xs">📋</span>
              选择脚本版本
            </h3>
            {scripts.length === 0 ? (
              <div className="text-center py-4 text-gray-500 text-sm">请先在脚本工坊生成脚本</div>
            ) : (
              <div className="space-y-2">
                {scripts.map((s: any, i: number) => (
                  <button key={i} onClick={() => setSelectedScript(i)}
                    className={`w-full text-left px-4 py-3 rounded-xl text-sm transition-all ${
                      selectedScript === i
                        ? 'bg-purple-700/40 border border-purple-500/50 text-white'
                        : 'bg-white/[0.03] border border-white/8 text-gray-400 hover:text-white hover:bg-white/[0.06]'
                    }`}>
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{s.duration} 秒版</span>
                      {selectedScript === i && <span className="text-xs text-purple-400">已选择</span>}
                    </div>
                    <span className="text-xs opacity-60 mt-0.5 block">{s.hook?.slice(0, 28)}...</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* TTS 口播配置 */}
          <div className="bg-gradient-to-br from-white/[0.06] to-white/[0.02] border border-white/10 rounded-2xl p-5" data-tour="editor-tts">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
                <span className="w-6 h-6 bg-blue-500/15 rounded-lg flex items-center justify-center text-xs">🎙️</span>
                AI 口播配音
              </h3>
              <button
                onClick={() => setTtsEnabled(v => !v)}
                className={`relative w-10 h-5 rounded-full transition-colors ${ttsEnabled ? 'bg-purple-600' : 'bg-white/15'}`}
              >
                <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${ttsEnabled ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>

            {ttsEnabled ? (
              <div className="space-y-3">
                <p className="text-xs text-gray-500">AI 自动朗读脚本台词，生成口播音轨叠加到视频中</p>
                <div className="grid grid-cols-2 gap-2">
                  {(voices.length > 0 ? voices : ['温柔女声', '活力男声', '专业女声', '沉稳男声', '甜美女声']).map(v => {
                    const icon = v.includes('女') ? '👩' : '👨';
                    return (
                      <button key={v} onClick={() => setSelectedVoice(v)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all text-left ${
                          selectedVoice === v
                            ? 'bg-blue-700/40 border border-blue-500/50 text-white'
                            : 'bg-white/[0.03] border border-white/8 text-gray-400 hover:text-white hover:bg-white/[0.06]'
                        }`}>
                        <span>{icon}</span>
                        <div>
                          <div className="font-semibold">{v}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px] text-gray-600">BGM 背景音乐会自动跟随脚本风格匹配</p>
              </div>
            ) : (
              <p className="text-xs text-gray-600">已关闭口播，视频将只包含 BGM 背景音乐</p>
            )}
          </div>

          {/* Render / Confirm Buttons */}
          <AnimatePresence mode="wait">
            {videoUrl ? (
              <motion.div key="confirm" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="flex gap-3"
                data-tour="editor-render"
              >
                <button onClick={handleDiscard}
                  className="flex-1 py-3.5 rounded-xl text-sm font-semibold text-gray-300 border border-white/15 hover:border-white/30 hover:text-white transition-all">
                  重新生成
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-xl shadow-purple-900/40 flex items-center justify-center gap-2">
                  {saving ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />保存中...</> : '保存到成片库 →'}
                </button>
              </motion.div>
            ) : (
              <motion.button key="render" data-tour="editor-render" onClick={handleRender} disabled={rendering || scripts.length === 0}
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3.5 rounded-xl text-sm font-bold transition-all shadow-xl shadow-purple-900/40 flex items-center justify-center gap-2">
                {rendering
                  ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />渲染中...</>
                  : <><span>🎬</span> 一键生成视频</>}
              </motion.button>
            )}
          </AnimatePresence>

          {/* Render Progress */}
          <AnimatePresence>
            {rendering && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="bg-white/[0.04] border border-white/10 rounded-xl p-4">
                <RenderProgress />
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-red-400 text-xs bg-red-900/20 border border-red-700/30 rounded-xl px-4 py-3">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <span className="flex-shrink-0">⚠️</span>
                <span className="leading-relaxed">{error}</span>
              </div>
              <div className="flex flex-wrap gap-2 flex-shrink-0">
                {error.startsWith('上传失败') && files.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      handleUpload();
                    }}
                    disabled={uploading}
                    className="rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-red-100 disabled:opacity-50"
                  >
                    重试上传
                  </button>
                )}
                {error.startsWith('渲染失败') && shared.scriptsData && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      handleRender();
                    }}
                    disabled={rendering}
                    className="rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-red-100 disabled:opacity-50"
                  >
                    重试渲染
                  </button>
                )}
                {error.startsWith('保存失败') && videoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      handleSave();
                    }}
                    disabled={saving}
                    className="rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-red-100 disabled:opacity-50"
                  >
                    重试保存
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: Preview */}
        <div className="bg-gradient-to-br from-white/[0.04] to-transparent border border-white/10 rounded-2xl p-6 flex flex-col" data-tour="editor-preview">
          <h3 className="text-sm font-semibold text-gray-300 mb-5 flex items-center gap-2">
            <span className="w-6 h-6 bg-blue-500/15 rounded-lg flex items-center justify-center text-xs">📱</span>
            预览区 <span className="text-xs text-gray-600 font-normal">1080 × 1920 竖版</span>
          </h3>

          <div className="flex-1 flex items-center justify-center">
            <AnimatePresence mode="wait">
              {videoUrl ? (
                <motion.div key="video" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  className="w-full flex justify-center">
                  <div className="relative w-full max-w-[260px]">
                    <div className="absolute inset-0 bg-purple-500/15 rounded-2xl blur-2xl -z-10" />
                    <video
                      src={videoUrl}
                      controls
                      autoPlay
                      className="w-full rounded-2xl aspect-[9/16] bg-black shadow-2xl border border-white/10"
                    />
                  </div>
                </motion.div>
              ) : (
                <motion.div key="placeholder" className="text-center text-gray-600">
                  <div className="w-24 h-40 border-2 border-dashed border-white/10 rounded-2xl mx-auto mb-4 flex items-center justify-center">
                    <span className="text-3xl opacity-40">🎬</span>
                  </div>
                  <p className="text-sm">点击"一键生成视频"后在此预览</p>
                  <p className="text-xs mt-1 text-gray-700">支持实时播放</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Image Preview Modal */}
      <AnimatePresence>
        {previewIndex !== null && previewUrls[previewIndex] && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setPreviewIndex(null)}
          >
            <motion.div
              className="relative max-w-xl w-full mx-4"
              initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
              onClick={e => e.stopPropagation()}
            >
              <button onClick={() => setPreviewIndex(null)}
                className="absolute -top-3 -right-3 z-10 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center text-sm transition">
                ✕
              </button>
              <img
                src={previewUrls[previewIndex]}
                alt=""
                className="w-full rounded-2xl shadow-2xl border border-white/10 max-h-[80vh] object-contain bg-black"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
