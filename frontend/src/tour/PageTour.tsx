import { useEffect, useRef, useCallback } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import './driver-theme.css';

export type TourStep = {
  target: string;
  title: string;
  description: string;
  side?: 'top' | 'right' | 'bottom' | 'left' | 'over';
};

export const TOUR_KEYS = {
  analyze: 'ad_tour_analyze_v2',
  script: 'ad_tour_script_v2',
  editor: 'ad_tour_editor_v2',
  library: 'ad_tour_library_v2',
} as const;

/** 旧版 localStorage key，clearAllTours 会一并清掉，避免「点进来永远不弹」 */
const LEGACY_TOUR_KEYS = [
  'ad_tour_analyze_v1',
  'ad_tour_script_v1',
  'ad_tour_editor_v1',
  'ad_tour_library_v1',
  'ad_agent_skip_guide_v1',
  'ad_agent_full_flow_done_v1',
] as const;

/**
 * 历史兼容：旧版在「保存到成片库」时写入；现自动引导不依赖此 key，仅保留给手动「新手引导」清理。
 */
export const AUTO_TOUR_OFF_KEY = 'ad_agent_full_flow_done_v2';

/** 用户点「不再自动提示」后写入，不再自动弹任何页引导 */
export const SKIP_GUIDE_KEY = 'ad_agent_skip_guide_v2';

/**
 * 用户已跑通整条链路（在剪辑页成功「保存到成片库」）后写入。
 * 之后 analyze/script/editor 不再自动弹引导；成片库若本页引导未看过，仍可自动弹一次。
 */
export const FIRST_FLOW_COMPLETE_KEY = 'ad_agent_first_flow_complete_v2';

export const TOUR_EVENT = 'ad-agent-start-tour';

export function clearAllTours() {
  try {
    Object.values(TOUR_KEYS).forEach((k) => localStorage.removeItem(k));
    LEGACY_TOUR_KEYS.forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem(AUTO_TOUR_OFF_KEY);
    localStorage.removeItem(SKIP_GUIDE_KEY);
    localStorage.removeItem(FIRST_FLOW_COMPLETE_KEY);
    localStorage.removeItem('ad_agent_full_flow_done_v1');
    localStorage.removeItem('ad_agent_skip_guide_v1');
  } catch {
    /* private mode / disabled storage */
  }
}

/** 仅标记当前 Tab 引导已处理，其它 Tab 仍会按规则自动弹 */
export function skipCurrentTabGuidance(storageKey: string) {
  try {
    localStorage.setItem(storageKey, '1');
  } catch {
    /* noop */
  }
}

/** 全程不再自动弹出任何引导 */
export function skipAllGuidance() {
  try {
    localStorage.setItem(SKIP_GUIDE_KEY, '1');
    Object.values(TOUR_KEYS).forEach((k) => localStorage.setItem(k, '1'));
  } catch {
    /* noop */
  }
}

/** 剪辑页成功保存到成片库后调用：后续仅成片库可能再自动弹一次引导 */
export function markFirstFlowCompleted() {
  try {
    localStorage.setItem(FIRST_FLOW_COMPLETE_KEY, '1');
  } catch {
    /* noop */
  }
}

type Props = {
  steps: TourStep[];
  storageKey: string;
};

export default function PageTour({ steps, storageKey }: Props) {
  const firstStepSelector = steps[0]?.target ?? '';
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const driverInstanceRef = useRef<ReturnType<typeof driver> | null>(null);
  const storageKeyRef = useRef(storageKey);
  storageKeyRef.current = storageKey;
  const skipPersistRef = useRef(false);

  const destroyDriver = useCallback(() => {
    skipPersistRef.current = true;
    try {
      driverInstanceRef.current?.destroy();
    } catch {
      /* noop */
    } finally {
      skipPersistRef.current = false;
      driverInstanceRef.current = null;
    }
  }, []);

  const startDrive = useCallback(() => {
    destroyDriver();
    const list = stepsRef.current;
    if (!list.length) return;

    const d = driver({
      showProgress: true,
      animate: true,
      allowClose: true,
      overlayOpacity: 0.78,
      overlayColor: '#030712',
      smoothScroll: true,
      stagePadding: 10,
      stageRadius: 14,
      nextBtnText: '下一步',
      prevBtnText: '上一步',
      doneBtnText: '完成',
      progressText: '{{current}} / {{total}}',
      popoverClass: 'driverjs-ad-agent',
      showButtons: ['next', 'previous', 'close'],
      onPopoverRender: (popover) => {
        try {
          if (popover.closeButton) popover.closeButton.style.display = 'none';
        } catch {
          /* noop */
        }
        const footer = popover.footer;
        footer.classList.add('driverjs-tour-footer');

        let wrap = footer.querySelector<HTMLDivElement>('.driverjs-skip-wrap');
        if (!wrap) {
          wrap = document.createElement('div');
          wrap.className = 'driverjs-skip-wrap';

          const skipPage = document.createElement('button');
          skipPage.type = 'button';
          skipPage.className = 'driverjs-skip-page';
          skipPage.textContent = '跳过本页';
          skipPage.setAttribute('aria-label', '关闭本页引导，其它页仍会提示');
          skipPage.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            skipCurrentTabGuidance(storageKeyRef.current);
            skipPersistRef.current = true;
            driverInstanceRef.current?.destroy();
            window.setTimeout(() => {
              skipPersistRef.current = false;
            }, 0);
          });

          const skipAllBtn = document.createElement('button');
          skipAllBtn.type = 'button';
          skipAllBtn.className = 'driverjs-skip-all';
          skipAllBtn.textContent = '不再自动提示';
          skipAllBtn.setAttribute('aria-label', '全程不再自动弹出新手引导');
          skipAllBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            skipAllGuidance();
            skipPersistRef.current = true;
            driverInstanceRef.current?.destroy();
            window.setTimeout(() => {
              skipPersistRef.current = false;
            }, 0);
          });

          wrap.appendChild(skipPage);
          wrap.appendChild(skipAllBtn);
          footer.insertBefore(wrap, footer.firstChild);
        }
      },
      onCloseClick: (_el, _step, { driver: drv }) => {
        skipCurrentTabGuidance(storageKeyRef.current);
        skipPersistRef.current = true;
        drv.destroy();
        window.setTimeout(() => {
          skipPersistRef.current = false;
        }, 0);
      },
      steps: list.map((s) => ({
        element: s.target,
        popover: {
          title: s.title,
          description: s.description,
          side: s.side || 'bottom',
          align: 'start',
        },
      })),
      onDestroyed: () => {
        if (!skipPersistRef.current) {
          localStorage.setItem(storageKeyRef.current, '1');
        }
        driverInstanceRef.current = null;
      },
    });
    driverInstanceRef.current = d;
    d.drive();
  }, [destroyDriver]);

  // 自动弹出：未「不再自动提示」且未完成整条链路前，各 Tab 首次进入弹一次；保存成片后仅成片库还可弹一次
  // 从落地页进入时：爆款分析可强制再弹（清除本页已看完标记）
  useEffect(() => {
    if (typeof window === 'undefined' || !steps.length) return;

    let skipAll = false;
    let flowComplete = false;
    let completedThisTab = false;
    try {
      skipAll = Boolean(localStorage.getItem(SKIP_GUIDE_KEY));
      flowComplete = Boolean(localStorage.getItem(FIRST_FLOW_COMPLETE_KEY));
      completedThisTab = Boolean(localStorage.getItem(storageKey));
    } catch {
      /* 无法读存储时不拦截，尽量仍尝试弹出 */
    }
    if (skipAll) return;

    let fromLanding = false;
    try {
      if (sessionStorage.getItem('ad_agent_from_landing') === '1') {
        sessionStorage.removeItem('ad_agent_from_landing');
        fromLanding = true;
      }
    } catch {
      /* noop */
    }

    try {
      if (fromLanding && storageKey === TOUR_KEYS.analyze) {
        localStorage.removeItem(storageKey);
      }
    } catch {
      /* noop */
    }

    // 落地后重新算「本页是否已看完」（爆款分析可能被上面清掉）
    try {
      completedThisTab = Boolean(localStorage.getItem(storageKey));
    } catch {
      /* noop */
    }
    if (flowComplete) {
      if (storageKey !== TOUR_KEYS.library) return;
      if (completedThisTab) return;
    } else if (completedThisTab) {
      return;
    }

    // 等 Framer Motion 入场 + 首帧布局后再启动，避免 querySelector 不到或 driver 静默失败
    const delayMs = fromLanding && storageKey === TOUR_KEYS.analyze ? 480 : 520;

    const firstSelector = firstStepSelector;
    let rafId = 0;
    let cancelled = false;

    const tryDrive = (attempt: number) => {
      if (cancelled) return;
      const ok =
        typeof firstSelector === 'string' && document.querySelector(firstSelector) != null;
      if (ok || attempt >= 72) {
        startDrive();
        return;
      }
      rafId = window.requestAnimationFrame(() => tryDrive(attempt + 1));
    };

    const t = window.setTimeout(() => {
      tryDrive(0);
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
      window.cancelAnimationFrame(rafId);
      destroyDriver();
    };
  }, [storageKey, steps.length, startDrive, destroyDriver, firstStepSelector]);

  useEffect(() => {
    const onRestart = () => {
      localStorage.removeItem(storageKeyRef.current);
      destroyDriver();
      window.setTimeout(() => startDrive(), 420);
    };
    window.addEventListener(TOUR_EVENT, onRestart);
    return () => window.removeEventListener(TOUR_EVENT, onRestart);
  }, [startDrive, destroyDriver]);

  return null;
}
