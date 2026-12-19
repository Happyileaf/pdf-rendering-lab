/**
 * LogsModal: Real-time telemetry and error diagnostics viewer for an isolated instance.
 */

import React, { useState } from 'react';
import { X, Copy, Check, Terminal, AlertTriangle, AlertCircle, Info, Filter } from 'lucide-react';
import { RendererInstance, LogEntry } from '../types/renderer';

interface LogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  instance: RendererInstance | null;
}

export const LogsModal: React.FC<LogsModalProps> = ({ isOpen, onClose, instance }) => {
  const [copied, setCopied] = useState(false);
  const [levelFilter, setLevelFilter] = useState<'all' | 'error' | 'warn' | 'info'>('all');

  if (!isOpen || !instance) return null;

  const logs = instance.logs || [];
  const filteredLogs = logs.filter((log) => {
    if (levelFilter === 'all') return true;
    return log.level === levelFilter;
  });

  const handleCopyLogs = () => {
    const text = logs
      .map(
        (l) =>
          `[${new Date(l.timestamp).toISOString()}] [${l.level.toUpperCase()}] ${l.message} ${
            l.details ? '\n' + l.details : ''
          }`
      )
      .join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 flex items-center justify-center font-bold">
              <Terminal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                运行时诊断日志: {instance.engineId} v{instance.version}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono">
                实例 ID: {instance.id} · 来源: {instance.source === 'builtin' ? '内置版本' : '官方 CDN'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyLogs}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors border border-neutral-200 dark:border-neutral-700"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? '已复制' : '复制全部日志'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex items-center justify-between px-6 py-2 bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-200 dark:border-neutral-800 text-xs">
          <div className="flex items-center gap-1">
            <span className="text-neutral-500 mr-2 flex items-center gap-1">
              <Filter className="w-3 h-3" /> 日志级别:
            </span>
            {[
              { id: 'all', label: '全部' },
              { id: 'info', label: '信息' },
              { id: 'warn', label: '警告' },
              { id: 'error', label: '错误' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setLevelFilter(item.id as any)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  levelFilter === item.id
                    ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/60 dark:hover:bg-neutral-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[11px] text-neutral-400">
            已记录 {filteredLogs.length} 条日志
          </span>
        </div>

        {/* Logs Output List */}
        <div className="p-4 bg-neutral-950 text-neutral-300 font-mono text-xs overflow-y-auto flex-1 flex flex-col gap-1.5 min-h-[300px]">
          {filteredLogs.length === 0 ? (
            <div className="flex items-center justify-center h-full text-neutral-500 py-12">
              当前实例暂无符合筛选条件的运行日志。
            </div>
          ) : (
            filteredLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-2 py-1 px-2 rounded hover:bg-neutral-900 transition-colors"
              >
                <span className="text-[10px] text-neutral-500 shrink-0 select-none">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>

                <span
                  className={`text-[10px] px-1 py-0.2 rounded font-bold shrink-0 select-none ${
                    log.level === 'error'
                      ? 'bg-rose-950 text-rose-400 border border-rose-800'
                      : log.level === 'warn'
                      ? 'bg-amber-950 text-amber-400 border border-amber-800'
                      : 'bg-blue-950 text-blue-400 border border-blue-800'
                  }`}
                >
                  {log.level.toUpperCase()}
                </span>

                <div className="flex-1 break-all">
                  <span className="text-neutral-200">{log.message}</span>
                  {log.details && (
                    <pre className="mt-1 p-2 bg-neutral-900/90 rounded text-[11px] text-neutral-400 overflow-x-auto whitespace-pre-wrap">
                      {log.details}
                    </pre>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
