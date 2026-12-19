/**
 * AddInstanceModal: Allows adding a new isolated Renderer Instance.
 * Supports Built-in presets, official CDN versions, and validated custom version loading.
 */

import React, { useState } from 'react';
import {
  X,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Sparkles,
  Search,
  ExternalLink,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { EngineSource } from '../types/renderer';
import {
  SUPPORTED_ENGINES,
  validateCustomVersion,
  resolveResourceManifest,
  testCdnResourceAvailability,
} from '../services/engineRegistry';

interface AddInstanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (engineId: string, version: string, source: EngineSource) => void;
}

export const AddInstanceModal: React.FC<AddInstanceModalProps> = ({
  isOpen,
  onClose,
  onAdd,
}) => {
  const [selectedEngineId, setSelectedEngineId] = useState<string>('pdfjs');
  const [selectedVersion, setSelectedVersion] = useState<string>('4.10.38');
  const [selectedSource, setSelectedSource] = useState<EngineSource>('cdn');

  // Custom version tab state
  const [customVersionInput, setCustomVersionInput] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [probingCdn, setProbingCdn] = useState<boolean>(false);
  const [cdnAvailable, setCdnAvailable] = useState<boolean | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'presets' | 'custom'>('presets');

  if (!isOpen) return null;

  const currentEngine = SUPPORTED_ENGINES[selectedEngineId];

  const handleSelectPreset = (ver: string, src: EngineSource) => {
    setSelectedVersion(ver);
    setSelectedSource(src);
  };

  const handleProbeCdn = async () => {
    setValidationError(null);
    setCdnAvailable(null);

    const validation = validateCustomVersion(selectedEngineId, customVersionInput);
    if (!validation.valid || !validation.normalizedVersion) {
      setValidationError(validation.error || 'Invalid version format');
      return;
    }

    setProbingCdn(true);
    const manifest = resolveResourceManifest(selectedEngineId, validation.normalizedVersion, 'cdn');
    const isAvailable = await testCdnResourceAvailability(manifest.resources.entry);
    setProbingCdn(false);
    setCdnAvailable(isAvailable);

    if (!isAvailable) {
      setValidationError(
        `Version ${validation.normalizedVersion} could not be confirmed on official CDN repositories.`
      );
    }
  };

  const handleConfirmCustom = () => {
    setValidationError(null);
    const validation = validateCustomVersion(selectedEngineId, customVersionInput);
    if (!validation.valid || !validation.normalizedVersion) {
      setValidationError(validation.error || 'Invalid version format');
      return;
    }

    onAdd(selectedEngineId, validation.normalizedVersion, 'cdn');
    onClose();
  };

  const handleConfirmPreset = () => {
    onAdd(selectedEngineId, selectedVersion, selectedSource);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 flex items-center justify-center font-bold">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                创建独立渲染实例
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                在独立的沙箱 iframe 容器内启动 PDF 渲染引擎与 Worker
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 flex flex-col gap-5 max-h-[70vh] overflow-y-auto">
          {/* Step 1: Engine Picker */}
          <div>
            <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2 block">
              1. 选择 PDF 渲染引擎
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              {Object.values(SUPPORTED_ENGINES).map((engine) => (
                <button
                  key={engine.id}
                  onClick={() => {
                    setSelectedEngineId(engine.id);
                    setSelectedVersion(engine.versions[0]?.version || '');
                    setSelectedSource(engine.versions[0]?.source || 'builtin');
                  }}
                  className={`flex flex-col p-3 rounded-xl border text-left transition-all ${
                    selectedEngineId === engine.id
                      ? 'border-neutral-900 dark:border-white bg-neutral-50 dark:bg-neutral-800 shadow-2xs'
                      : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                  }`}
                >
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                      {engine.name}
                    </span>
                    <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                      {engine.vendor}
                    </span>
                  </div>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 line-clamp-1">
                    {engine.description}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Version Source Sub-Tabs */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                2. 选择或解析引擎版本
              </label>
              {selectedEngineId === 'pdfjs' && (
                <div className="flex items-center gap-1 p-0.5 bg-neutral-100 dark:bg-neutral-800 rounded-lg text-xs">
                  <button
                    onClick={() => setActiveSubTab('presets')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      activeSubTab === 'presets'
                        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs font-medium'
                        : 'text-neutral-500'
                    }`}
                  >
                    官方推荐版本
                  </button>
                  <button
                    onClick={() => setActiveSubTab('custom')}
                    className={`px-2.5 py-1 rounded-md transition-colors ${
                      activeSubTab === 'custom'
                        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs font-medium'
                        : 'text-neutral-500'
                    }`}
                  >
                    输入指定版本号
                  </button>
                </div>
              )}
            </div>

            {/* Presets List */}
            {activeSubTab === 'presets' ? (
              <div className="flex flex-col gap-2">
                {currentEngine.versions.map((ver) => (
                  <button
                    key={ver.id}
                    onClick={() => handleSelectPreset(ver.version, ver.source)}
                    className={`flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                      selectedVersion === ver.version
                        ? 'border-neutral-900 dark:border-white bg-neutral-50 dark:bg-neutral-800 shadow-2xs'
                        : 'border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                          {ver.label || ver.version}
                        </span>
                        {ver.isRecommended && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-medium">
                            官方推荐
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {ver.notes}
                      </span>
                    </div>

                    <div className="text-[11px] font-mono text-neutral-400">
                      {ver.source === 'builtin' ? '项目内置' : '官方 CDN'}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              /* Custom Official Version Resolver */
              <div className="p-4 bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700 rounded-xl flex flex-col gap-3">
                <div className="flex items-start gap-2 text-xs text-neutral-600 dark:text-neutral-300">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                  <span>
                    安全解析器：严格从 cdnjs / jsdelivr 官方发布源解析对应的官方版本。禁止注入外部自定义脚本或 URL。
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={customVersionInput}
                    onChange={(e) => {
                      setCustomVersionInput(e.target.value);
                      setValidationError(null);
                      setCdnAvailable(null);
                    }}
                    placeholder="例如：3.9.179 或 4.2.67"
                    className="flex-1 px-3 py-2 text-xs font-mono bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-600 rounded-lg focus:outline-hidden"
                  />
                  <button
                    onClick={handleProbeCdn}
                    disabled={probingCdn || !customVersionInput.trim()}
                    className="px-3 py-2 text-xs font-medium bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-40"
                  >
                    {probingCdn ? <Clock className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                    <span>探测 CDN 资源</span>
                  </button>
                </div>

                {cdnAvailable === true && (
                  <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>该官方发布版本已在 CDN 镜像上确认有效可用！</span>
                  </div>
                )}

                {validationError && (
                  <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{validationError}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-3.5 bg-neutral-50 dark:bg-neutral-800/60 border-t border-neutral-200 dark:border-neutral-800">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-700 rounded-lg transition-colors"
          >
            取消
          </button>
          <button
            onClick={activeSubTab === 'custom' ? handleConfirmCustom : handleConfirmPreset}
            className="px-4 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 rounded-lg transition-colors shadow-xs"
          >
            启动实例
          </button>
        </div>
      </div>
    </div>
  );
};
