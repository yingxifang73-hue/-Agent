import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { listJobsAPI, deleteJobAPI, renameJobAPI, setCoverAPI } from '../api';
import PageTour, { TOUR_KEYS, type TourStep } from '../tour/PageTour';

const BASE = process.env.REACT_APP_API_URL || '';

const DOW = ['一', '二', '三', '四', '五', '六', '日'];
const MONTH_NAMES = ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'];

function toDateStr(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function DatePicker({
  value,
  onChange,
  placeholder = '选择日期',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const today = new Date();
  const todayStr = toDateStr(today.getFullYear(), today.getMonth(), today.getDate());
  const initDate = value ? new Date(value + 'T00:00:00') : today;
  const [viewYear, setViewYear] = useState(initDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initDate.getMonth());
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const fn = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, [open]);

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); }
    else setViewMonth(m => m - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); }
    else setViewMonth(m => m + 1);
  };

  const firstDow = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const displayLabel = value
    ? new Date(value + 'T00:00:00').toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' })
    : '';

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-2 bg-white/[0.04] border rounded-xl px-3 py-2 text-sm transition-all ${
          open ? 'border-purple-500/50' : 'border-white/10 hover:border-white/[0.18]'
        }`}
      >
        <svg className="w-3.5 h-3.5 text-gray-500 flex-shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="2" y="3" width="12" height="11" rx="1.5"/>
          <path d="M2 7h12M5 1v3M11 1v3" strokeLinecap="round"/>
        </svg>
        <span className={value ? 'text-gray-200' : 'text-gray-600'}>
          {displayLabel || placeholder}
        </span>
        {value && (
          <span
            role="button"
            onClick={e => { e.stopPropagation(); onChange(''); }}
            className="text-gray-600 hover:text-gray-400 text-xs ml-0.5 leading-none"
          >✕</span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            className="absolute z-50 mt-1.5 w-[232px] rounded-2xl border border-white/[0.09] shadow-2xl shadow-black/70 overflow-hidden"
            style={{ background: 'linear-gradient(155deg, #17112b 0%, #0e0b1c 100%)' }}
          >
            {/* Month nav */}
            <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
              <span className="text-[13px] font-semibold text-gray-200">
                {viewYear}年 {MONTH_NAMES[viewMonth]}
              </span>
              <div className="flex gap-0.5">
                {[prevMonth, nextMonth].map((fn, i) => (
                  <button key={i} onClick={fn}
                    className="w-7 h-7 rounded-lg hover:bg-white/8 flex items-center justify-center text-gray-500 hover:text-white transition">
                    <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.8">
                      {i === 0
                        ? <path d="M7 1.5L3.5 5.5 7 9.5" strokeLinecap="round" strokeLinejoin="round"/>
                        : <path d="M4 1.5L7.5 5.5 4 9.5" strokeLinecap="round" strokeLinejoin="round"/>
                      }
                    </svg>
                  </button>
                ))}
              </div>
            </div>

            {/* Day headers */}
            <div className="grid grid-cols-7 px-3 mb-0.5">
              {DOW.map(d => (
                <div key={d} className="text-center text-[10px] font-medium text-gray-600 py-1">{d}</div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 gap-y-0.5 px-3 pb-3">
              {cells.map((day, idx) => {
                if (!day) return <div key={`e${idx}`} />;
                const ds = toDateStr(viewYear, viewMonth, day);
                const selected = ds === value;
                const isToday = ds === todayStr;
                return (
                  <button key={ds}
                    onClick={() => { onChange(ds); setOpen(false); }}
                    className={`w-full aspect-square rounded-lg text-xs font-medium transition-all ${
                      selected
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-900/50'
                        : isToday
                        ? 'text-purple-400 ring-1 ring-purple-500/40 hover:bg-purple-500/15'
                        : 'text-gray-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center px-4 py-2.5 border-t border-white/[0.06]">
              <button onClick={() => { onChange(''); setOpen(false); }}
                className="text-xs text-gray-500 hover:text-gray-300 transition">清除</button>
              <button onClick={() => { onChange(todayStr); setOpen(false); }}
                className="text-xs text-purple-400 hover:text-purple-300 font-medium transition">今天</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface VideoItem {
  filename: string;
  url: string;
  size_mb: number;
  created: number;
  thumbs: string[];
  cover: string;
}

function SkeletonCard() {
  return (
    <div className="bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden animate-pulse">
      <div className="aspect-[9/16] bg-white/5" />
      <div className="p-3 space-y-2">
        <div className="h-2.5 bg-white/8 rounded w-3/4" />
        <div className="h-2 bg-white/5 rounded w-1/2" />
      </div>
    </div>
  );
}

function VideoModal({
  video, onClose, onDelete, onRename, onCoverChange,
}: {
  video: VideoItem;
  onClose: () => void;
  onDelete: (f: string) => void;
  onRename: (oldF: string, newF: string) => void;
  onCoverChange: (filename: string, cover: string) => void;
}) {
  const url = `${BASE}${video.url}`;
  const defaultName = video.filename.replace('ad_', '').replace('.mp4', '');
  const [editName, setEditName] = useState(defaultName);
  const [editing, setEditing] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [settingCover, setSettingCover] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${editName}.mp4`;
      a.click();
      URL.revokeObjectURL(a.href);
    } catch {
      window.open(url, '_blank');
    } finally {
      setDownloading(false);
    }
  };

  // 用 index 追踪选中状态，初始值从 cover 路径反推
  const initIdx = video.thumbs?.length
    ? Math.max(video.thumbs.indexOf(video.cover), 0)
    : 0;
  const [selectedIndex, setSelectedIndex] = useState(initIdx);

  // 关闭时把当前选中的缩略图同步为卡片封面
  const handleClose = () => {
    const thumbUrl = video.thumbs?.[selectedIndex];
    if (thumbUrl) onCoverChange(video.filename, thumbUrl);
    onClose();
  };

  const handleRename = async () => {
    const newName = editName.trim();
    if (!newName || newName === defaultName) { setEditing(false); return; }
    setRenaming(true);
    try {
      await renameJobAPI(video.filename, newName + '.mp4');
      onRename(video.filename, newName + '.mp4');
    } catch (_) {
      setEditName(defaultName);
    } finally { setEditing(false); setRenaming(false); }
  };

  const handleSetCover = async (index: number) => {
    setSelectedIndex(index); // 立即高亮
    setSettingCover(true);
    try {
      await setCoverAPI(video.filename, index);
    } catch (_) {} finally { setSettingCover(false); }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-6"
        onClick={handleClose}
      >
        <div className="absolute inset-0 bg-black/85 backdrop-blur-lg" />
        <motion.div
          initial={{ scale: 0.88, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.88, opacity: 0, y: 20 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          className="relative z-10 flex gap-8 items-center bg-white/[0.04] border border-white/10 rounded-3xl p-6 shadow-2xl backdrop-blur-sm"
          onClick={e => e.stopPropagation()}
        >
          {/* Video */}
          <video
            src={url}
            controls autoPlay
            className="rounded-2xl shadow-xl border border-white/10 bg-black flex-shrink-0"
            style={{ height: '70vh', maxHeight: 600, aspectRatio: '9/16' }}
          />

          {/* Info Panel */}
          <div className="w-60 flex flex-col gap-4 self-stretch">

            {/* Editable Name */}
            <div>
              {editing ? (
                <input
                  autoFocus value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onBlur={handleRename}
                  onKeyDown={e => { if (e.key === 'Enter') handleRename(); if (e.key === 'Escape') { setEditName(defaultName); setEditing(false); } }}
                  disabled={renaming}
                  className="w-full bg-white/10 border border-purple-500/60 rounded-lg px-3 py-1.5 text-white text-sm font-semibold focus:outline-none disabled:opacity-60"
                />
              ) : (
                <div className="group flex items-center gap-2 cursor-pointer" onClick={() => setEditing(true)}>
                  <h3 className="text-base font-semibold text-white truncate">{editName}</h3>
                  <span className="text-gray-600 group-hover:text-gray-400 transition text-xs flex-shrink-0">✎</span>
                </div>
              )}
              <p className="text-xs text-gray-500 mt-0.5">
                {new Date(video.created * 1000).toLocaleString('zh-CN', {
                  year: 'numeric', month: '2-digit', day: '2-digit',
                  hour: '2-digit', minute: '2-digit'
                })}
              </p>
            </div>

            {/* Cover Selector */}
            {video.thumbs && video.thumbs.length > 0 && (
              <div>
                <p className="text-xs text-gray-500 mb-2 flex items-center gap-1.5">
                  <span>🖼</span> 选择封面
                  {settingCover && <span className="text-purple-400 animate-pulse ml-1">设置中...</span>}
                </p>
                <div className="flex gap-2">
                  {video.thumbs.map((thumb, i) => {
                    const isActive = selectedIndex === i;
                    return (
                      <div key={i} className={`relative flex-1 aspect-[9/16] rounded-xl transition-all duration-200 cursor-pointer
                        ${isActive ? 'ring-2 ring-purple-500 ring-offset-2 ring-offset-black/80' : 'opacity-55 hover:opacity-90'}`}
                        onClick={() => handleSetCover(i)}
                      >
                        <img
                          src={`${BASE}${thumb}`}
                          alt={`封面${i + 1}`}
                          className="w-full h-full object-cover rounded-xl"
                        />
                        {isActive && (
                          <div className="absolute inset-0 rounded-xl bg-purple-500/15 flex items-end justify-center pb-1.5">
                            <span className="text-white text-[10px] font-bold bg-purple-600 px-2 py-0.5 rounded-full">已选</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Meta Info */}
            <div className="bg-white/[0.04] border border-white/8 rounded-2xl p-4 space-y-3">
              {[
                { label: '文件大小', value: `${video.size_mb} MB` },
                { label: '视频规格', value: '1080 × 1920' },
                { label: '帧率', value: '30 fps' },
                { label: '适配平台', value: '抖音 / 快手' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between items-center">
                  <span className="text-xs text-gray-500">{label}</span>
                  <span className="text-xs text-gray-300 font-medium">{value}</span>
                </div>
              ))}
            </div>

            {/* Actions */}
            <div className="mt-auto space-y-2">
              <button
                onClick={handleDownload}
                disabled={downloading}
                className="flex items-center justify-center gap-2 w-full bg-purple-600 hover:bg-purple-500 active:bg-purple-700 disabled:opacity-60 text-white text-sm py-2.5 rounded-xl transition-all font-semibold shadow-lg shadow-purple-900/30"
              >
                {downloading ? (
                  <svg className="w-4 h-4 animate-spin" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M8 2a6 6 0 1 1 0 12A6 6 0 0 1 8 2z" strokeOpacity="0.3"/>
                    <path d="M8 2a6 6 0 0 1 6 6" strokeLinecap="round"/>
                  </svg>
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M8 2v8M5 7l3 3 3-3" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M3 13h10" strokeLinecap="round"/>
                  </svg>
                )}
                {downloading ? '下载中...' : '下载视频'}
              </button>

              {!confirmDel ? (
                <button
                  onClick={() => setConfirmDel(true)}
                  className="w-full bg-white/5 hover:bg-red-500/10 border border-white/8 hover:border-red-500/30 text-gray-500 hover:text-red-400 text-sm py-2.5 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M2 3.5h10M5.5 3.5V2.5a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 .5.5v1M3.5 3.5l.5 8h6l.5-8" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  删除成片
                </button>
              ) : (
                <div className="bg-red-900/20 border border-red-700/30 rounded-xl p-3 space-y-2">
                  <p className="text-xs text-red-300 text-center leading-relaxed">
                    将从服务器永久删除该成片，无法恢复。确认删除？
                  </p>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmDel(false)}
                      className="flex-1 bg-white/8 hover:bg-white/12 text-gray-300 text-xs py-1.5 rounded-lg transition">
                      取消
                    </button>
                    <button onClick={() => { onDelete(video.filename); handleClose(); }}
                      className="flex-1 bg-red-600 hover:bg-red-500 text-white text-xs py-1.5 rounded-lg transition font-medium">
                      确认删除
                    </button>
                  </div>
                </div>
              )}

              <button onClick={handleClose}
                className="w-full bg-white/5 hover:bg-white/10 border border-white/8 text-gray-500 hover:text-gray-300 text-sm py-2 rounded-xl transition-all">
                关闭
              </button>
            </div>
          </div>
        </motion.div>

        <button onClick={handleClose}
          className="absolute top-5 right-5 z-20 w-8 h-8 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-gray-400 hover:text-white transition text-sm">
          ✕
        </button>
      </motion.div>
    </AnimatePresence>
  );
}

const libraryTourSteps: TourStep[] = [
  {
    target: '[data-tour="library-toolbar"]',
    title: '你的成片都在这里',
    description:
      '· 点卡片可全屏预览、修改名称<br>' +
      '· 可选择封面，然后下载到本地<br>' +
      '· 搜索框和日期可快速定位成片',
    side: 'bottom',
  },
];

interface LibraryPageProps {
  onGoToEditor?: () => void;
  listRefreshKey?: number;
}

export default function LibraryPage({ onGoToEditor, listRefreshKey }: LibraryPageProps) {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<VideoItem | null>(null);
  const [deletingFile, setDeletingFile] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const res = await listJobsAPI();
      const data = res.data.data;
      if (!Array.isArray(data)) {
        setError('成片库数据格式异常，请重启后端后刷新');
        setVideos([]);
        return;
      }
      setVideos(data);
    } catch (e: any) {
      setError('加载失败：' + (e?.response?.data?.detail || e.message));
    } finally { setLoading(false); }
  };

  const handleDelete = async (filename: string) => {
    setDeletingFile(filename);
    try {
      await deleteJobAPI(filename);
      setVideos(prev => prev.filter(v => v.filename !== filename));
    } catch (e: any) {
      setError('删除失败：' + (e?.response?.data?.detail || e.message));
    } finally { setDeletingFile(null); }
  };

  const handleRename = (oldFilename: string, newFilename: string) => {
    setVideos(prev => prev.map(v =>
      v.filename === oldFilename
        ? { ...v, filename: newFilename, url: `/outputs/${newFilename}` }
        : v
    ));
    if (preview?.filename === oldFilename) {
      setPreview(p => p ? { ...p, filename: newFilename, url: `/outputs/${newFilename}` } : null);
    }
  };

  const handleCoverChange = (filename: string, cover: string) => {
    setVideos(prev => prev.map(v => v.filename === filename ? { ...v, cover } : v));
    if (preview?.filename === filename) {
      setPreview(p => p ? { ...p, cover } : null);
    }
  };

  useEffect(() => { fetchVideos(); }, [listRefreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const formatDate = (ts: number) =>
    new Date(ts * 1000).toLocaleString('zh-CN', {
      month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit'
    });

  const tourSteps = useMemo(() => libraryTourSteps, []);

  const filteredVideos = useMemo(() => {
    let list = [...videos];
    // 名称搜索
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(v =>
        v.filename.replace('ad_', '').replace('.mp4', '').toLowerCase().includes(q)
      );
    }
    // 日期起点：选中日期当天 00:00:00
    if (dateFrom) {
      const from = new Date(dateFrom).setHours(0, 0, 0, 0) / 1000;
      list = list.filter(v => v.created >= from);
    }
    // 日期终点：选中日期当天 23:59:59
    if (dateTo) {
      const to = new Date(dateTo).setHours(23, 59, 59, 999) / 1000;
      list = list.filter(v => v.created <= to);
    }
    // 默认最新在前
    list.sort((a, b) => b.created - a.created);
    return list;
  }, [videos, searchQuery, dateFrom, dateTo]);

  return (
    <div className="pb-16">
      <PageTour steps={tourSteps} storageKey={TOUR_KEYS.library} />

      <div className="mb-6" data-tour="library-toolbar">
        <div className="flex items-end justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white mb-1">成片库</h2>
            <p className="text-gray-400 text-sm">点击卡片预览 · 支持编辑文件名、选择封面与下载</p>
          </div>
          <button
            onClick={fetchVideos}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 px-4 py-2 rounded-xl transition-all"
          >
            <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M13.5 8A5.5 5.5 0 1 1 8 2.5" strokeLinecap="round"/>
              <path d="M10.5 2.5H13.5V5.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            刷新列表
          </button>
        </div>

        {/* 搜索 + 日期筛选栏 */}
        {videos.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            {/* 名称搜索 */}
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500 pointer-events-none" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="6.5" cy="6.5" r="4.5"/>
                <path d="M10 10l3.5 3.5" strokeLinecap="round"/>
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="搜索名称..."
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl pl-8 pr-8 py-2 text-sm text-white placeholder-gray-600 focus:border-purple-500/50 focus:outline-none transition-all"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-600 hover:text-gray-400 transition text-xs">✕</button>
              )}
            </div>

            {/* 日期区间 */}
            <div className="flex items-center gap-2">
              <DatePicker value={dateFrom} onChange={setDateFrom} placeholder="开始日期" />
              <span className="text-gray-600 text-xs flex-shrink-0">—</span>
              <DatePicker value={dateTo} onChange={setDateTo} placeholder="结束日期" />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 text-red-400 text-sm bg-red-900/20 border border-red-700/30 rounded-xl px-4 py-3 mb-4">
          <span className="flex-1 leading-relaxed">{error}</span>
          <button
            type="button"
            onClick={fetchVideos}
            disabled={loading}
            className="self-start sm:self-center shrink-0 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 px-3 py-1.5 text-xs font-semibold text-red-100 disabled:opacity-50"
          >
            重试加载
          </button>
        </div>
      )}

      <div data-tour="library-grid" className="min-h-[12rem]">
      {loading && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!loading && videos.length === 0 && !error && (
        <div className="text-center py-24">
          <p className="text-sm text-gray-500">成片库还是空的</p>
        </div>
      )}

      {!loading && videos.length > 0 && filteredVideos.length === 0 && (
        <div className="text-center py-16">
          <p className="text-sm text-gray-500">没有找到符合条件的成片</p>
          <button
            onClick={() => { setSearchQuery(''); setDateFrom(''); setDateTo(''); }}
            className="mt-3 text-xs text-purple-400 hover:text-purple-300 transition"
          >
            清除筛选条件
          </button>
        </div>
      )}

      {!loading && filteredVideos.length > 0 && (
        <>
          <p className="text-xs text-gray-500 mb-4">
            {(searchQuery || dateFrom || dateTo)
              ? <>找到 <span className="text-purple-400 font-medium">{filteredVideos.length}</span> / {videos.length} 条</>
              : <>共 <span className="text-purple-400 font-medium">{videos.length}</span> 条成片</>
            }
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {filteredVideos.map((video, i) => (
              <motion.div
                key={video.filename}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.06 }}
                onClick={() => setPreview(video)}
                className="bg-white/[0.04] border border-white/10 rounded-2xl overflow-hidden hover:border-purple-500/40 hover:shadow-lg hover:shadow-purple-900/20 transition-all group cursor-pointer"
              >
                {/* Thumbnail / Cover */}
                <div className="aspect-[9/16] bg-black relative overflow-hidden">
                  {video.cover ? (
                    /* 有封面时用图片展示，hover 时换成视频预览 */
                    <>
                      <img
                        src={`${BASE}${video.cover}`}
                        alt="封面"
                        className="w-full h-full object-cover group-hover:opacity-0 transition-opacity duration-300"
                      />
                      <video
                        src={`${BASE}${video.url}`}
                        className="absolute inset-0 w-full h-full object-cover opacity-0 group-hover:opacity-100 transition-opacity duration-300 group-hover:scale-105 scale-100 transition-transform"
                        muted loop
                        onMouseEnter={e => (e.target as HTMLVideoElement).play()}
                        onMouseLeave={e => { const v = e.target as HTMLVideoElement; v.pause(); v.currentTime = 0; }}
                      />
                    </>
                  ) : (
                    <video
                      src={`${BASE}${video.url}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      muted loop
                      onMouseEnter={e => (e.target as HTMLVideoElement).play()}
                      onMouseLeave={e => { const v = e.target as HTMLVideoElement; v.pause(); v.currentTime = 0; }}
                    />
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-11 h-11 bg-white/20 backdrop-blur rounded-full flex items-center justify-center border border-white/30">
                      <span className="text-white text-lg ml-0.5">▶</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-3 py-2.5">
                  <p className="text-xs text-gray-400 truncate font-medium">
                    {video.filename.replace('ad_', '').replace('.mp4', '')}
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">{formatDate(video.created)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}
      </div>

      {preview && (
        <VideoModal
          video={preview}
          onClose={() => setPreview(null)}
          onDelete={handleDelete}
          onRename={handleRename}
          onCoverChange={handleCoverChange}
        />
      )}
    </div>
  );
}
