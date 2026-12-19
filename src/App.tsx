/**
 * PDF Rendering Compatibility Lab
 * Main Application Shell & Coordinator
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { TopBar, ActiveTab } from './components/TopBar';
import { DocumentBar } from './components/DocumentBar';
import { InstanceCard } from './components/InstanceCard';
import { ComparisonView } from './components/ComparisonView';
import { AddInstanceModal } from './components/AddInstanceModal';
import { LogsModal } from './components/LogsModal';
import { TestVaultView } from './components/TestVaultView';
import { PdfKnowledgeView } from './components/PdfKnowledgeView';
import { SingleEngineView } from './components/SingleEngineView';
import {
  PdfFileMetadata,
  RendererInstance,
  WorkspaceLayout,
  WorkspaceSync,
  RenderMetrics,
  LogEntry,
  TestRecord,
  EngineSource,
} from './types/renderer';
import { resolveResourceManifest, SUPPORTED_ENGINES } from './services/engineRegistry';
import { SAMPLE_PDFS, SamplePdfDefinition } from './services/samplePdfs';
import { storageService, computeSha256 } from './services/storageService';
import { Upload, Plus, Layers, ArrowRight } from 'lucide-react';

const TAB_PATHS: Record<ActiveTab, string> = {
  workspace: '/workspace',
  single: '/single',
  comparison: '/comparison',
  history: '/history',
  knowledge: '/knowledge',
};

const TAB_TITLES: Record<ActiveTab, string> = {
  workspace: '多实例工作台 - PDF 渲染实验室',
  single: '单引擎切换 - PDF 渲染实验室',
  comparison: '视觉比对与差异分析 - PDF 渲染实验室',
  history: '测试档案库 - PDF 渲染实验室',
  knowledge: 'PDF 技术百科 - PDF 渲染实验室',
};

function getTabFromPath(pathname: string): ActiveTab {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/workspace') return 'workspace';
  if (clean === '/comparison') return 'comparison';
  if (clean === '/history') return 'history';
  if (clean === '/matrix' || clean === '/knowledge' || clean.startsWith('/knowledge/')) {
    return 'knowledge';
  }
  return 'single';
}

export default function App() {
  // Theme state (Dark mode by default for technical instruments)
  const [darkMode, setDarkMode] = useState<boolean>(true);

  const [initialKnowledgeDocId] = useState<string>(() => {
    if (typeof window === 'undefined') return 'overview';
    const clean = window.location.pathname.replace(/\/+$/, '') || '/';
    return clean === '/matrix' ? 'engine-matrix' : 'overview';
  });

  // Active page route
  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    typeof window !== 'undefined' ? getTabFromPath(window.location.pathname) : 'single'
  );

  const navigateToTab = useCallback((tab: ActiveTab) => {
    setActiveTab(tab);
    const targetPath = TAB_PATHS[tab];
    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({ tab }, '', targetPath);
    }
  }, []);

  useEffect(() => {
    document.title = TAB_TITLES[activeTab];
  }, [activeTab]);

  useEffect(() => {
    const handlePopState = () => {
      setActiveTab(getTabFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // PDF File state (synchronously initialize default baseline sample on startup)
  const initialSampleRef = useRef<{ sample: SamplePdfDefinition; buffer: ArrayBuffer } | null>(null);
  if (!initialSampleRef.current) {
    const defaultSample = SAMPLE_PDFS[0];
    initialSampleRef.current = {
      sample: defaultSample,
      buffer: defaultSample.generate(),
    };
  }

  const [currentPdf, setCurrentPdf] = useState<PdfFileMetadata | null>(() => {
    const init = initialSampleRef.current!;
    return {
      name: `${init.sample.name}.pdf`,
      size: init.buffer.byteLength,
      pageCount: init.sample.pageCount,
      fileType: 'application/pdf',
      rawData: init.buffer,
      uploadedAt: Date.now(),
    };
  });
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(initialSampleRef.current.sample.pageCount);
  const [reloadToken, setReloadToken] = useState<number>(0);

  // Workspace configuration
  const [globalScale, setGlobalScale] = useState<number>(1.0);
  const [layout, setLayout] = useState<WorkspaceLayout>('split');
  const [sync, setSync] = useState<WorkspaceSync>({
    page: true,
    zoom: true,
    scroll: true,
    locked: true,
  });

  // Instances State (Default to 2 comparing versions: 3.11.174 LTS vs 4.10.38 Modern)
  const [instances, setInstances] = useState<RendererInstance[]>([
    {
      id: 'inst_pdfjs_3_11_174',
      name: 'PDF.js LTS 3.11.174',
      engineId: 'pdfjs',
      version: '3.11.174',
      source: 'builtin',
      resourceManifest: resolveResourceManifest('pdfjs', '3.11.174', 'builtin'),
      config: {
        dpr: 1.5,
        scale: 1.0,
        renderTextLayer: true,
        renderAnnotationLayer: true,
      },
      status: 'initializing',
      currentPage: 1,
      totalPages: 1,
      logs: [],
    },
    {
      id: 'inst_pdfjs_4_10_38',
      name: 'PDF.js Modern 4.10.38',
      engineId: 'pdfjs',
      version: '4.10.38',
      source: 'cdn',
      resourceManifest: resolveResourceManifest('pdfjs', '4.10.38', 'cdn'),
      config: {
        dpr: 1.5,
        scale: 1.0,
        renderTextLayer: true,
        renderAnnotationLayer: true,
      },
      status: 'initializing',
      currentPage: 1,
      totalPages: 1,
      logs: [],
    },
  ]);

  // Synchronized scroll bridge
  const [syncScrollData, setSyncScrollData] = useState<{ scrollX: number; scrollY: number } | null>(null);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [inspectingLogsInstance, setInspectingLogsInstance] = useState<RendererInstance | null>(null);
  const [testRecords, setTestRecords] = useState<TestRecord[]>([]);
  const [isReloading, setIsReloading] = useState<boolean>(false);

  // Drag and drop state
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  // Sync dark class on documentElement
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Load persistent test records on mount
  useEffect(() => {
    storageService
      .getAllRecords()
      .then((records) => setTestRecords(records))
      .catch((err) => console.error('Failed to load test records:', err));
  }, []);

  // Enrich initial sample PDF SHA-256 fingerprint asynchronously without replacing rawData
  useEffect(() => {
    const initBuffer = initialSampleRef.current?.buffer;
    if (!initBuffer) return;
    computeSha256(initBuffer).then((sha) => {
      setCurrentPdf((prev) =>
        prev && prev.rawData === initBuffer ? { ...prev, sha256: sha } : prev
      );
    });
  }, []);

  // Handle local PDF upload
  const handleLoadFile = useCallback(async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const sha = await computeSha256(buffer);

      setCurrentPdf({
        name: file.name,
        size: file.size,
        pageCount: 1,
        sha256: sha,
        fileType: file.type || 'application/pdf',
        rawData: buffer,
        uploadedAt: Date.now(),
      });
      setCurrentPage(1);
      setTotalPages(1);
    } catch (err) {
      console.error('读取 PDF 文件失败:', err);
      alert('无法打开选定的 PDF 文件，请确保该文件为格式有效的标准 PDF 文档。');
    }
  }, []);

  // Handle sample selection
  const handleLoadSample = useCallback(async (sample: SamplePdfDefinition) => {
    const buffer = sample.generate();
    const sha = await computeSha256(buffer);

    setCurrentPdf({
      name: `${sample.name}.pdf`,
      size: buffer.byteLength,
      pageCount: sample.pageCount,
      sha256: sha,
      fileType: 'application/pdf',
      rawData: buffer,
      uploadedAt: Date.now(),
    });
    setTotalPages(sample.pageCount);
    setCurrentPage(1);
  }, []);

  const handleClearPdf = useCallback(() => {
    setCurrentPdf(null);
    setCurrentPage(1);
    setTotalPages(1);
  }, []);

  // Add a new instance
  const handleAddInstance = useCallback(
    (engineId: string, version: string, source: EngineSource) => {
      const newId = `inst_${engineId}_${version.replace(/\./g, '_')}_${Date.now().toString(36)}`;
      const manifest = resolveResourceManifest(engineId, version, source);
      const engineDef = SUPPORTED_ENGINES[engineId];

      const newInstance: RendererInstance = {
        id: newId,
        name: `${engineDef?.name || engineId} v${version}`,
        engineId,
        version,
        source,
        resourceManifest: manifest,
        config: {
          dpr: 1.5,
          scale: globalScale,
          renderTextLayer: true,
          renderAnnotationLayer: true,
        },
        status: 'initializing',
        currentPage: currentPage,
        totalPages: totalPages,
        logs: [],
      };

      setInstances((prev) => [...prev, newInstance]);
      // If layout was single and we now have 2+, expand layout
      if (layout === 'single') {
        setLayout('split');
      }
      navigateToTab('workspace');
    },
    [globalScale, currentPage, totalPages, layout, navigateToTab]
  );

  // Remove instance
  const handleRemoveInstance = useCallback((id: string) => {
    setInstances((prev) => prev.filter((i) => i.id !== id));
  }, []);

  // Update instance metrics and image snapshot
  const handleUpdateMetrics = useCallback(
    (id: string, metrics: RenderMetrics, imageDataUrl?: string) => {
      setInstances((prev) =>
        prev.map((inst) => {
          if (inst.id === id) {
            return {
              ...inst,
              metrics,
              imageDataUrl: imageDataUrl || inst.imageDataUrl,
              lastRenderedTimestamp: Date.now(),
            };
          }
          return inst;
        })
      );
    },
    []
  );

  // Update instance status
  const handleUpdateStatus = useCallback(
    (id: string, status: RendererInstance['status'], error?: string) => {
      setInstances((prev) =>
        prev.map((inst) => {
          if (inst.id === id) {
            return {
              ...inst,
              status,
              errorMessage: error,
            };
          }
          return inst;
        })
      );
    },
    []
  );

  // Append runtime log
  const handleAddLog = useCallback((id: string, log: LogEntry) => {
    setInstances((prev) =>
      prev.map((inst) => {
        if (inst.id === id) {
          return {
            ...inst,
            logs: [log, ...inst.logs].slice(0, 100), // Keep last 100 events
          };
        }
        return inst;
      })
    );
  }, []);

  // Page navigation
  const handlePageChange = useCallback(
    (page: number) => {
      setCurrentPage(page);
    },
    []
  );

  // Scale adjustment
  const handleScaleChange = useCallback(
    (newScale: number) => {
      setGlobalScale(newScale);
    },
    []
  );

  // Scroll sync broadcast
  const handleScrollBroadcast = useCallback(
    (scrollData: { scrollX: number; scrollY: number }) => {
      if (sync.scroll) {
        setSyncScrollData(scrollData);
      }
    },
    [sync.scroll]
  );

  // Reload all instances
  const handleReloadAll = useCallback(() => {
    setIsReloading(true);
    setReloadToken((t) => t + 1);
    setTimeout(() => setIsReloading(false), 800);
  }, []);

  const handleDocumentLoaded = useCallback((pages: number) => {
    if (pages > 0) {
      setTotalPages(pages);
      setCurrentPdf((prev) => (prev ? { ...prev, pageCount: pages } : prev));
    }
  }, []);

  // Save record to IndexedDB
  const handleSaveRecord = async (record: TestRecord) => {
    await storageService.saveRecord(record);
    const updated = await storageService.getAllRecords();
    setTestRecords(updated);
  };

  const handleDeleteRecord = async (id: string) => {
    await storageService.deleteRecord(id);
    const updated = await storageService.getAllRecords();
    setTestRecords(updated);
  };

  const handleClearAllRecords = async () => {
    await storageService.clearAllRecords();
    setTestRecords([]);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = () => {
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
        handleLoadFile(file);
      } else {
        alert('请拖入标准的 .pdf 文件。');
      }
    }
  };

  // Layout grid calculation
  const getLayoutGridClass = () => {
    if (layout === 'single') return 'grid-cols-1 max-w-4xl mx-auto';
    if (layout === 'split') return 'grid-cols-1 md:grid-cols-2';
    // Grid mode
    if (instances.length <= 2) return 'grid-cols-1 md:grid-cols-2';
    if (instances.length === 3) return 'grid-cols-1 md:grid-cols-3';
    return 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4';
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-neutral-100/60 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors"
    >
      {/* Drag & Drop Visual Scrim */}
      {isDraggingFile && (
        <div className="fixed inset-0 z-50 bg-blue-600/20 backdrop-blur-xs border-4 border-dashed border-blue-500 flex items-center justify-center pointer-events-none">
          <div className="bg-white dark:bg-neutral-900 px-8 py-6 rounded-2xl shadow-2xl flex flex-col items-center gap-2">
            <Upload className="w-8 h-8 text-blue-600 animate-bounce" />
            <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
              释放鼠标将 PDF 载入实验室
            </h3>
            <p className="text-xs text-neutral-500">
              文件将在本地浏览器内存中直接解析，不会上传至任何云端服务器
            </p>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <TopBar
        activeTab={activeTab}
        onTabChange={navigateToTab}
        testRecordCount={testRecords.length}
        onAddInstance={() => setIsAddModalOpen(true)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode(!darkMode)}
      />

      {/* Page: Workspace (kept mounted to preserve live sandboxed iframe runtimes) */}
      <div className={activeTab === 'workspace' ? 'flex flex-col flex-1 min-h-0' : 'hidden'}>
          {/* Document and Sync Control Bar */}
          <DocumentBar
            currentPdf={currentPdf}
            onLoadFile={handleLoadFile}
            onLoadSample={handleLoadSample}
            onClearPdf={handleClearPdf}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            scale={globalScale}
            onScaleChange={handleScaleChange}
            layout={layout}
            onLayoutChange={setLayout}
            sync={sync}
            onSyncToggle={(key) => setSync({ ...sync, [key]: !sync[key] })}
            onReloadAll={handleReloadAll}
            isReloading={isReloading}
          />

          {/* Instances Canvas Grid */}
          <main className="flex-1 p-6 overflow-y-auto">
            {instances.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-16 text-center max-w-md mx-auto">
                <div className="w-12 h-12 rounded-xl bg-neutral-200 dark:bg-neutral-800 text-neutral-500 flex items-center justify-center mb-3">
                  <Layers className="w-6 h-6" />
                </div>
                <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 mb-1">
                  当前工作台无活动渲染实例
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
                  请从官方发布版或预设中新增引擎版本开始评测比对。
                </p>
                <button
                  onClick={() => setIsAddModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-neutral-900 dark:bg-white dark:text-neutral-900 rounded-lg"
                >
                  新增渲染实例
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-neutral-700 dark:text-neutral-300">
                      工作台活动实例
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      共 {instances.length} 个实例
                    </span>
                  </div>
                </div>
                <div className={`grid gap-6 ${getLayoutGridClass()}`}>
                {instances.map((instance) => (
                  <InstanceCard
                    key={instance.id}
                    instance={instance}
                    pdfBuffer={currentPdf?.rawData || null}
                    currentPage={currentPage}
                    globalScale={globalScale}
                    isSyncedZoom={sync.zoom}
                    reloadToken={reloadToken}
                    onUpdateMetrics={handleUpdateMetrics}
                    onUpdateStatus={handleUpdateStatus}
                    onAddLog={handleAddLog}
                    onDocumentLoaded={handleDocumentLoaded}
                    onRemoveInstance={handleRemoveInstance}
                    onOpenLogs={(inst) => setInspectingLogsInstance(inst)}
                    canRemove={instances.length > 1}
                    onScrollBroadcast={handleScrollBroadcast}
                    syncScrollData={sync.scroll ? syncScrollData : null}
                  />
                ))}
                </div>
              </div>
            )}
          </main>
      </div>

      {/* Page: Single Engine Switcher */}
      {activeTab === 'single' && (
        <SingleEngineView
          currentPdf={currentPdf}
          onLoadFile={handleLoadFile}
          onLoadSample={handleLoadSample}
          onClearPdf={handleClearPdf}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
          globalScale={globalScale}
          onScaleChange={handleScaleChange}
          onDocumentLoaded={handleDocumentLoaded}
          onOpenLogs={(inst) => setInspectingLogsInstance(inst)}
        />
      )}

      {/* Page: Visual Diff & Comparison */}
      {activeTab === 'comparison' && (
        <div className="flex-1 min-h-0 overflow-y-auto">
          <DocumentBar
            currentPdf={currentPdf}
            onLoadFile={handleLoadFile}
            onLoadSample={handleLoadSample}
            onClearPdf={handleClearPdf}
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={handlePageChange}
            scale={globalScale}
            onScaleChange={handleScaleChange}
            layout={layout}
            onLayoutChange={setLayout}
            sync={sync}
            onSyncToggle={(key) => setSync({ ...sync, [key]: !sync[key] })}
            onReloadAll={handleReloadAll}
            isReloading={isReloading}
          />
          <ComparisonView
            instances={instances}
            currentFileName={currentPdf?.name || '未命名文档'}
            fileSha256={currentPdf?.sha256}
            fileSize={currentPdf?.size || 0}
            currentPage={currentPage}
            onSaveRecord={handleSaveRecord}
          />
        </div>
      )}

      {/* Page: Test Vault & History */}
      {activeTab === 'history' && (
        <div className="flex-1 min-h-0 overflow-y-auto">
          <TestVaultView
            records={testRecords}
            onDeleteRecord={handleDeleteRecord}
            onClearAll={handleClearAllRecords}
            onNavigateToComparison={() => navigateToTab('comparison')}
          />
        </div>
      )}

      {/* Page: Unified PDF Technical Documentation & Engine Matrix */}
      {activeTab === 'knowledge' && (
        <PdfKnowledgeView
          initialDocId={initialKnowledgeDocId}
          onTestSampleInWorkspace={(sample) => {
            handleLoadSample(sample);
            navigateToTab('workspace');
          }}
        />
      )}

      {/* Modals & Dialogs */}
      <AddInstanceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddInstance}
      />

      <LogsModal
        isOpen={!!inspectingLogsInstance}
        onClose={() => setInspectingLogsInstance(null)}
        instance={inspectingLogsInstance}
      />
    </div>
  );
}
