/**
 * DocumentBar: PDF Document selector, presets, page navigation, and workspace sync controls.
 */

import React, { useRef, useState } from 'react';
import {
  Upload,
  FileCheck,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Columns,
  Grid,
  Square,
  Lock,
  Unlock,
  Sparkles,
  Copy,
  Check,
  Trash2,
  RefreshCw,
  Download,
} from 'lucide-react';
import { PdfFileMetadata, WorkspaceLayout, WorkspaceSync } from '../types/renderer';
import { SAMPLE_PDFS, SamplePdfDefinition } from '../services/samplePdfs';

interface DocumentBarProps {
  currentPdf: PdfFileMetadata | null;
  onLoadFile: (file: File) => void;
  onLoadSample: (sample: SamplePdfDefinition) => void;
  onClearPdf: () => void;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  scale: number;
  onScaleChange: (scale: number) => void;
  layout: WorkspaceLayout;
  onLayoutChange: (layout: WorkspaceLayout) => void;
  sync: WorkspaceSync;
  onSyncToggle: (key: keyof WorkspaceSync) => void;
  onReloadAll: () => void;
  isReloading: boolean;
  showWorkspaceControls?: boolean;
}

export const DocumentBar: React.FC<DocumentBarProps> = ({
  currentPdf,
  onLoadFile,
  onLoadSample,
  onClearPdf,
  currentPage,
  totalPages,
  onPageChange,
  scale,
  onScaleChange,
  layout,
  onLayoutChange,
  sync,
  onSyncToggle,
  onReloadAll,
  isReloading,
  showWorkspaceControls = true,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copiedSha, setCopiedSha] = useState(false);
  const [showSampleDropdown, setShowSampleDropdown] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onLoadFile(e.target.files[0]);
    }
  };

  const handleCopySha = () => {
    if (currentPdf?.sha256) {
      navigator.clipboard.writeText(currentPdf.sha256);
      setCopiedSha(true);
      setTimeout(() => setCopiedSha(false), 2000);
    }
  };

  const handleDownloadPdf = () => {
    if (!currentPdf?.rawData) return;
    const blob = new Blob([currentPdf.rawData], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = currentPdf.name.endsWith('.pdf') ? currentPdf.name : `${currentPdf.name}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const scaleOptions = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0];

  const renderSampleDropdown = () => (
    <div className="relative">
      <button
        onClick={() => setShowSampleDropdown(!showSampleDropdown)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded-md transition-colors cursor-pointer"
        title="选择并切换官方标准基准评测用例"
      >
        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
        <span>基准用例</span>
      </button>

      {showSampleDropdown && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowSampleDropdown(false)}
          />
          <div className="absolute left-0 top-full mt-1.5 w-76 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xl z-50 p-1.5">
            <div className="px-2.5 py-1 text-[11px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
              标准渲染基准评测集
            </div>
            {SAMPLE_PDFS.map((sample) => {
              const isSelected = currentPdf?.name === `${sample.name}.pdf` || currentPdf?.name === sample.name;
              return (
                <button
                  key={sample.id}
                  onClick={() => {
                    onLoadSample(sample);
                    setShowSampleDropdown(false);
                  }}
                  className={`w-full text-left px-2.5 py-2 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors group cursor-pointer ${
                    isSelected ? 'bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/60 dark:border-blue-900/40' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100 group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {sample.name}
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                        当前
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 line-clamp-1">
                    {sample.description}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="bg-neutral-50 dark:bg-neutral-900/60 border-b border-neutral-200 dark:border-neutral-800 px-6 py-2.5 transition-colors">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left Section: Document Info or Uploader */}
        <div className="flex items-center gap-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".pdf,application/pdf"
            className="hidden"
          />

          {currentPdf ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-2.5 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg text-xs shadow-2xs">
                <FileCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="flex flex-col">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-neutral-900 dark:text-neutral-100 max-w-[200px] truncate" title={currentPdf.name}>
                      {currentPdf.name}
                    </span>
                    <span className="text-neutral-400">·</span>
                    <span className="font-mono text-neutral-500 dark:text-neutral-400">
                      {(currentPdf.size / 1024).toFixed(1)} KB
                    </span>
                    <span className="text-neutral-400">·</span>
                    <span className="font-mono text-neutral-500 dark:text-neutral-400">
                      {totalPages > 0 ? `共 ${totalPages} 页` : '共 1 页'}
                    </span>
                  </div>

                  {currentPdf.sha256 && (
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] text-neutral-400 dark:text-neutral-500">SHA-256 指纹:</span>
                      <code className="text-[10px] font-mono text-neutral-600 dark:text-neutral-300">
                        {currentPdf.sha256.substring(0, 12)}...
                      </code>
                      <button
                        onClick={handleCopySha}
                        title="复制完整 SHA-256 哈希值"
                        className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                      >
                        {copiedSha ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {renderSampleDropdown()}

              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1.5 text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded-md transition-colors cursor-pointer"
              >
                替换文件
              </button>

              <button
                onClick={handleDownloadPdf}
                title="下载/导出当前 PDF 文件"
                className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 rounded-md transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={onClearPdf}
                title="清除当前 PDF"
                className="p-1.5 text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 dark:hover:border-neutral-600 text-neutral-800 dark:text-neutral-200 text-xs font-medium rounded-lg transition-colors shadow-2xs"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>打开本地 PDF</span>
              </button>

              {renderSampleDropdown()}
            </div>
          )}
        </div>

        {/* Center Section: Page Navigation */}
        <div className="flex items-center gap-1 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg p-0.5 shadow-2xs">
          <button
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            title="上一页"
            className="p-1 rounded text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 px-2 text-xs font-mono tabular-nums text-neutral-800 dark:text-neutral-200">
            <span>第</span>
            <input
              type="number"
              min={1}
              max={Math.max(1, totalPages)}
              value={currentPage}
              onChange={(e) => {
                const val = parseInt(e.target.value, 10);
                if (!isNaN(val) && val >= 1 && val <= Math.max(1, totalPages)) {
                  onPageChange(val);
                }
              }}
              className="w-9 text-center bg-neutral-100 dark:bg-neutral-700/60 rounded py-0.5 text-xs font-mono font-medium focus:outline-hidden"
            />
            <span>/</span>
            <span>{Math.max(1, totalPages)} 页</span>
          </div>

          <button
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            title="下一页"
            className="p-1 rounded text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right Section: Zoom, Layout, and Synchronisation */}
        <div className="flex items-center gap-3">
          {/* Zoom controls */}
          <div className="flex items-center gap-1 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg p-0.5 shadow-2xs">
            <button
              onClick={() => onScaleChange(Math.max(0.5, parseFloat((scale - 0.25).toFixed(2))))}
              title="缩小"
              className="p-1 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            <select
              value={scale}
              onChange={(e) => onScaleChange(parseFloat(e.target.value))}
              className="bg-transparent text-xs font-mono text-neutral-800 dark:text-neutral-200 px-1 py-0.5 focus:outline-hidden cursor-pointer"
            >
              {scaleOptions.map((s) => (
                <option key={s} value={s} className="bg-white dark:bg-neutral-900">
                  {Math.round(s * 100)}%
                </option>
              ))}
            </select>

            <button
              onClick={() => onScaleChange(Math.min(3.0, parseFloat((scale + 0.25).toFixed(2))))}
              title="放大"
              className="p-1 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {showWorkspaceControls && (
            <>
              {/* Layout switcher */}
              <div className="flex items-center p-0.5 bg-neutral-200/70 dark:bg-neutral-800 rounded-lg">
                <button
                  onClick={() => onLayoutChange('single')}
                  title="单栏布局"
                  className={`p-1.5 rounded-md transition-colors ${
                    layout === 'single'
                      ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900'
                  }`}
                >
                  <Square className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onLayoutChange('split')}
                  title="双栏并排比对"
                  className={`p-1.5 rounded-md transition-colors ${
                    layout === 'split'
                      ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900'
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onLayoutChange('grid')}
                  title="多栏网格布局"
                  className={`p-1.5 rounded-md transition-colors ${
                    layout === 'grid'
                      ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs'
                      : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Sync status toggles */}
              <div className="hidden lg:flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300">
                <button
                  onClick={() => onSyncToggle('page')}
                  title="开启/关闭多实例同步翻页"
                  className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
                    sync.page
                      ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 border-transparent'
                      : 'bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-500'
                  }`}
                >
                  同步翻页
                </button>

                <button
                  onClick={() => onSyncToggle('zoom')}
                  title="开启/关闭多实例同步缩放"
                  className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
                    sync.zoom
                      ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 border-transparent'
                      : 'bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-500'
                  }`}
                >
                  同步缩放
                </button>

                <button
                  onClick={() => onSyncToggle('scroll')}
                  title="开启/关闭多实例同步滚动"
                  className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors ${
                    sync.scroll
                      ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 border-transparent'
                      : 'bg-white dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700 text-neutral-500'
                  }`}
                >
                  同步滚动
                </button>
              </div>
            </>
          )}

          {/* Reload All */}
          <button
            onClick={onReloadAll}
            disabled={isReloading}
            title="重新渲染所有实例"
            className="p-1.5 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 rounded-md transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isReloading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  );
};
