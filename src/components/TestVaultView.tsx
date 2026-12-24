/**
 * TestVaultView: Full-page IndexedDB test record vault for reproducibility and report export.
 */

import React, { useState } from 'react';
import {
  History,
  Download,
  Trash2,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { TestRecord } from '../types/renderer';
import { storageService } from '../services/storageService';
import { SUPPORTED_ENGINES } from '../services/engineRegistry';

interface TestVaultViewProps {
  records: TestRecord[];
  onDeleteRecord: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
  onNavigateToComparison: () => void;
}

export const TestVaultView: React.FC<TestVaultViewProps> = ({
  records,
  onDeleteRecord,
  onClearAll,
  onNavigateToComparison,
}) => {
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [isConfirmingClear, setIsConfirmingClear] = useState<boolean>(false);
  const [isClearing, setIsClearing] = useState<boolean>(false);

  const activeRecord =
    records.find((r) => r.id === selectedRecordId) || records[0] || null;

  const handleConfirmClearAll = async () => {
    setIsClearing(true);
    try {
      await onClearAll();
      setSelectedRecordId(null);
      setIsConfirmingClear(false);
    } finally {
      setIsClearing(false);
    }
  };

  const handleDownloadMarkdown = (record: TestRecord) => {
    const md = storageService.exportReportMarkdown(record);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pdf-compatibility-report-${new Date(record.createdAt).toISOString().split('T')[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = (record: TestRecord) => {
    const json = JSON.stringify(record, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pdf-compatibility-record-${record.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6 p-6 max-w-6xl mx-auto w-full">
      {/* Page Header */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 flex items-center justify-center shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>本地持久化档案 (IndexedDB)</span>
            </div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
              测试档案库
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
              集中管理已归档的基准测试记录、渲染耗时、SHA-256 指纹与像素比对快照，支持导出 Markdown 与 JSON 报告。
            </p>
          </div>
        </div>

        {records.length > 0 && (
          isConfirmingClear ? (
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-rose-600 dark:text-rose-400 whitespace-nowrap">
                确定清空全部 {records.length} 条记录？
              </span>
              <button
                type="button"
                disabled={isClearing}
                onClick={handleConfirmClearAll}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isClearing ? '清空中...' : '确认清空'}
              </button>
              <button
                type="button"
                disabled={isClearing}
                onClick={() => setIsConfirmingClear(false)}
                className="px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                取消
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsConfirmingClear(true)}
              className="px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 hover:bg-rose-100 dark:hover:bg-rose-950/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              清空档案库 ({records.length})
            </button>
          )
        )}
      </div>

      {/* Main Content */}
      {records.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl flex flex-col items-center justify-center py-20 px-6 text-center shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-400 flex items-center justify-center mb-3">
            <History className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 mb-1">
            暂无已保存的测试记录
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mb-5 leading-relaxed">
            前往“视觉比对与差异分析”页面点击“保存当前比对快照”，即可将当前差异统计、引擎配置与 SHA-256 文件指纹归档至本地数据库。
          </p>
          <button
            onClick={onNavigateToComparison}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
          >
            <span>前往视觉比对与差异分析</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs flex flex-col md:flex-row min-h-[540px]">
          {/* Records List (Left) */}
          <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-neutral-200 dark:border-neutral-800 overflow-y-auto p-3 flex flex-col gap-2 max-h-[320px] md:max-h-[680px]">
            {records.map((rec) => {
              const isSelected = activeRecord?.id === rec.id;
              return (
                <button
                  key={rec.id}
                  onClick={() => setSelectedRecordId(rec.id)}
                  className={`flex flex-col p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-neutral-900 dark:border-white bg-neutral-50 dark:bg-neutral-800/80 shadow-2xs'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">
                      {rec.fileName}
                    </span>
                    <span className="text-[10px] font-mono text-neutral-400 shrink-0">
                      第 {rec.pageNumber} 页
                    </span>
                  </div>

                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-1">
                    {rec.instances.map((i) => `${i.engineId} v${i.version}`).join(' vs ')}
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-[10px] font-mono text-neutral-400">
                    <span>{new Date(rec.createdAt).toLocaleDateString()}</span>
                    {rec.diffSummary && (
                      <span className="font-semibold text-pink-600 dark:text-pink-400">
                        {rec.diffSummary.diffPercentage}% 差异
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Record Detail (Right) */}
          {activeRecord && (
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5 bg-neutral-50/40 dark:bg-neutral-950/30">
              {/* Header Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
                <div>
                  <h3 className="text-base font-bold text-neutral-900 dark:text-neutral-100">
                    {activeRecord.fileName}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 font-mono mt-1">
                    <span>{new Date(activeRecord.createdAt).toLocaleString()}</span>
                    <span>·</span>
                    <span>{(activeRecord.fileSize / 1024).toFixed(1)} KB</span>
                    <span>·</span>
                    <span>第 {activeRecord.pageNumber} 页</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadMarkdown(activeRecord)}
                    title="导出 Markdown 报告"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Markdown 报告</span>
                  </button>

                  <button
                    onClick={() => handleDownloadJson(activeRecord)}
                    title="导出原始 JSON 记录"
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-300 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON 原始数据</span>
                  </button>

                  <button
                    onClick={() => onDeleteRecord(activeRecord.id)}
                    title="删除该记录"
                    className="p-1.5 text-neutral-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* SHA-256 Fingerprint */}
              {activeRecord.fileSha256 && (
                <div className="p-3.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs">
                  <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider block mb-1">
                    PDF 文件 SHA-256 数字指纹
                  </span>
                  <code className="text-xs font-mono text-neutral-800 dark:text-neutral-200 break-all select-all">
                    {activeRecord.fileSha256}
                  </code>
                </div>
              )}

              {/* Compared Engines */}
              <div>
                <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2.5">
                  比对的渲染实例
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeRecord.instances.map((inst, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-neutral-900 dark:text-neutral-100">
                          {SUPPORTED_ENGINES[inst.engineId]?.name || inst.engineId}{' '}
                          {SUPPORTED_ENGINES[inst.engineId]?.vendor && (
                            <span className="font-normal text-neutral-500 dark:text-neutral-400">
                              ({SUPPORTED_ENGINES[inst.engineId].vendor})
                            </span>
                          )}{' '}
                          v{inst.version}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 shrink-0">
                          {inst.source === 'builtin' ? '内置' : 'CDN'}
                        </span>
                      </div>
                      <div className="text-[11px] text-neutral-500 font-mono">
                        缩放: {Math.round(inst.config.scale * 100)}% · DPR: {inst.config.dpr}x
                      </div>
                      {inst.metrics && (
                        <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex justify-between font-mono text-[11px] text-neutral-600 dark:text-neutral-300">
                          <span>渲染耗时: {inst.metrics.renderDurationMs}ms</span>
                          <span>{inst.metrics.canvasWidth}×{inst.metrics.canvasHeight}px</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Differential Summary */}
              {activeRecord.diffSummary && (
                <div className="p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl flex flex-col gap-2.5">
                  <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                    差异分析汇总
                  </h4>
                  <div className="grid grid-cols-3 gap-3 font-mono text-xs">
                    <div>
                      <span className="text-neutral-400 text-[10px] block">差异比率</span>
                      <span className="font-bold text-neutral-900 dark:text-neutral-100">
                        {activeRecord.diffSummary.diffPercentage}%
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 text-[10px] block">不一致像素</span>
                      <span className="font-bold text-neutral-900 dark:text-neutral-100">
                        {activeRecord.diffSummary.diffPixels.toLocaleString()} px
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-400 text-[10px] block">相对耗时差</span>
                      <span className="font-bold text-neutral-900 dark:text-neutral-100">
                        {activeRecord.diffSummary.deltaRenderTimeMs}ms
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Notes */}
              {activeRecord.notes && (
                <div className="p-3.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs">
                  <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider block mb-1">
                    复现观察备注
                  </span>
                  <p className="text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap">
                    {activeRecord.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
