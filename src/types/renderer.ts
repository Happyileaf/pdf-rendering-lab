/**
 * PDF Rendering Compatibility Lab
 * Core Data Models and Type Definitions
 */

export type EngineSource = 'builtin' | 'cdn';

export interface RendererVersionDefinition {
  id: string;
  version: string;
  source: EngineSource;
  capabilities: string[];
  label?: string;
  releaseDate?: string;
  notes?: string;
  isRecommended?: boolean;
}

export interface RendererEngineDefinition {
  id: string;
  name: string;
  vendor: string;
  description: string;
  versions: RendererVersionDefinition[];
  capabilities: {
    textLayer: boolean;
    annotationLayer: boolean;
    cmykSupport: boolean;
    webAssembly: boolean;
    customDpr: boolean;
    hardwareAcceleration: boolean;
  };
}

export interface RendererResourceManifest {
  engineId: string;
  version: string;
  source: EngineSource;
  resources: {
    entry: string;
    worker?: string;
    wasm?: string[];
    assets?: Record<string, string>;
    cMapsUrl?: string;
  };
}

export interface RenderConfig {
  dpr: number;
  scale: number;
  renderTextLayer: boolean;
  renderAnnotationLayer: boolean;
  enhanceContrast?: boolean;
  colorSpace?: 'sRGB' | 'display-p3';
  antialiasing?: boolean;
  rotation?: number; // 0, 90, 180, 270
}

export interface RenderMetrics {
  initDurationMs: number;
  loadDurationMs: number;
  renderDurationMs: number;
  totalDurationMs: number;
  canvasWidth: number;
  canvasHeight: number;
  dpr: number;
  memoryFootprintEstimateKb?: number;
}

export interface LogEntry {
  id: string;
  timestamp: number;
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  details?: string;
}

export type RendererInstanceStatus =
  | 'initializing'
  | 'ready'
  | 'loading'
  | 'rendering'
  | 'rendered'
  | 'error'
  | 'destroyed';

export interface RendererInstance {
  id: string;
  name: string;
  engineId: string;
  version: string;
  source: EngineSource;
  resourceManifest: RendererResourceManifest;
  config: RenderConfig;
  status: RendererInstanceStatus;
  errorMessage?: string;
  errorDetails?: string;
  currentPage: number;
  totalPages: number;
  metrics?: RenderMetrics;
  logs: LogEntry[];
  lastRenderedTimestamp?: number;
  imageDataUrl?: string;
}

export type WorkspaceLayout = 'single' | 'split' | 'grid';

export interface WorkspaceSync {
  page: boolean;
  zoom: boolean;
  scroll: boolean;
  locked: boolean;
}

export interface RendererWorkspace {
  id: string;
  instances: RendererInstance[];
  activeInstanceId?: string;
  layout: WorkspaceLayout;
  sync: WorkspaceSync;
}

export type ComparisonMode = 'side-by-side' | 'overlay' | 'swipe' | 'diff';

export interface DiffOptions {
  tolerance: number; // 0 - 100
  highlightColor: string; // '#ff007f' | '#ef4444' | '#3b82f6'
  diffMaskOnly: boolean;
  ignoreAntialiasing: boolean;
}

export interface DiffBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DiffResult {
  instanceAId: string;
  instanceBId: string;
  engineA: string;
  engineB: string;
  versionA: string;
  versionB: string;
  totalPixels: number;
  diffPixels: number;
  diffPercentage: number;
  maxDelta: number;
  diffImageDataUrl: string;
  boundingBoxes: DiffBoundingBox[];
  performanceComparison: {
    engineA: string;
    engineB: string;
    renderTimeA: number;
    renderTimeB: number;
    deltaRenderTimeMs: number;
    ratio: number;
  };
}

export interface PdfFileMetadata {
  name: string;
  size: number;
  pageCount: number;
  sha256?: string;
  fileType: string;
  rawData: ArrayBuffer | null;
  uploadedAt: number;
}

export interface TestRecord {
  id: string;
  createdAt: number;
  fileName: string;
  fileSha256?: string;
  fileSize: number;
  pageNumber: number;
  instances: Array<{
    engineId: string;
    version: string;
    source: EngineSource;
    config: RenderConfig;
    metrics?: RenderMetrics;
    status: string;
  }>;
  diffSummary?: {
    instanceA: string;
    instanceB: string;
    diffPercentage: number;
    diffPixels: number;
    deltaRenderTimeMs: number;
  };
  notes?: string;
}

// Runtime protocol types for iframe postMessage & MessageChannel
export type IframeAction =
  | 'INIT_ENGINE'
  | 'LOAD_DOCUMENT'
  | 'RENDER_PAGE'
  | 'SCROLL_TO'
  | 'CANCEL_RENDER'
  | 'DESTROY';

export interface IframeMessageRequest {
  instanceId: string;
  requestId: string;
  action: IframeAction;
  payload: any;
}

export interface IframeMessageResponse {
  instanceId: string;
  requestId: string;
  action: IframeAction;
  success: boolean;
  payload?: any;
  error?: {
    message: string;
    stack?: string;
  };
  metrics?: Partial<RenderMetrics>;
}
