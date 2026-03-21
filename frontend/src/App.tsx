import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AUTO_TOUR_OFF_KEY,
  SKIP_GUIDE_KEY,
  FIRST_FLOW_COMPLETE_KEY,
  TOUR_KEYS,
  clearAllTours,
} from './tour/PageTour';
import LandingPage from './pages/LandingPage';
import AnalyzePage from './pages/AnalyzePage';
import ScriptPage from './pages/ScriptPage';
import EditorPage from './pages/EditorPage';
import LibraryPage from './pages/LibraryPage';

const tabs = [
  { id: 'analyze', label: '爆款分析', icon: '🔥', step: 1, desc: '分析赛道趋势' },
  { id: 'script', label: '脚本工坊', icon: '✍️', step: 2, desc: 'AI生成广告脚本' },
  { id: 'editor', label: '自动剪辑', icon: '🎬', step: 3, desc: '一键合成视频' },
  { id: 'library', label: '成片库', icon: '📦', step: 4, desc: '管理成片' },
];

interface SharedState {
  keyword: string;
  audience: string;
  category: string;
  trendData: any;
  scriptsData: any;
  jobId: string;
  // editor 持久化字段
  editorFiles: File[];
  editorSelectedScript: number;
  editorVideoUrl: string;
  editorUploadDone: boolean;
}

export default function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [activeTab, setActiveTab] = useState('analyze');
  const [libraryListTick, setLibraryListTick] = useState(0);
  const [shared, setShared] = useState<SharedState>({
    keyword: '',
    audience: '',
    category: '',
    trendData: null,
    scriptsData: null,
    jobId: '',
    editorFiles: [],
    editorSelectedScript: 0,
    editorVideoUrl: '',
    editorUploadDone: false,
  });

  const updateShared = (data: Partial<SharedState>) =>
    setShared(prev => ({ ...prev, ...data }));

  const activeIndex = tabs.findIndex(t => t.id === activeTab);

  const goToTab = (id: string) => setActiveTab(id);

  /** 用于步骤条悬停提示：软引导，不强制禁点 */
  const tabHint = (id: string): string | undefined => {
    if (id === 'script' && !shared.trendData) return '建议先在「爆款分析」跑完分析，脚本会更准';
    if (id === 'editor' && !shared.scriptsData) return '请先在「脚本工坊」生成脚本';
    if (id === 'library' && !shared.scriptsData) return '生成并保存成片后，会出现在成片库';
    return undefined;
  };

  if (showLanding) {
    return (
      <AnimatePresence>
        <motion.div
          key="landing"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.4 }}
        >
          <LandingPage
            onEnter={() => {
              try {
                clearAllTours();
                sessionStorage.setItem('ad_agent_from_landing', '1');
              } catch {
                /* private mode */
              }
              setShowLanding(false);
            }}
          />
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <motion.div
      key="app"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen bg-gradient-to-br from-gray-950 via-purple-950/30 to-gray-950"
    >
      {/* Header */}
      <header className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Logo icon */}
            <div className="relative w-8 h-8 flex-shrink-0">
              <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 opacity-90 shadow-lg shadow-purple-900/60" />
              <div className="absolute inset-0 rounded-xl flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M9 2L11.5 7H16.5L12.5 10.5L14 15.5L9 12.5L4 15.5L5.5 10.5L1.5 7H6.5L9 2Z" fill="white" fillOpacity="0.95"/>
                </svg>
              </div>
            </div>
            {/* Title */}
            <span className="text-[14px] font-semibold tracking-wide text-white">广告自动生成系统</span>
          </div>
          <button
            type="button"
            onClick={() => {
              const map: Record<string, string> = {
                analyze: TOUR_KEYS.analyze,
                script: TOUR_KEYS.script,
                editor: TOUR_KEYS.editor,
                library: TOUR_KEYS.library,
              };
              localStorage.removeItem(AUTO_TOUR_OFF_KEY);
              localStorage.removeItem(SKIP_GUIDE_KEY);
              localStorage.removeItem(FIRST_FLOW_COMPLETE_KEY);
              localStorage.removeItem(map[activeTab] || TOUR_KEYS.analyze);
              window.dispatchEvent(new Event('ad-agent-start-tour'));
            }}
            className="text-xs text-purple-400/90 hover:text-purple-300 px-3 py-1.5 rounded-lg border border-purple-500/25 hover:border-purple-400/50 bg-purple-500/5 transition-colors"
          >
            新手引导
          </button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 pt-8">
        {/* Step Progress Bar */}
        <div className="mb-8" data-tour="flow-nav">
          <div className="flex items-center gap-0">
            {tabs.map((tab, i) => (
              <React.Fragment key={tab.id}>
                <button
                  type="button"
                  title={tabHint(tab.id)}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative group ${
                    activeTab === tab.id
                      ? 'bg-purple-600/90 text-white shadow-lg shadow-purple-900/40'
                      : i < activeIndex
                      ? 'text-purple-300 hover:text-white hover:bg-white/5'
                      : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-white/20 text-white'
                      : i < activeIndex
                      ? 'bg-purple-500/30 text-purple-300'
                      : 'bg-white/5 text-gray-500'
                  }`}>
                    {i < activeIndex ? '✓' : tab.step}
                  </span>
                  <span className="hidden sm:block">{tab.label}</span>
                  <span className="sm:hidden">{tab.icon}</span>
                </button>
                {i < tabs.length - 1 && (
                  <div className={`h-px flex-1 mx-1 ${i < activeIndex ? 'bg-purple-600/60' : 'bg-white/5'}`} />
                )}
              </React.Fragment>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2 ml-1">
            第 {activeIndex + 1} 步 / 共 4 步 — {tabs[activeIndex]?.desc}
          </p>
        </div>

        {/* Page Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {activeTab === 'analyze' && (
              <AnalyzePage shared={shared} updateShared={updateShared} onNext={() => setActiveTab('script')} />
            )}
            {activeTab === 'script' && (
              <ScriptPage
                shared={shared}
                updateShared={updateShared}
                onNext={() => setActiveTab('editor')}
                onNavigateToTab={goToTab}
              />
            )}
            {activeTab === 'editor' && (
              <EditorPage
                shared={shared}
                updateShared={updateShared}
                onNext={() => setActiveTab('library')}
                onNavigateToTab={goToTab}
                onSavedToLibrary={() => setLibraryListTick(t => t + 1)}
              />
            )}
            {activeTab === 'library' && (
              <LibraryPage
                onGoToEditor={() => setActiveTab('editor')}
                listRefreshKey={libraryListTick}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
