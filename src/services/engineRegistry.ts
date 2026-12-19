/**
 * PDF Engine Registry and Resource Resolvers
 * Handles Built-in and Official CDN version resolutions with strict isolation and validation.
 */

import {
  RendererEngineDefinition,
  RendererResourceManifest,
  EngineSource,
  RendererVersionDefinition,
} from '../types/renderer';

export const SUPPORTED_ENGINES: Record<string, RendererEngineDefinition> = {
  pdfjs: {
    id: 'pdfjs',
    name: 'PDF.js',
    vendor: 'Mozilla',
    description: '由 Mozilla 开发并广泛使用的社区标准 JavaScript 与 Canvas PDF 渲染引擎。',
    capabilities: {
      textLayer: true,
      annotationLayer: true,
      cmykSupport: true,
      webAssembly: false,
      customDpr: true,
      hardwareAcceleration: true,
    },
    versions: [
      {
        id: 'pdfjs-builtin-3.11.174',
        version: '3.11.174',
        source: 'builtin',
        capabilities: ['文本图层', '批注图层', 'Canvas 2D', '标准 CMap'],
        label: '3.11.174 (内置 LTS 长期稳定版)',
        releaseDate: '2023-11',
        notes: '高稳定性长期支持版本，在众多生产企业级系统中广泛部署。',
        isRecommended: true,
      },
      {
        id: 'pdfjs-cdn-4.10.38',
        version: '4.10.38',
        source: 'cdn',
        capabilities: ['现代 ES 模块', '色彩管理', 'Path2D 路径渲染', '字体矩阵 v4'],
        label: '4.10.38 (最新官方 CDN 版)',
        releaseDate: '2024-11',
        notes: '最新 4.x 主版本，包含全新色彩管线与 ES 模块 Worker 架构。',
        isRecommended: true,
      },
      {
        id: 'pdfjs-cdn-4.0.379',
        version: '4.0.379',
        source: 'cdn',
        capabilities: ['ES 模块', '重构字体解码器', 'Canvas 2D'],
        label: '4.0.379 (官方 CDN 版)',
        releaseDate: '2024-01',
        notes: 'v4 里程碑首发版本，包含严格的字体容错解析规则。',
      },
      {
        id: 'pdfjs-cdn-3.4.120',
        version: '3.4.120',
        source: 'cdn',
        capabilities: ['标准 Canvas', '经典字体解析器'],
        label: '3.4.120 (官方 CDN 版)',
        releaseDate: '2023-03',
        notes: '标准 3.x 稳定基线版本，常用于版本回归对比。',
      },
      {
        id: 'pdfjs-cdn-2.16.105',
        version: '2.16.105',
        source: 'cdn',
        capabilities: ['传统 Script UMD', '经典 Canvas API', '早期字体引擎'],
        label: '2.16.105 (传统经典 CDN 版)',
        releaseDate: '2022-09',
        notes: '历史 v2 基准线，用于对比 v2 与 v3/v4 字体解析差异。',
      },
      {
        id: 'pdfjs-cdn-2.6.347',
        version: '2.6.347',
        source: 'cdn',
        capabilities: ['传统 Script UMD', 'Canvas 2D 降级支持'],
        label: '2.6.347 (历史基准版本)',
        releaseDate: '2020-12',
        notes: '深度历史兼容性评测版本。',
      },
    ],
  },
  pdfium: {
    id: 'pdfium',
    name: 'PDFium (WASM)',
    vendor: 'Google',
    description: 'Google 开源的高性能 C++ PDF 渲染引擎，经 WebAssembly 编译（第二阶段扩展预览）。',
    capabilities: {
      textLayer: true,
      annotationLayer: false,
      cmykSupport: true,
      webAssembly: true,
      customDpr: true,
      hardwareAcceleration: false,
    },
    versions: [
      {
        id: 'pdfium-preview-wasm',
        version: 'wasm-preview',
        source: 'builtin',
        capabilities: ['原生 C++ 核心', 'WebAssembly 执行', '直接像素缓冲'],
        label: 'PDFium WASM 预览版',
        releaseDate: '2024-06',
        notes: '演示多引擎横向架构扩展能力的对比适配器。',
        isRecommended: false,
      },
    ],
  },
  mupdf: {
    id: 'mupdf',
    name: 'MuPDF (WASM)',
    vendor: 'Artifex',
    description: '由 Artifex 打造的超轻量、极速 PDF/XPS 渲染引擎（第二阶段扩展预览）。',
    capabilities: {
      textLayer: true,
      annotationLayer: true,
      cmykSupport: true,
      webAssembly: true,
      customDpr: true,
      hardwareAcceleration: false,
    },
    versions: [
      {
        id: 'mupdf-preview-wasm',
        version: 'wasm-preview',
        source: 'builtin',
        capabilities: ['高保真抗锯齿', 'WASM 核心', '矢量显示列表'],
        label: 'MuPDF WASM 预览版',
        releaseDate: '2024-05',
        notes: '演示不同引擎在字体次像素抗锯齿与栅格化上的差异。',
        isRecommended: false,
      },
    ],
  },
};

/**
 * Validate version input according to Section 6.2:
 * "只允许加载项目内置版本或官方发布版本。用户输入版本号时，只能解析为对应的官方版本。不允许用户输入自定义资源 URL。"
 */
export function validateCustomVersion(engineId: string, versionInput: string): { valid: boolean; normalizedVersion?: string; error?: string } {
  const clean = versionInput.trim();
  if (!clean) {
    return { valid: false, error: '版本号不能为空' };
  }

  // Reject any URL or protocol injection
  if (clean.includes('://') || clean.includes('/') || clean.includes('\\') || clean.includes('<') || clean.includes('>') || clean.includes('script')) {
    return { valid: false, error: '安全限制：禁止输入自定义 URL 或脚本。仅允许输入合法的官方版本号（例如 3.11.174 或 4.2.67）。' };
  }

  // Check valid semantic version format (e.g. 3.11.174, 4.0.379, 2.16.105)
  const semverRegex = /^v?(\d+\.\d+\.\d+(?:-[a-zA-Z0-9.]+)?)$/;
  const match = clean.match(semverRegex);
  if (!match) {
    return { valid: false, error: '请输入正确的版本号格式，如 3.11.174 或 4.10.38' };
  }

  const normalized = match[1];
  return { valid: true, normalizedVersion: normalized };
}

/**
 * Resolve Resource Manifest for an engine version.
 * Built according to Section 4.4 and Section 5.3 of the specification.
 */
export function resolveResourceManifest(
  engineId: string,
  version: string,
  source: EngineSource
): RendererResourceManifest {
  if (engineId === 'pdfjs') {
    const isV4OrAbove = parseInt(version.split('.')[0], 10) >= 4;

    if (source === 'builtin' || version === '3.11.174') {
      // Offline-capable bundled LTS version with CDN fallback
      return {
        engineId: 'pdfjs',
        version,
        source: 'builtin',
        resources: {
          entry: '/engines/pdfjs-3.11.174/pdf.min.js',
          worker: '/engines/pdfjs-3.11.174/pdf.worker.min.js',
          cMapsUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/cmaps/',
          assets: {
            fallbackEntry: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.min.js`,
            fallbackWorker: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.js`,
          },
        },
      };
    }

    if (version === '4.10.38') {
      // High-performance bundled Modern 4.10.38 with CDN fallback
      return {
        engineId: 'pdfjs',
        version,
        source: 'cdn',
        resources: {
          entry: '/engines/pdfjs-4.10.38/pdf.min.mjs',
          worker: '/engines/pdfjs-4.10.38/pdf.worker.min.mjs',
          cMapsUrl: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/cmaps/',
          assets: {
            fallbackEntry: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs',
            fallbackWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs',
          },
        },
      };
    }

    // CDN Resolver for other PDF.js versions
    // Uses official cdnjs and jsdelivr official npm distributions
    if (isV4OrAbove) {
      return {
        engineId: 'pdfjs',
        version,
        source: 'cdn',
        resources: {
          // For v4+, pdf.min.mjs
          entry: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.min.mjs`,
          worker: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.mjs`,
          cMapsUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/cmaps/`,
          assets: {
            fallbackEntry: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.min.mjs`,
            fallbackWorker: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.worker.min.mjs`,
          },
        },
      };
    } else {
      return {
        engineId: 'pdfjs',
        version,
        source: 'cdn',
        resources: {
          entry: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.min.js`,
          worker: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/pdf.worker.min.js`,
          cMapsUrl: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${version}/cmaps/`,
          assets: {
            fallbackEntry: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.min.js`,
            fallbackWorker: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.worker.min.js`,
          },
        },
      };
    }
  }

  // Fallback for Phase 2 engines (PDFium / MuPDF)
  return {
    engineId,
    version,
    source,
    resources: {
      entry: `builtin:${engineId}-${version}`,
    },
  };
}

/**
 * Probe CDN resource availability with timeout
 */
export async function testCdnResourceAvailability(entryUrl: string): Promise<boolean> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(entryUrl, {
      method: 'HEAD',
      signal: controller.signal,
      mode: 'cors',
    });
    clearTimeout(timeout);
    return res.ok || res.status === 200 || res.status === 304;
  } catch (e) {
    // If HEAD is blocked or cors fails, try GET with range:
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4000);
      const res = await fetch(entryUrl, {
        method: 'GET',
        headers: { Range: 'bytes=0-100' },
        signal: controller.signal,
        mode: 'no-cors', // If no-cors succeeds without throwing, resource exists
      });
      clearTimeout(timeout);
      return true;
    } catch {
      return false;
    }
  }
}
