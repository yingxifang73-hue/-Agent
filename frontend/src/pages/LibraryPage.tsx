import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { listJobsAPI, deleteJobAPI, renameJobAPI, setCoverAPI } from '../api';

const BASE = process.env.REACT_APP_API_URL || '';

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
              <a
                href={url}
                download={`${editName}.mp4`}
                className="flex items-center justify-center gap-2 w-full bg-purple-600 hover:bg-purple-500 active:bg-purple-700 text-white text-sm py-2.5 rounded-xl transition-all font-semibold shadow-lg shadow-purple-900/30"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M8 2v8M5 7l3 3 3-3" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M3 13h10" strokeLinecap="round"/>
                </svg>
                下载视频
              </a>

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
                  <p className="text-xs text-red-300 text-center">删除后无法恢复，确认吗？</p>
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

export default function LibraryPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<VideoItem | null>(null);
  const [deletingFile, setDeletingFile] = useState<string | null>(null);

  const fetchVideos = async () => {
    setLoading(true);
    try {
      const res = await listJobsAPI();
      setVideos(res.data.data || []);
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

  useEffect(() => { fetchVideos(); }, []);

  const formatDate = (ts: number) =>
    new Date(ts * 1000).toLocaleString('zh-CN', {
      month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit'
    });

  return (
    <div className="pb-16">
      <div className="flex items-end justify-between mb-8">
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

      {error && <div className="text-red-400 text-sm bg-red-900/20 border border-red-700/30 rounded-xl px-4 py-3 mb-4">{error}</div>}

      {loading && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      )}

      {!loading && videos.length === 0 && (
        <div className="text-center py-24">
          <div className="text-5xl mb-4 opacity-30">📦</div>
          <p className="text-sm font-medium text-gray-500">成片库暂无内容</p>
          <p className="text-xs mt-2 text-gray-600">去"自动剪辑台"生成并保存第一条视频吧</p>
        </div>
      )}

      {!loading && videos.length > 0 && (
        <>
          <p className="text-xs text-gray-500 mb-4">
            共 <span className="text-purple-400 font-medium">{videos.length}</span> 条成片
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {videos.map((video, i) => (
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
