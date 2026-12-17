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
  LIVE_MARKET: { label: 'Live Market Prices', shortLabel: 'Market Rates' },
  MSP_DIRECTORY: { label: 'MSP Directory (2026-27)', shortLabel: 'MSP Rates' },
  WATCHLIST: { label: 'Saved Watchlist', shortLabel: 'Watchlist' },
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
      label: 'MSP Directory',
      shortLabel: 'MSP',
      icon: <Scale className="w-4 h-4 shrink-0" />,
      count: 23,
    },
    {
      id: 'WATCHLIST',
      label: 'Saved Watchlist',
      shortLabel: 'Watchlist',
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
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col lg:flex-row">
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
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 contextual action on right */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
          <div className="h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-sm min-w-0">
              <button
                type="button"
                onClick={onBackToWelcome}
                aria-label="Back to welcome screen"
                className="lg:hidden inline-flex items-center shrink-0 cursor-pointer hover:opacity-85 transition-opacity"
              >
                <CropLogo className="w-8 h-8" />
              </button>
              <span className="lg:hidden text-slate-300" aria-hidden="true">/</span>
              <span className="hidden lg:inline text-slate-500 whitespace-nowrap shrink-0">
                India Market Desk
              </span>
              <span className="hidden lg:inline text-slate-300" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {TAB_META[activeTab].label}
              </h1>
            </div>

            {headerAction ? (
              <div className="shrink-0">{headerAction}</div>
            ) : (
              <span className="hidden sm:inline text-xs text-slate-500 whitespace-nowrap shrink-0">
                India · INR (₹)
              </span>
            )}
          </div>

          {/* Mobile compact tab strip (keeps total sticky height <= 96px, under 15% cap) */}
          <nav
            className="lg:hidden border-t border-slate-100 px-2 flex items-center justify-between overflow-x-auto"
            aria-label="Mobile navigation"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#15803D] text-[#15803D] font-semibold'
                      : 'border-transparent text-slate-600'
                  }`}
                >
                  {item.shortLabel}
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="font-mono text-[11px] tabular-nums text-slate-400">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>
        <div className="border-t border-slate-200 bg-white/80">
          <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 text-center text-xs text-slate-600">
            Made by{' '}
            <span className="font-semibold text-slate-800">
              Aditya Chitragar, Basanagouda Patil, Amogh Pratapure, Sujal Nadagaon
            </span>
          </div>
        </div>
        <footer className="border-t border-slate-200 bg-white">
          <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 text-xs text-slate-500">
            <span>Local Farmer Market Information System · India</span>
            <span>Data saved locally in your browser · No account required</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
