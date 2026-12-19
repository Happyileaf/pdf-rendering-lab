/**
 * InstanceCard: Host container for a single isolated Renderer Instance.
 * Hosts the iframe runtime, establishes MessageChannel bridge, displays telemetry & logs.
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  RefreshCw,
  Trash2,
  Terminal,
  Settings2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Cpu,
  Eye,
  Sliders,
} from 'lucide-react';
import {
  RendererInstance,
  RenderConfig,
  LogEntry,
  RenderMetrics,
} from '../types/renderer';
import { IframeBridge } from '../services/iframeBridge';
import { SUPPORTED_ENGINES } from '../services/engineRegistry';

interface InstanceCardProps {
  instance: RendererInstance;
  pdfBuffer: ArrayBuffer | null;
  currentPage: number;
  globalScale: number;
  isSyncedZoom: boolean;
  reloadToken?: number;
  onUpdateMetrics: (id: string, metrics: RenderMetrics, imageDataUrl?: string) => void;
  onUpdateStatus: (id: string, status: RendererInstance['status'], error?: string) => void;
  onAddLog: (id: string, log: LogEntry) => void;
  onDocumentLoaded?: (totalPages: number) => void;
  onRemoveInstance: (id: string) => void;
  onOpenLogs: (instance: RendererInstance) => void;
  canRemove: boolean;
  onScrollBroadcast?: (scrollData: { scrollX: number; scrollY: number }) => void;
  syncScrollData?: { scrollX: number; scrollY: number } | null;
}

export const InstanceCard: React.FC<InstanceCardProps> = ({
  instance,
  pdfBuffer,
  currentPage,
  globalScale,
  isSyncedZoom,
  reloadToken = 0,
  onUpdateMetrics,
  onUpdateStatus,
  onAddLog,
  onDocumentLoaded,
  onRemoveInstance,
  onOpenLogs,
  canRemove,
  onScrollBroadcast,
  syncScrollData,
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const bridgeRef = useRef<IframeBridge | null>(null);
  const loadedBufferRef = useRef<ArrayBuffer | null>(null);
  const generationRef = useRef<number>(0);
  const renderSeqRef = useRef<number>(0);
  const initStartedForCurrentLoadRef = useRef<boolean>(false);
  const initDurationMsRef = useRef<number>(0);
  const loadDurationMsRef = useRef<number>(0);

  const [isEngineReady, setIsEngineReady] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [localConfig, setLocalConfig] = useState<RenderConfig>(instance.config);

  // Determine current active scale
  const effectiveScale = isSyncedZoom ? globalScale : localConfig.scale;

  // Step 1: Initialize Bridge & Engine whenever the iframe loads
  const handleIframeLoad = useCallback(async () => {
    if (!iframeRef.current) return;
    initStartedForCurrentLoadRef.current = true;
    const currentGen = ++generationRef.current;

    setIsEngineReady(false);
    loadedBufferRef.current = null;
    initDurationMsRef.current = 0;
    loadDurationMsRef.current = 0;

    try {
      if (bridgeRef.current) {
        bridgeRef.current.destroy();
        bridgeRef.current = null;
      }

      const bridge = new IframeBridge(instance.id, iframeRef.current, {
        onLog: (log) => onAddLog(instance.id, log),
        onScroll: (scrollData) => {
          if (onScrollBroadcast) {
            onScrollBroadcast({ scrollX: scrollData.scrollX, scrollY: scrollData.scrollY });
          }
        },
      });

      await bridge.initConnection();
      if (generationRef.current !== currentGen) {
        bridge.destroy();
        return;
      }
      bridgeRef.current = bridge;

      onUpdateStatus(instance.id, 'initializing');
      const initRes = await bridge.sendAction('INIT_ENGINE', {
        engineId: instance.engineId,
        version: instance.version,
        source: instance.source,
        resources: instance.resourceManifest.resources,
      });

      if (generationRef.current !== currentGen) return;

      initDurationMsRef.current = initRes.metrics?.initDurationMs ?? 0;
      onUpdateStatus(instance.id, 'ready');
      setIsEngineReady(true);
    } catch (err: any) {
      if (generationRef.current !== currentGen) return;
      console.error(`[Instance ${instance.id}] Initialization failed:`, err);
      setIsEngineReady(false);
      onUpdateStatus(instance.id, 'error', err.message || 'Failed to initialize engine runtime');
    }
  }, [
    instance.id,
    instance.engineId,
    instance.version,
    instance.source,
    instance.resourceManifest,
    onAddLog,
    onScrollBroadcast,
    onUpdateStatus,
  ]);

  // Fallback check if iframe finished loading /runtime.html before React bound onLoad
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || initStartedForCurrentLoadRef.current) return;
    try {
      const doc = iframe.contentDocument;
      const pathname = iframe.contentWindow?.location?.pathname || '';
      if (doc && doc.readyState === 'complete' && pathname.endsWith('/runtime.html')) {
        handleIframeLoad();
      }
    } catch {
      // Ignore cross-origin checks if any
    }
  }, [handleIframeLoad]);

  // Step 2: Load document (when buffer changes) and render page (when buffer, page, scale, or config changes)
  useEffect(() => {
    if (!isEngineReady || !bridgeRef.current) return;
    if (!pdfBuffer || pdfBuffer.byteLength === 0) {
      loadedBufferRef.current = null;
      return;
    }

    const bridge = bridgeRef.current;
    const seq = ++renderSeqRef.current;
    const gen = generationRef.current;

    const runLoadAndRender = async () => {
      try {
        if (loadedBufferRef.current !== pdfBuffer) {
          onUpdateStatus(instance.id, 'loading');
          const loadRes = await bridge.sendAction('LOAD_DOCUMENT', { fileBuffer: pdfBuffer });
          if (renderSeqRef.current !== seq || generationRef.current !== gen) return;
          loadedBufferRef.current = pdfBuffer;
          loadDurationMsRef.current = loadRes.metrics?.loadDurationMs ?? 0;
          if (loadRes.payload?.totalPages && onDocumentLoaded) {
            onDocumentLoaded(loadRes.payload.totalPages);
          }
        }

        onUpdateStatus(instance.id, 'rendering');
        const renderRes = await bridge.sendAction('RENDER_PAGE', {
          pageNumber: currentPage,
          config: {
            ...localConfig,
            scale: effectiveScale,
          },
        });
        if (renderSeqRef.current !== seq || generationRef.current !== gen) return;

        if (renderRes.metrics) {
          const renderMs = renderRes.metrics.renderDurationMs ?? 0;
          const mergedMetrics: RenderMetrics = {
            initDurationMs: initDurationMsRef.current,
            loadDurationMs: loadDurationMsRef.current,
            renderDurationMs: renderMs,
            totalDurationMs: initDurationMsRef.current + loadDurationMsRef.current + renderMs,
            canvasWidth: renderRes.metrics.canvasWidth ?? 0,
            canvasHeight: renderRes.metrics.canvasHeight ?? 0,
            dpr: renderRes.metrics.dpr ?? localConfig.dpr,
            memoryFootprintEstimateKb: renderRes.metrics.memoryFootprintEstimateKb,
          };
          onUpdateMetrics(instance.id, mergedMetrics, renderRes.payload?.imageDataUrl);
        }
        onUpdateStatus(instance.id, 'rendered');
      } catch (err: any) {
        if (renderSeqRef.current !== seq || generationRef.current !== gen) return;
        console.error(`[Instance ${instance.id}] Render error:`, err);
        onUpdateStatus(instance.id, 'error', err.message || 'Render failed');
      }
    };

    runLoadAndRender();
  }, [
    isEngineReady,
    pdfBuffer,
    currentPage,
    effectiveScale,
    localConfig,
    instance.id,
    onUpdateStatus,
    onUpdateMetrics,
    onDocumentLoaded,
  ]);

  // Handle synchronized scroll
  useEffect(() => {
    if (syncScrollData && bridgeRef.current) {
      bridgeRef.current.scrollTo(syncScrollData.scrollX, syncScrollData.scrollY);
    }
  }, [syncScrollData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      generationRef.current += 1;
      if (bridgeRef.current) {
        bridgeRef.current.destroy();
        bridgeRef.current = null;
      }
    };
  }, []);

  const handleManualReload = useCallback(() => {
    generationRef.current += 1;
    initStartedForCurrentLoadRef.current = false;
    setIsEngineReady(false);
    loadedBufferRef.current = null;
    onUpdateStatus(instance.id, 'initializing');
    if (iframeRef.current) {
      iframeRef.current.src = `/runtime.html?r=${Date.now()}`;
    } else {
      handleIframeLoad();
    }
  }, [handleIframeLoad, instance.id, onUpdateStatus]);

  // Trigger reload when global reloadToken increments
  const prevReloadTokenRef = useRef<number>(reloadToken);
  useEffect(() => {
    if (reloadToken !== prevReloadTokenRef.current) {
      prevReloadTokenRef.current = reloadToken;
      handleManualReload();
    }
  }, [reloadToken, handleManualReload]);

  const engineDef = SUPPORTED_ENGINES[instance.engineId];

  return (
    <div className="flex flex-col h-full bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs transition-colors">
      {/* Instance Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">
              {engineDef?.name || instance.engineId}
            </span>
            {engineDef?.vendor && (
              <span className="text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0">
                ({engineDef.vendor})
              </span>
            )}
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-neutral-200/80 dark:bg-neutral-700 text-neutral-700 dark:text-neutral-300">
              v{instance.version}
            </span>
            <span className="text-neutral-400 text-xs">·</span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {instance.source === 'builtin' ? '内置版本' : '官方 CDN'}
            </span>
          </div>
        </div>

        {/* Right Action Icons & Status */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Status Label */}
          {instance.status === 'rendered' && instance.metrics && (
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>耗时 {instance.metrics.renderDurationMs}ms</span>
            </div>
          )}

          {instance.status === 'rendering' && (
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-blue-600 dark:text-blue-400">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              <span>渲染中...</span>
            </div>
          )}

          {instance.status === 'error' && (
            <div className="flex items-center gap-1 text-[11px] font-medium text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>渲染异常</span>
            </div>
          )}

          {/* Settings button */}
          <button
            onClick={() => setShowConfig(!showConfig)}
            title="实例渲染参数配置"
            className={`p-1.5 rounded-md transition-colors ${
              showConfig
                ? 'bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100'
                : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-700'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
          </button>

          {/* Logs button */}
          <button
            onClick={() => onOpenLogs(instance)}
            title="查看沙箱运行时日志"
            className="p-1.5 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-700 rounded-md transition-colors relative"
          >
            <Terminal className="w-3.5 h-3.5" />
            {instance.logs.length > 0 && (
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-blue-500"></span>
            )}
          </button>

          {/* Reload button */}
          <button
            onClick={handleManualReload}
            title="重载当前实例"
            className="p-1.5 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-700 rounded-md transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          {/* Remove button */}
          {canRemove && (
            <button
              onClick={() => onRemoveInstance(instance.id)}
              title="移除该渲染实例"
              className="p-1.5 text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Optional In-Card Config Panel */}
      {showConfig && (
        <div className="px-4 py-2.5 bg-neutral-100/70 dark:bg-neutral-800/90 border-b border-neutral-200 dark:border-neutral-700 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-neutral-500 dark:text-neutral-400">DPR 像素比:</span>
            <select
              value={localConfig.dpr}
              onChange={(e) =>
                setLocalConfig({ ...localConfig, dpr: parseFloat(e.target.value) })
              }
              className="bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded px-1.5 py-0.5 font-mono"
            >
              <option value="1">1.0x (标准)</option>
              <option value="1.5">1.5x (中等清晰度)</option>
              <option value="2">2.0x (Retina 视网膜屏)</option>
            </select>
          </div>

          <label className="flex items-center gap-1.5 cursor-pointer text-neutral-700 dark:text-neutral-300">
            <input
              type="checkbox"
              checked={localConfig.enhanceContrast || false}
              onChange={(e) =>
                setLocalConfig({ ...localConfig, enhanceContrast: e.target.checked })
              }
              className="rounded"
            />
            <span>增强对比度</span>
          </label>

          <div className="text-[11px] text-neutral-400 ml-auto font-mono">
            缩放比例: {Math.round(effectiveScale * 100)}% {isSyncedZoom ? '(全局同步)' : '(独立控制)'}
          </div>
        </div>
      )}

      {/* Telemetry Strip */}
      {instance.metrics && (
        <div className="px-4 py-1.5 bg-white dark:bg-neutral-900 border-b border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between text-[11px] font-mono text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-3">
            <span>初始化: <strong className="text-neutral-800 dark:text-neutral-200">{instance.metrics.initDurationMs}ms</strong></span>
            <span>·</span>
            <span>加载: <strong className="text-neutral-800 dark:text-neutral-200">{instance.metrics.loadDurationMs}ms</strong></span>
            <span>·</span>
            <span>渲染: <strong className="text-neutral-800 dark:text-neutral-200">{instance.metrics.renderDurationMs}ms</strong></span>
          </div>
          <div className="flex items-center gap-2">
            <span>{instance.metrics.canvasWidth}×{instance.metrics.canvasHeight}px</span>
            {instance.metrics.memoryFootprintEstimateKb && (
              <>
                <span>·</span>
                <span>{(instance.metrics.memoryFootprintEstimateKb / 1024).toFixed(1)}MB</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Body: Isolated Iframe Container */}
      <div className="relative flex-1 h-[620px] min-h-[540px] bg-neutral-100/50 dark:bg-neutral-950/60 overflow-hidden p-2">
        {(instance.status === 'initializing' || instance.status === 'loading') && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 pointer-events-none bg-neutral-100/60 dark:bg-neutral-950/60 backdrop-blur-[1px]">
            <RefreshCw className="w-5 h-5 text-blue-500 animate-spin" />
            <span className="text-xs font-mono text-neutral-500 dark:text-neutral-400">
              {instance.status === 'initializing' ? '正在初始化沙箱引擎...' : '正在解析基准 PDF 文档...'}
            </span>
          </div>
        )}

        {instance.status === 'error' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-6 text-center bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xs">
            <div className="w-10 h-10 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 mb-1">
              引擎初始化或页面渲染发生异常
            </h4>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-3 font-mono break-all max-w-md">
              {instance.errorMessage || '独立 iframe 沙箱执行上下文报错'}
            </p>
            <button
              onClick={handleManualReload}
              className="px-3 py-1.5 text-xs font-medium text-white bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 rounded-lg transition-colors cursor-pointer"
            >
              重试沙箱运行
            </button>
          </div>
        )}

        <iframe
          ref={iframeRef}
          src="/runtime.html"
          onLoad={handleIframeLoad}
          title={`PDF Engine Runtime - ${instance.id}`}
          sandbox="allow-scripts allow-same-origin"
          className="w-full h-full block border-0 bg-transparent rounded"
        />
      </div>
    </div>
  );
};
