/**
 * TopBar: Universal top bar complying with Section 2 Top Bar Contract
 * Exactly 3 zones: Brand Zone, Navigation Links, Primary Action
 */

import React from 'react';
import {
  Layers,
  GitCompare,
  History,
  BookOpen,
  Plus,
  Moon,
  Sun,
  FlaskConical,
  Cpu,
} from 'lucide-react';

export type ActiveTab = 'workspace' | 'single' | 'comparison' | 'history' | 'knowledge';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  testRecordCount: number;
  onAddInstance: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onTabChange,
  testRecordCount,
  onAddInstance,
  darkMode,
  onToggleDarkMode,
}) => {
  const navItems: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'single',
      label: '单引擎切换',
      icon: <Cpu className="w-4 h-4" />,
    },
    {
      id: 'workspace',
      label: '多实例工作台',
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'comparison',
      label: '视觉比对与差异分析',
      icon: <GitCompare className="w-4 h-4" />,
    },
    {
      id: 'history',
      label: '测试档案库',
      icon: <History className="w-4 h-4" />,
      badge: testRecordCount > 0 ? testRecordCount : undefined,
    },
    {
      id: 'knowledge',
      label: 'PDF 技术百科',
      icon: <BookOpen className="w-4 h-4" />,
    },
  ];

  return (
    <header className="shrink-0 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 sticky top-0 z-40 transition-colors">
      <div className="flex items-center justify-between gap-4 md:gap-8 px-6 py-3.5">
        {/* Zone 1: Single text element wordmark */}
        <button
          onClick={() => onTabChange('single')}
          className="flex items-center gap-3 shrink-0 text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center font-bold text-sm tracking-tight shadow-sm">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap">
              PDF 渲染实验室
            </span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono">
              独立沙箱运行时套件
            </span>
          </div>
        </button>

        {/* Zone 2: Independent page navigation links */}
        <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === item.id
                  ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="text-xs font-mono text-neutral-400 dark:text-neutral-500">
                  ({item.badge})
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary Action & Theme Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={onToggleDarkMode}
            title={darkMode ? '切换为亮色模式' : '切换为暗色模式'}
            className="p-2 rounded-lg text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            aria-label="切换主题"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            onClick={onAddInstance}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-100 rounded-lg transition-colors whitespace-nowrap shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>新增渲染实例</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      <nav className="flex md:hidden items-center gap-1 px-4 pb-2.5 overflow-x-auto text-xs font-medium">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onTabChange(item.id)}
            aria-current={activeTab === item.id ? 'page' : undefined}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === item.id
                ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="text-[11px] font-mono text-neutral-400 dark:text-neutral-500">
                ({item.badge})
              </span>
            )}
          </button>
        ))}
      </nav>
    </header>
  );
};
