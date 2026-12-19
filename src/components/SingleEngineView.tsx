/**
 * SingleEngineView: Single-instance sandboxed runtime switcher.
 * Left sidebar selects and switches rendering engines/versions.
 * Every switch destroys the previous isolated iframe instance and creates a fresh one on the right.
 */

import React, { useState, useCallback, useRef } from 'react';
import { Cpu, AlertTriangle, RefreshCw } from 'lucide-react';
import {
  EngineSource,
  LogEntry,
  PdfFileMetadata,
  RenderMetrics,
  RendererInstance,
  WorkspaceLayout,
  WorkspaceSync,
} from '../types/renderer';
import {
  SUPPORTED_ENGINES,
  resolveResourceManifest,
  validateCustomVersion,
} from '../services/engineRegistry';
import { SamplePdfDefinition } from '../services/samplePdfs';
import { DocumentBar } from './DocumentBar';
import { InstanceCard } from './InstanceCard';

interface SingleEngineViewProps {
  currentPdf: PdfFileMetadata | null;
  onLoadFile: (file: File) => void;
  onLoadSample: (sample: SamplePdfDefinition) => void;
  onClearPdf: () => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  globalScale: number;
  onScaleChange: (scale: number) => void;
  onDocumentLoaded: (totalPages: number) => void;
  onOpenLogs: (instance: RendererInstance) => void;
}

const DEFAULT_ENGINE_ID = 'pdfjs';
const DEFAULT_VERSION = '3.11.174';
const DEFAULT_SOURCE: EngineSource = 'builtin';

function createFreshInstance(
  engineId: string,
  version: string,
  source: EngineSource,
  scale: number,
  currentPage: number,
  totalPages: number,
  seq: number
): RendererInstance {
  const engineDef = SUPPORTED_ENGINES[engineId];
  const manifest = resolveResourceManifest(engineId, version, source);
  const safeVer = version.replace(/[^a-zA-Z0-9_-]/g, '_');

  return {
    id: `single_${engineId}_${safeVer}_${Date.now().toString(36)}_${seq}`,
    name: `${engineDef?.name || engineId} v${version}`,
    engineId,
    version,
    source,
    resourceManifest: manifest,
    config: {
      dpr: 1.5,
      scale,
      renderTextLayer: true,
      renderAnnotationLayer: true,
    },
    status: 'initializing',
    currentPage,
    totalPages,
    logs: [],
  };
}

export const SingleEngineView: React.FC<SingleEngineViewProps> = ({
  currentPdf,
  onLoadFile,
  onLoadSample,
  onClearPdf,
  currentPage,
  totalPages,
  onPageChange,
  globalScale,
  onScaleChange,
  onDocumentLoaded,
  onOpenLogs,
}) => {
  const seqRef = useRef<number>(1);

  const [activeInstance, setActiveInstance] = useState<RendererInstance>(() =>
    createFreshInstance(
      DEFAULT_ENGINE_ID,
      DEFAULT_VERSION,
      DEFAULT_SOURCE,
      globalScale,
      currentPage,
      totalPages,
      1
    )
  );
  const [reloadToken, setReloadToken] = useState<number>(0);
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [customVersionInput, setCustomVersionInput] = useState<string>('');
  const [customError, setCustomError] = useState<string | null>(null);

  // Dummy layout/sync props for DocumentBar (single viewport mode)
  const [layout] = useState<WorkspaceLayout>('single');
  const [sync] = useState<WorkspaceSync>({
    page: true,
    zoom: true,
    scroll: false,
    locked: true,
  });

  // Switch engine/version: replaces activeInstance with a new unique id so React unmounts
  // and destroys the previous InstanceCard/IframeBridge/iframe and mounts a fresh instance.
  const handleSwitchEngine = useCallback(
    (engineId: string, version: string, source: EngineSource) => {
      setCustomError(null);
      const nextSeq = ++seqRef.current;
      const fresh = createFreshInstance(
        engineId,
        version,
        source,
        globalScale,
        currentPage,
        totalPages,
        nextSeq
      );
      setActiveInstance(fresh);
    },
    [globalScale, currentPage, totalPages]
  );

  const handleCustomSwitch = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateCustomVersion('pdfjs', customVersionInput);
    if (!validation.valid || !validation.normalizedVersion) {
      setCustomError(validation.error || '请输入合法的 PDF.js 版本号');
      return;
    }
    setCustomError(null);
    handleSwitchEngine('pdfjs', validation.normalizedVersion, 'cdn');
  };

  const handleUpdateMetrics = useCallback(
    (id: string, metrics: RenderMetrics, imageDataUrl?: string) => {
      setActiveInstance((prev) => {
        if (prev.id !== id) return prev;
        return {
          ...prev,
          metrics,
          imageDataUrl: imageDataUrl || prev.imageDataUrl,
          lastRenderedTimestamp: Date.now(),
        };
      });
    },
    []
  );

  const handleUpdateStatus = useCallback(
    (id: string, status: RendererInstance['status'], error?: string) => {
      setActiveInstance((prev) => {
        if (prev.id !== id) return prev;
        return {
          ...prev,
          status,
          errorMessage: error,
        };
      });
    },
    []
  );

  const handleAddLog = useCallback((id: string, log: LogEntry) => {
    setActiveInstance((prev) => {
      if (prev.id !== id) return prev;
      return {
        ...prev,
        logs: [log, ...prev.logs].slice(0, 100),
      };
    });
  }, []);

  const handleReload = useCallback(() => {
    setIsReloading(true);
    setReloadToken((t) => t + 1);
    setTimeout(() => setIsReloading(false), 600);
  }, []);

  const statusTextMap: Record<RendererInstance['status'], string> = {
    initializing: '初始化中',
    ready: '就绪',
    loading: '解析文档中',
    rendering: '渲染中',
    rendered: '已渲染',
    error: '运行异常',
    destroyed: '已销毁',
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <DocumentBar
        currentPdf={currentPdf}
        onLoadFile={onLoadFile}
        onLoadSample={onLoadSample}
        onClearPdf={onClearPdf}
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={onPageChange}
        scale={globalScale}
        onScaleChange={onScaleChange}
        layout={layout}
        onLayoutChange={() => {}}
        sync={sync}
        onSyncToggle={() => {}}
        onReloadAll={handleReload}
        isReloading={isReloading}
        showWorkspaceControls={false}
      />

      <div className="flex flex-col lg:flex-row flex-1 min-h-0">
        {/* Left Sidebar: Engine & Version Switcher */}
        <aside className="w-full lg:w-[300px] shrink-0 bg-white dark:bg-neutral-900 border-b lg:border-b-0 lg:border-r border-neutral-200 dark:border-neutral-800 p-4 flex flex-col gap-5 overflow-y-auto">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-neutral-200 dark:border-neutral-800">
            <div>
              <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                渲染引擎切换
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 leading-relaxed">
                切换引擎或版本时将自动销毁当前沙箱实例，并创建全新实例。
              </p>
            </div>
          </div>

          {/* Custom PDF.js Version Switcher */}
          <form
            onSubmit={handleCustomSwitch}
            className="pb-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-col gap-2"
          >
            <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              切换指定 PDF.js 官方版本
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={customVersionInput}
                onChange={(e) => {
                  setCustomVersionInput(e.target.value);
                  setCustomError(null);
                }}
                placeholder="如 4.2.67"
                className="flex-1 min-w-0 px-2.5 py-2 text-xs font-mono bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-hidden focus:border-neutral-400 dark:focus:border-neutral-500"
              />
              <button
                type="submit"
                disabled={!customVersionInput.trim()}
                className="px-3 py-2 text-xs font-medium bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 rounded-lg hover:bg-neutral-800 dark:hover:bg-neutral-100 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 cursor-pointer"
              >
                切换
              </button>
            </div>
            {customError && (
              <div className="flex items-start gap-1.5 text-[11px] text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{customError}</span>
              </div>
            )}
          </form>

          {/* Engine Groups */}
          <div className="flex flex-col gap-5">
            {Object.values(SUPPORTED_ENGINES).map((engine) => (
              <div key={engine.id} className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400 px-1">
                  <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                    {engine.name}
                  </span>
                  <span>{engine.vendor}</span>
                </div>

                <div className="flex flex-col gap-1.5">
                  {engine.versions.map((ver) => {
                    const isActive =
                      activeInstance.engineId === engine.id &&
                      activeInstance.version === ver.version;

                    return (
                      <button
                        key={ver.id}
                        type="button"
                        onClick={() => handleSwitchEngine(engine.id, ver.version, ver.source)}
                        className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-white dark:text-neutral-900 dark:border-white'
                            : 'bg-neutral-50/70 dark:bg-neutral-800/50 text-neutral-800 dark:text-neutral-200 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-100/80 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold font-mono truncate">
                            v{ver.version}
                          </span>
                          <span
                            className={`text-[11px] shrink-0 whitespace-nowrap ${
                              isActive
                                ? 'text-neutral-300 dark:text-neutral-600'
                                : 'text-neutral-500 dark:text-neutral-400'
                            }`}
                          >
                            {ver.source === 'builtin' ? '内置' : '官方 CDN'}
                          </span>
                        </div>
                        {ver.notes && (
                          <div
                            className={`text-[11px] mt-1 line-clamp-1 ${
                              isActive
                                ? 'text-neutral-300 dark:text-neutral-600'
                                : 'text-neutral-500 dark:text-neutral-400'
                            }`}
                          >
                            {ver.notes}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Right Viewport: Active Instance Banner + Single Live Instance Display */}
        <main className="flex-1 p-6 bg-neutral-100/60 dark:bg-neutral-950 overflow-y-auto flex flex-col gap-4 min-w-0">
          {/* Active Instance Lifecycle Telemetry Module */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-4 py-3 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 min-w-0 text-xs">
              <span className="font-semibold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5 shrink-0">
                <Cpu className="w-3.5 h-3.5 text-neutral-500" />
                当前活动实例
              </span>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
                <div className="flex items-center gap-1.5">
                  <span>实例 ID</span>
                  <span
                    className="text-neutral-800 dark:text-neutral-200 truncate max-w-[220px]"
                    title={activeInstance.id}
                  >
                    {activeInstance.id}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span>状态</span>
                  <span className="text-neutral-800 dark:text-neutral-200">
                    {statusTextMap[activeInstance.status]}
                  </span>
                </div>
                {activeInstance.metrics && (
                  <>
                    <div className="flex items-center gap-1.5">
                      <span>初始化 / 加载</span>
                      <span className="text-neutral-800 dark:text-neutral-200">
                        {activeInstance.metrics.initDurationMs}ms / {activeInstance.metrics.loadDurationMs}ms
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span>渲染耗时</span>
                      <span className="text-neutral-800 dark:text-neutral-200">
                        {activeInstance.metrics.renderDurationMs}ms
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleSwitchEngine(
                  activeInstance.engineId,
                  activeInstance.version,
                  activeInstance.source
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-800 dark:bg-neutral-800 dark:hover:bg-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer"
              title="销毁当前实例并重建新实例"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>重建实例</span>
            </button>
          </div>

          <div className="flex-1 min-h-[620px] flex flex-col">
            <InstanceCard
              key={activeInstance.id}
              instance={activeInstance}
              pdfBuffer={currentPdf?.rawData || null}
              currentPage={currentPage}
              globalScale={globalScale}
              isSyncedZoom={true}
              reloadToken={reloadToken}
              onUpdateMetrics={handleUpdateMetrics}
              onUpdateStatus={handleUpdateStatus}
              onAddLog={handleAddLog}
              onDocumentLoaded={onDocumentLoaded}
              onRemoveInstance={() => {}}
              onOpenLogs={onOpenLogs}
              canRemove={false}
            />
          </div>
        </main>
      </div>
    </div>
  );
};
