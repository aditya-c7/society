import React from 'react';
import {
  TrendingUp,
  Scale,
  Bookmark,
  Clock,
  MapPin,
  ArrowLeft,
} from 'lucide-react';
import { HomeLocation, WorkspaceTab } from '../types';
import { OFFICIAL_MSP_DATA } from '../constants';
import { CropLogo } from './CropLogo';

interface WorkspaceShellProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onBackToWelcome: () => void;
  homeLocation: HomeLocation | null;
  watchlistCount: number;
  historyCount: number;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

const TAB_META: Record<WorkspaceTab, { label: string; shortLabel: string }> = {
  LIVE_MARKET: { label: 'Live Market Prices', shortLabel: 'Market' },
  MSP_DIRECTORY: { label: 'Crop & MSP Guide', shortLabel: 'MSP' },
  WATCHLIST: { label: 'Saved Watchlist', shortLabel: 'Saved' },
  HISTORY: { label: 'Recent Searches', shortLabel: 'History' },
};

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeTab,
  onSelectTab,
  onBackToWelcome,
  homeLocation,
  watchlistCount,
  historyCount,
  headerAction,
  children,
}) => {
  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: 'LIVE_MARKET',
      label: 'Live Market Prices',
      shortLabel: 'Market',
      icon: <TrendingUp className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'MSP_DIRECTORY',
      label: 'Crop & MSP Guide',
      shortLabel: 'MSP',
      icon: <Scale className="w-4 h-4 shrink-0" />,
      count: OFFICIAL_MSP_DATA.length,
    },
    {
      id: 'WATCHLIST',
      label: 'Saved Watchlist',
      shortLabel: 'Saved',
      icon: <Bookmark className="w-4 h-4 shrink-0" />,
      count: watchlistCount,
    },
    {
      id: 'HISTORY',
      label: 'Recent Searches',
      shortLabel: 'History',
      icon: <Clock className="w-4 h-4 shrink-0" />,
      count: historyCount,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-14 px-5 border-b border-slate-200 flex items-center">
          <button
            type="button"
            onClick={onBackToWelcome}
            aria-label="Back to welcome screen"
            className="inline-flex items-center hover:opacity-85 transition-opacity cursor-pointer"
          >
            <CropLogo className="w-9 h-9" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Workspace sections">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-100 text-slate-900 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className={isActive ? 'text-[#15803D]' : 'text-slate-400'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-slate-400 ml-2">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs text-slate-500">
            <div className="flex items-center gap-1.5 text-slate-700 font-medium mb-0.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Home District</span>
            </div>
            <p className="pl-5 truncate">
              {homeLocation
                ? `${homeLocation.district ? `${homeLocation.district}, ` : ''}${homeLocation.state}`
                : 'Not set yet'}
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToWelcome}
            className="w-full flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Welcome Screen</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col pb-16 lg:pb-0">
        {/* Compact Top App Bar (48px on mobile, 56px on desktop) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="h-12 lg:h-14 px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={onBackToWelcome}
                aria-label="Back to welcome screen"
                className="lg:hidden inline-flex items-center justify-center min-w-[36px] min-h-[36px] shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
              >
                <CropLogo className="w-8 h-8" />
              </button>
              <span className="lg:hidden text-slate-300" aria-hidden="true">/</span>
              <span className="hidden lg:inline text-slate-500 whitespace-nowrap shrink-0">
                India Market Desk
              </span>
              <span className="hidden lg:inline text-slate-300" aria-hidden="true">/</span>
              <h1 className="font-display text-sm sm:text-base font-semibold text-slate-900 truncate">
                {TAB_META[activeTab].label}
              </h1>
            </div>

            {headerAction ? (
              <div className="shrink-0">{headerAction}</div>
            ) : (
              <span className="text-[11px] sm:text-xs text-slate-500 whitespace-nowrap shrink-0">
                India · INR (₹)
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-slate-200 bg-white">
          <div className="w-full max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center sm:items-center justify-between gap-1 text-center sm:text-left text-xs text-slate-500">
            <span>Local Farmer Market Information System · India</span>
            <span>Data saved locally in your browser · No account required</span>
          </div>
        </footer>
      </div>

      {/* Fixed Thumb-Zone Bottom Tab Bar on Mobile & Tablet (<1024px) */}
      <nav
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-4 h-14 pb-[env(safe-area-inset-bottom)]"
        aria-label="Mobile bottom navigation"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-1 min-h-[48px] transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#15803D] font-semibold'
                  : 'text-slate-600 hover:text-slate-900 font-medium'
              }`}
            >
              <span className={isActive ? 'text-[#15803D]' : 'text-slate-500'}>
                {item.icon}
              </span>
              <span className="text-[11px] leading-tight whitespace-nowrap truncate max-w-full">
                {item.shortLabel}
                {typeof item.count === 'number' && item.count > 0 ? ` (${item.count})` : ''}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
