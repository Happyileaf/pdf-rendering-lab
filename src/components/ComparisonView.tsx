/**
 * ComparisonView: Multi-mode visual inspection and differential analysis lab.
 * Supports Side-by-Side, Swipe/Before-After Slider, Opacity Overlay, and Pixel Diff Highlighting.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  GitCompare,
  Sliders,
  Layers,
  Eye,
  Maximize2,
  BookmarkPlus,
  CheckCircle,
  AlertCircle,
  Clock,
  Zap,
  Target,
  Sparkles,
} from 'lucide-react';
import {
  RendererInstance,
  ComparisonMode,
  DiffOptions,
  DiffResult,
  TestRecord,
} from '../types/renderer';
import { ComparisonEngine } from '../services/comparisonEngine';
import { SUPPORTED_ENGINES } from '../services/engineRegistry';

interface ComparisonViewProps {
  instances: RendererInstance[];
  currentFileName: string;
  fileSha256?: string;
  fileSize: number;
  currentPage: number;
  onSaveRecord: (record: TestRecord) => Promise<void>;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  instances,
  currentFileName,
  fileSha256,
  fileSize,
  currentPage,
  onSaveRecord,
}) => {
  const [instanceAId, setInstanceAId] = useState<string>(instances[0]?.id || '');
  const [instanceBId, setInstanceBId] = useState<string>(instances[1]?.id || instances[0]?.id || '');
  const [mode, setMode] = useState<ComparisonMode>('side-by-side');

  // Swipe slider state
  const [swipePosition, setSwipePosition] = useState<number>(50); // percentage 0 - 100
  const isDraggingSwipe = useRef<boolean>(false);

  // Overlay state
  const [overlayOpacity, setOverlayOpacity] = useState<number>(50); // percentage 0 - 100

  // Diff options
  const [diffOptions, setDiffOptions] = useState<DiffOptions>({
    tolerance: 15,
    highlightColor: '#ff007f',
    diffMaskOnly: false,
    ignoreAntialiasing: false,
  });

  const [diffResult, setDiffResult] = useState<DiffResult | null>(null);
  const [isDiffing, setIsDiffing] = useState<boolean>(false);
  const [selectedBoxIndex, setSelectedBoxIndex] = useState<number | null>(null);
  const [isSaved, setIsSaved] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');

  const instanceA = instances.find((i) => i.id === instanceAId) || instances[0];
  const instanceB = instances.find((i) => i.id === instanceBId) || instances[1] || instances[0];

  // Re-run pixel diff when dependencies change
  useEffect(() => {
    if (mode === 'diff' && instanceA?.imageDataUrl && instanceB?.imageDataUrl) {
      runDiff();
    }
  }, [mode, instanceAId, instanceBId, instanceA?.imageDataUrl, instanceB?.imageDataUrl, diffOptions]);

  const runDiff = async () => {
    if (!instanceA?.imageDataUrl || !instanceB?.imageDataUrl) return;

    setIsDiffing(true);
    try {
      const result = await ComparisonEngine.compareInstances(
        {
          id: instanceA.id,
          engineName: instanceA.engineId,
          version: instanceA.version,
          imageDataUrl: instanceA.imageDataUrl,
          metrics: instanceA.metrics,
        },
        {
          id: instanceB.id,
          engineName: instanceB.engineId,
          version: instanceB.version,
          imageDataUrl: instanceB.imageDataUrl,
          metrics: instanceB.metrics,
        },
        diffOptions
      );
      setDiffResult(result);
    } catch (err) {
      console.error('Diff calculation failed:', err);
    } finally {
      setIsDiffing(false);
    }
  };

  const handleSaveToVault = async () => {
    const record: TestRecord = {
      id: 'test_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
      createdAt: Date.now(),
      fileName: currentFileName,
      fileSha256: fileSha256,
      fileSize: fileSize,
      pageNumber: currentPage,
      instances: [
        {
          engineId: instanceA.engineId,
          version: instanceA.version,
          source: instanceA.source,
          config: instanceA.config,
          metrics: instanceA.metrics,
          status: instanceA.status,
        },
        {
          engineId: instanceB.engineId,
          version: instanceB.version,
          source: instanceB.source,
          config: instanceB.config,
          metrics: instanceB.metrics,
          status: instanceB.status,
        },
      ],
      diffSummary: diffResult
        ? {
            instanceA: `${instanceA.engineId} v${instanceA.version}`,
            instanceB: `${instanceB.engineId} v${instanceB.version}`,
            diffPercentage: diffResult.diffPercentage,
            diffPixels: diffResult.diffPixels,
            deltaRenderTimeMs: diffResult.performanceComparison.deltaRenderTimeMs,
          }
        : undefined,
      notes: notes || undefined,
    };

    await onSaveRecord(record);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  // Drag handler for swipe divider
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingSwipe.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const percent = Math.round((x / rect.width) * 100);
    setSwipePosition(percent);
  };

  if (instances.length < 2) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-[540px]">
        <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 flex items-center justify-center mb-3">
          <GitCompare className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 mb-1">
          视觉比对至少需要 2 个渲染实例
        </h3>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mb-4">
          请在顶部栏点击“新增渲染实例”添加不同引擎或不同版本，即可启用并排、卷帘、透明度叠加与像素级差异高亮分析。
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 p-6">
      {/* Top Comparison Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl shadow-xs">
        {/* Left: Instance Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">基准 A:</span>
            <select
              value={instanceAId}
              onChange={(e) => setInstanceAId(e.target.value)}
              className="bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-900 dark:text-neutral-100 focus:outline-hidden cursor-pointer"
            >
              {instances.map((inst) => {
                const eng = SUPPORTED_ENGINES[inst.engineId];
                return (
                  <option key={inst.id} value={inst.id}>
                    {eng ? `${eng.name} (${eng.vendor})` : inst.engineId} v{inst.version} ({inst.source === 'builtin' ? '内置' : 'CDN'})
                  </option>
                );
              })}
            </select>
          </div>

          <span className="text-neutral-400 font-bold">对比</span>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">比对 B:</span>
            <select
              value={instanceBId}
              onChange={(e) => setInstanceBId(e.target.value)}
              className="bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-neutral-900 dark:text-neutral-100 focus:outline-hidden cursor-pointer"
            >
              {instances.map((inst) => {
                const eng = SUPPORTED_ENGINES[inst.engineId];
                return (
                  <option key={inst.id} value={inst.id}>
                    {eng ? `${eng.name} (${eng.vendor})` : inst.engineId} v{inst.version} ({inst.source === 'builtin' ? '内置' : 'CDN'})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Center: Mode Segmented Control */}
        <div className="flex items-center p-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg gap-1">
          <button
            onClick={() => setMode('side-by-side')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === 'side-by-side'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            并排比对
          </button>
          <button
            onClick={() => setMode('swipe')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === 'swipe'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            卷帘滑块
          </button>
          <button
            onClick={() => setMode('overlay')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === 'overlay'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            透明度叠加
          </button>
          <button
            onClick={() => setMode('diff')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              mode === 'diff'
                ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            像素差异分析
          </button>
        </div>

        {/* Right: Save Snapshot to Test Vault */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleSaveToVault}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 text-white text-xs font-medium rounded-lg transition-colors shadow-2xs"
          >
            {isSaved ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
            <span>{isSaved ? '已归档至测试库' : '保存当前比对快照'}</span>
          </button>
        </div>
      </div>

      {/* Mode-Specific Sub-Toolbar */}
      {mode === 'swipe' && (
        <div className="flex items-center justify-between px-4 py-2 bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 rounded-lg text-xs">
          <div className="flex items-center gap-2">
            <span className="text-neutral-500">卷帘分割位置:</span>
            <input
              type="range"
              min="0"
              max="100"
              value={swipePosition}
              onChange={(e) => setSwipePosition(parseInt(e.target.value, 10))}
              className="w-48 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
            />
            <span className="font-mono text-neutral-700 dark:text-neutral-300">{swipePosition}%</span>
          </div>
          <div className="text-[11px] text-neutral-400">
            在画布上左右拖拽分割线即可直观比对左右两端渲染细节
          </div>
        </div>
      )}

      {mode === 'overlay' && (
        <div className="flex items-center justify-between px-4 py-2 bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 rounded-lg text-xs">
          <div className="flex items-center gap-2">
            <span className="text-neutral-500">叠加透明度 (B 覆盖在 A 上):</span>
            <input
              type="range"
              min="0"
              max="100"
              value={overlayOpacity}
              onChange={(e) => setOverlayOpacity(parseInt(e.target.value, 10))}
              className="w-48 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
            />
            <span className="font-mono text-neutral-700 dark:text-neutral-300">{overlayOpacity}%</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOverlayOpacity(overlayOpacity === 0 ? 100 : 0)}
              className="px-2 py-1 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded text-[11px]"
            >
              一键快速交替 (A/B 切换)
            </button>
          </div>
        </div>
      )}

      {mode === 'diff' && (
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2 bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800 rounded-lg text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-neutral-500">差异容差阈值:</span>
              <input
                type="range"
                min="0"
                max="50"
                value={diffOptions.tolerance}
                onChange={(e) =>
                  setDiffOptions({ ...diffOptions, tolerance: parseInt(e.target.value, 10) })
                }
                className="w-28 accent-neutral-900 dark:accent-neutral-100 cursor-pointer"
              />
              <span className="font-mono text-neutral-700 dark:text-neutral-300">{diffOptions.tolerance}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-neutral-500">高亮色:</span>
              <div className="flex items-center gap-1.5">
                {[
                  { color: '#ff007f', label: '荧光洋红' },
                  { color: '#ef4444', label: '警示红' },
                  { color: '#3b82f6', label: '电光蓝' },
                ].map((item) => (
                  <button
                    key={item.color}
                    onClick={() => setDiffOptions({ ...diffOptions, highlightColor: item.color })}
                    className={`w-4 h-4 rounded-full transition-transform ${
                      diffOptions.highlightColor === item.color ? 'scale-125 ring-2 ring-offset-1 ring-neutral-400' : 'opacity-70'
                    }`}
                    style={{ backgroundColor: item.color }}
                    title={item.label}
                  />
                ))}
              </div>
            </div>

            <label className="flex items-center gap-1.5 cursor-pointer text-neutral-700 dark:text-neutral-300">
              <input
                type="checkbox"
                checked={diffOptions.diffMaskOnly}
                onChange={(e) =>
                  setDiffOptions({ ...diffOptions, diffMaskOnly: e.target.checked })
                }
                className="rounded"
              />
              <span>高反差黑底蒙版模式</span>
            </label>
          </div>

          {diffResult && (
            <div className="flex items-center gap-3 font-mono text-[11px]">
              <span className="text-neutral-500">差异比例:</span>
              <span className={`font-semibold ${diffResult.diffPercentage > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600'}`}>
                {diffResult.diffPercentage}% ({diffResult.diffPixels.toLocaleString()} px)
              </span>
              <span className="text-neutral-400">·</span>
              <span className="text-neutral-500">最大色差 Δ: {diffResult.maxDelta}</span>
            </div>
          )}
        </div>
      )}

      {/* Main Comparative Viewport Frame */}
      <div className="relative min-h-[580px] bg-neutral-100/70 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-auto flex items-center justify-center p-6">
        {/* Mode 1: Side by Side */}
        {mode === 'side-by-side' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-5xl">
            <div className="flex flex-col bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-2 bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                  基准实例 A: {SUPPORTED_ENGINES[instanceA.engineId]?.name || instanceA.engineId}{' '}
                  {SUPPORTED_ENGINES[instanceA.engineId]?.vendor && (
                    <span className="font-normal text-neutral-500 dark:text-neutral-400">
                      ({SUPPORTED_ENGINES[instanceA.engineId].vendor})
                    </span>
                  )}{' '}
                  v{instanceA.version}
                </span>
                <span className="font-mono text-neutral-500">{instanceA.metrics?.renderDurationMs || 0}ms</span>
              </div>
              <div className="p-4 flex items-center justify-center min-h-[460px] bg-neutral-100/40 dark:bg-neutral-950">
                {instanceA.imageDataUrl ? (
                  <img
                    src={instanceA.imageDataUrl}
                    alt="基准实例 A 渲染图"
                    className="max-w-full max-h-[500px] object-contain shadow-md"
                  />
                ) : (
                  <span className="text-xs text-neutral-400">暂无渲染图像</span>
                )}
              </div>
            </div>

            <div className="flex flex-col bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-xs">
              <div className="px-4 py-2 bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                  比对实例 B: {SUPPORTED_ENGINES[instanceB.engineId]?.name || instanceB.engineId}{' '}
                  {SUPPORTED_ENGINES[instanceB.engineId]?.vendor && (
                    <span className="font-normal text-neutral-500 dark:text-neutral-400">
                      ({SUPPORTED_ENGINES[instanceB.engineId].vendor})
                    </span>
                  )}{' '}
                  v{instanceB.version}
                </span>
                <span className="font-mono text-neutral-500">{instanceB.metrics?.renderDurationMs || 0}ms</span>
              </div>
              <div className="p-4 flex items-center justify-center min-h-[460px] bg-neutral-100/40 dark:bg-neutral-950">
                {instanceB.imageDataUrl ? (
                  <img
                    src={instanceB.imageDataUrl}
                    alt="比对实例 B 渲染图"
                    className="max-w-full max-h-[500px] object-contain shadow-md"
                  />
                ) : (
                  <span className="text-xs text-neutral-400">暂无渲染图像</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mode 2: Swipe / Split Slider */}
        {mode === 'swipe' && (
          <div
            className="relative select-none cursor-ew-resize max-w-2xl max-h-[620px] shadow-xl rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white"
            onMouseMove={handleMouseMove}
            onMouseDown={() => { isDraggingSwipe.current = true; }}
            onMouseUp={() => { isDraggingSwipe.current = false; }}
            onMouseLeave={() => { isDraggingSwipe.current = false; }}
          >
            {/* Instance A (Base Layer) */}
            {instanceA.imageDataUrl && (
              <img
                src={instanceA.imageDataUrl}
                alt="实例 A 底层"
                className="block max-w-full max-h-[600px] object-contain pointer-events-none"
              />
            )}

            {/* Instance B (Clipped Over Layer) */}
            {instanceB.imageDataUrl && (
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ clipPath: `inset(0 0 0 ${swipePosition}%)` }}
              >
                <img
                  src={instanceB.imageDataUrl}
                  alt="实例 B 顶层"
                  className="block max-w-full max-h-[600px] object-contain"
                />
              </div>
            )}

            {/* Vertical Divider Handle */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-neutral-900 dark:bg-white shadow-md pointer-events-none"
              style={{ left: `${swipePosition}%` }}
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center text-[10px] font-bold shadow-lg">
                ⇄
              </div>
            </div>

            {/* Labels */}
            <div className="absolute bottom-2 left-3 px-2 py-1 bg-black/60 text-white rounded text-[10px] font-mono pointer-events-none">
              左侧: {instanceA.engineId} v{instanceA.version}
            </div>
            <div className="absolute bottom-2 right-3 px-2 py-1 bg-black/60 text-white rounded text-[10px] font-mono pointer-events-none">
              右侧: {instanceB.engineId} v{instanceB.version}
            </div>
          </div>
        )}

        {/* Mode 3: Opacity Overlay */}
        {mode === 'overlay' && (
          <div className="relative max-w-2xl max-h-[620px] shadow-xl rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white">
            {/* Base Image A */}
            {instanceA.imageDataUrl && (
              <img
                src={instanceA.imageDataUrl}
                alt="实例 A 底图"
                className="block max-w-full max-h-[600px] object-contain"
              />
            )}

            {/* Overlaid Image B */}
            {instanceB.imageDataUrl && (
              <img
                src={instanceB.imageDataUrl}
                alt="实例 B 覆盖图"
                className="absolute inset-0 block max-w-full max-h-[600px] object-contain transition-opacity duration-75"
                style={{ opacity: overlayOpacity / 100 }}
              />
            )}

            <div className="absolute bottom-2 right-3 px-2 py-1 bg-black/70 text-white rounded text-[11px] font-mono">
              覆盖图层: {instanceB.engineId} v{instanceB.version} (透明度 {overlayOpacity}%)
            </div>
          </div>
        )}

        {/* Mode 4: Pixel Diff */}
        {mode === 'diff' && (
          <div className="flex flex-col items-center gap-4 w-full max-w-4xl">
            {isDiffing ? (
              <div className="flex items-center gap-2 text-sm text-neutral-500 font-mono">
                <Clock className="w-4 h-4 animate-spin" />
                <span>正在逐像素比对渲染差异与轮廓聚类...</span>
              </div>
            ) : diffResult ? (
              <div className="flex flex-col lg:flex-row gap-6 items-start w-full justify-center">
                {/* Diff Image with Bounding Boxes */}
                <div className="relative shadow-2xl rounded-lg overflow-hidden border border-neutral-300 dark:border-neutral-700 bg-neutral-900">
                  <img
                    src={diffResult.diffImageDataUrl}
                    alt="像素差异高亮图"
                    className="block max-w-full max-h-[560px] object-contain"
                  />

                  {/* Render Bounding Boxes */}
                  {diffResult.boundingBoxes.map((box, idx) => (
                    <div
                      key={idx}
                      onClick={() => setSelectedBoxIndex(idx)}
                      className={`absolute border-2 transition-all cursor-pointer ${
                        selectedBoxIndex === idx ? 'border-amber-400 bg-amber-400/20' : 'border-pink-500/80 bg-pink-500/10 hover:border-pink-300'
                      }`}
                      style={{
                        left: `${box.x}px`,
                        top: `${box.y}px`,
                        width: `${box.width}px`,
                        height: `${box.height}px`,
                      }}
                      title={`差异聚集区 #${idx + 1}`}
                    />
                  ))}
                </div>

                {/* Differential Metrics Panel */}
                <div className="w-full lg:w-80 flex flex-col gap-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl p-4 shadow-xs">
                  <div className="flex items-center gap-2 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                    <Target className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 uppercase tracking-wide">
                      差异分析统计
                    </span>
                  </div>

                  <div className="flex flex-col gap-2 text-xs">
                    <div className="flex justify-between items-center py-1">
                      <span className="text-neutral-500">差异像素比例:</span>
                      <span className="font-mono font-bold text-neutral-900 dark:text-neutral-100">
                        {diffResult.diffPercentage}%
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1">
                      <span className="text-neutral-500">不一致像素数:</span>
                      <span className="font-mono text-neutral-900 dark:text-neutral-100">
                        {diffResult.diffPixels.toLocaleString()} / {diffResult.totalPixels.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex justify-between items-center py-1">
                      <span className="text-neutral-500">显著差异聚类:</span>
                      <span className="font-mono text-neutral-900 dark:text-neutral-100">
                        {diffResult.boundingBoxes.length} 处区域
                      </span>
                    </div>
                  </div>

                  {/* Performance Benchmark Delta */}
                  <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      <Zap className="w-3.5 h-3.5 text-amber-500" />
                      <span>渲染性能对比</span>
                    </div>

                    <div className="bg-neutral-50 dark:bg-neutral-800/60 rounded-lg p-2.5 text-[11px] font-mono flex flex-col gap-1.5">
                      <div className="flex justify-between text-neutral-600 dark:text-neutral-300">
                        <span>{instanceA.engineId} v{instanceA.version}:</span>
                        <span>{diffResult.performanceComparison.renderTimeA}ms</span>
                      </div>
                      <div className="flex justify-between text-neutral-600 dark:text-neutral-300">
                        <span>{instanceB.engineId} v{instanceB.version}:</span>
                        <span>{diffResult.performanceComparison.renderTimeB}ms</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-neutral-200 dark:border-neutral-700 font-bold">
                        <span>相对耗时差 (B - A):</span>
                        <span className={diffResult.performanceComparison.deltaRenderTimeMs > 0 ? 'text-amber-600' : 'text-emerald-600'}>
                          {diffResult.performanceComparison.deltaRenderTimeMs > 0 ? `+${diffResult.performanceComparison.deltaRenderTimeMs}ms` : `${diffResult.performanceComparison.deltaRenderTimeMs}ms`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Notes input */}
                  <div className="pt-2">
                    <label className="text-[11px] font-medium text-neutral-500 mb-1 block">
                      比对观察与复现记录:
                    </label>
                    <textarea
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="例如：第 3 行文字由于 Hinting 偏移了 1px..."
                      rows={2}
                      className="w-full text-xs p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 focus:outline-hidden"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <span className="text-xs text-neutral-400">已就绪，正在准备差异图像。</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
