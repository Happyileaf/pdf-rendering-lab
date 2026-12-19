/**
 * Storage Service: Manages test records in IndexedDB with zero external dependencies.
 * Stores SHA-256 hashes, engine versions, render metrics, and diff snapshots.
 */

import { TestRecord } from '../types/renderer';

const DB_NAME = 'PdfCompatibilityLabDB';
const DB_VERSION = 1;
const STORE_NAME = 'test_records';

class StorageService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDB(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
          const db = (event.target as IDBOpenDBRequest).result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('createdAt', 'createdAt', { unique: false });
            store.createIndex('fileName', 'fileName', { unique: false });
          }
        };

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }
    return this.dbPromise;
  }

  public async saveRecord(record: TestRecord): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.put(record);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public async getAllRecords(): Promise<TestRecord[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.getAll();

      req.onsuccess = () => {
        const list = (req.result as TestRecord[]) || [];
        // Sort descending by creation date
        list.sort((a, b) => b.createdAt - a.createdAt);
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  }

  public async deleteRecord(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.delete(id);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public async clearAllRecords(): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const req = store.clear();

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  public exportReportMarkdown(record: TestRecord): string {
    const dateStr = new Date(record.createdAt).toLocaleString();
    return `# PDF 渲染兼容性评测分析报告

- **测试时间**: ${dateStr}
- **文档名称**: ${record.fileName}
- **文件大小**: ${(record.fileSize / 1024).toFixed(1)} KB
- **SHA-256 指纹**: \`${record.fileSha256 || '未提供'}\`
- **评测页码**: 第 ${record.pageNumber} 页

## 比对渲染实例清单

${record.instances
  .map(
    (inst, idx) => `### 实例 ${String.fromCharCode(65 + idx)}: ${inst.engineId} v${inst.version}
- **来源**: ${inst.source === 'builtin' ? '项目内置' : '官方 CDN'}
- **渲染比例 / DPR**: ${(inst.config.scale * 100).toFixed(0)}% / ${inst.config.dpr}x
- **初始化耗时**: ${inst.metrics?.initDurationMs ?? 'N/A'} ms
- **文档加载耗时**: ${inst.metrics?.loadDurationMs ?? 'N/A'} ms
- **页面渲染耗时**: ${inst.metrics?.renderDurationMs ?? 'N/A'} ms
- **画布物理分辨率**: ${inst.metrics ? `${inst.metrics.canvasWidth}×${inst.metrics.canvasHeight} px` : 'N/A'}
`
  )
  .join('\n')}

${
  record.diffSummary
    ? `## 像素级差异统计分析
- **差异像素比率**: ${record.diffSummary.diffPercentage}%
- **不一致像素数**: ${record.diffSummary.diffPixels.toLocaleString()} px
- **渲染性能耗时差**: ${record.diffSummary.deltaRenderTimeMs > 0 ? `+${record.diffSummary.deltaRenderTimeMs}ms (B 较慢)` : `${record.diffSummary.deltaRenderTimeMs}ms (B 较快)`}
`
    : ''
}

${record.notes ? `## 复现观察与备注\n${record.notes}\n` : ''}

---
*由 PDF 渲染实验室 (PDF Rendering Lab) 自动生成*
`;
  }
}

export const storageService = new StorageService();

/**
 * Utility to calculate SHA-256 hash of an ArrayBuffer in the browser
 */
export async function computeSha256(buffer: ArrayBuffer): Promise<string> {
  try {
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch (err) {
    return 'unavailable';
  }
}
