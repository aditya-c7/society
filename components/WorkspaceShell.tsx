import React, { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  Scale,
  Bookmark,
  Clock,
  MapPin,
  ArrowLeft,
  X,
  Download,
  WifiOff,
} from 'lucide-react';
import { HomeLocation, WorkspaceTab } from '../types';
import { INDIAN_LOCATIONS, OFFICIAL_MSP_DATA } from '../constants';
import { CropLogo } from './CropLogo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    install,
  };
}

interface WorkspaceShellProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onBackToWelcome: () => void;
  homeLocation: HomeLocation | null;
  onSaveHomeLocation: (loc: HomeLocation | null) => void;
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
  onSaveHomeLocation,
  watchlistCount,
  historyCount,
  headerAction,
  children,
}) => {
  const [homeModalOpen, setHomeModalOpen] = useState(false);
  const [iosInstallModalOpen, setIosInstallModalOpen] = useState(false);
  const [draftState, setDraftState] = useState(homeLocation?.state || '');
  const [draftDistrict, setDraftDistrict] = useState(homeLocation?.district || '');

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const showInstallTrigger = !isInstalled && (isInstallable || isIOS);

  const states = useMemo(() => Object.keys(INDIAN_LOCATIONS).sort(), []);
  const districts = useMemo(() => {
    if (!draftState || !INDIAN_LOCATIONS[draftState]) return [];
    return [...INDIAN_LOCATIONS[draftState]].sort();
  }, [draftState]);

  const openHomeModal = () => {
    setDraftState(homeLocation?.state || '');
    setDraftDistrict(homeLocation?.district || '');
    setHomeModalOpen(true);
  };

  useEffect(() => {
    if (!homeModalOpen && !iosInstallModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHomeModalOpen(false);
        setIosInstallModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [homeModalOpen, iosInstallModalOpen]);

  const handleSaveDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftState) return;
    onSaveHomeLocation({ state: draftState, district: draftDistrict });
    setHomeModalOpen(false);
  };

  const handleClearHome = () => {
    onSaveHomeLocation(null);
    setDraftState('');
    setDraftDistrict('');
    setHomeModalOpen(false);
  };

  const handleInstallClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setIosInstallModalOpen(true);
    }
  };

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

  const homeLabel = homeLocation
    ? `${homeLocation.district ? `${homeLocation.district}, ` : ''}${homeLocation.state}`
    : 'Not set yet';

  const compactHomeLabel = homeLocation
    ? homeLocation.district || homeLocation.state
    : 'Set Home District';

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
          <button
            type="button"
            onClick={openHomeModal}
            className="w-full text-left p-2 -mx-2 rounded-md hover:bg-slate-50 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-700 font-medium mb-0.5">
              <span className="flex items-center gap-1.5">
                <MapPin className={`w-3.5 h-3.5 shrink-0 ${homeLocation ? 'text-[#15803D]' : 'text-slate-400'}`} />
                <span>Home District</span>
              </span>
              <span className="text-[11px] font-semibold text-[#15803D] group-hover:underline">
                {homeLocation ? 'Change' : 'Set'}
              </span>
            </div>
            <p className={`pl-5 text-xs truncate ${homeLocation ? 'text-slate-700 font-medium' : 'text-slate-500'}`}>
              {homeLabel}
            </p>
          </button>

          {showInstallTrigger && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#15803D] bg-[#15803D]/10 hover:bg-[#15803D]/15 border border-[#15803D]/25 rounded-md transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Install App</span>
            </button>
          )}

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
          <div className="h-12 lg:h-14 px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3">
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
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {showInstallTrigger && (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[34px] text-xs font-semibold text-[#15803D] bg-[#15803D]/10 hover:bg-[#15803D]/15 border border-[#15803D]/25 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Install Farmer Market App"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Install</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={openHomeModal}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 max-w-[140px] sm:max-w-[240px] cursor-pointer"
                  title="Set or change your Home District"
                >
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${homeLocation ? 'text-[#15803D]' : 'text-slate-400'}`} />
                  <span className="truncate">{compactHomeLabel}</span>
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-3.5 sm:px-6 lg:px-8 py-5 sm:py-8">
          {!isOnline && (
            <div
              role="status"
              className="mb-4 flex items-center gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
            >
              <WifiOff className="w-4 h-4 shrink-0 text-[#B45309]" />
              <span>
                Offline Mode · Showing saved local prices, history, and Govt MSP guide.
              </span>
            </div>
          )}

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

      {/* Interactive Home District Picker Modal / Bottom Sheet */}
      {homeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="home-district-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHomeModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-2xl sm:rounded-lg border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="home-district-dialog-title"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  Set Home District
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Used automatically when checking crops from the MSP Guide or opening the Market Desk.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHomeModalOpen(false)}
                aria-label="Close home district picker"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDraft} className="space-y-4">
              <div>
                <label
                  htmlFor="modal-state-select"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  State or Union Territory
                </label>
                <select
                  id="modal-state-select"
                  value={draftState}
                  onChange={(e) => {
                    setDraftState(e.target.value);
                    setDraftDistrict('');
                  }}
                  required
                  className="w-full h-11 px-3.5 bg-white border border-slate-300 rounded-md text-base sm:text-sm text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15 cursor-pointer"
                >
                  <option value="">Select Indian State</option>
                  {states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="modal-district-select"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  District / Market Region
                </label>
                <select
                  id="modal-district-select"
                  value={draftDistrict}
                  onChange={(e) => setDraftDistrict(e.target.value)}
                  disabled={!draftState}
                  className={`w-full h-11 px-3.5 border rounded-md text-base sm:text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15 ${
                    !draftState
                      ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-white border-slate-300 text-slate-900 cursor-pointer'
                  }`}
                >
                  <option value="">
                    {!draftState ? 'Select state first' : 'All / Major District Markets'}
                  </option>
                  {districts.map((dist) => (
                    <option key={dist} value={dist}>
                      {dist}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 pt-2">
                {homeLocation ? (
                  <button
                    type="button"
                    onClick={handleClearHome}
                    className="w-full sm:w-auto min-h-[42px] px-4 py-2 text-xs font-medium text-[#B91C1C] bg-white border border-red-200 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                  >
                    Clear Saved District
                  </button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setHomeModalOpen(false)}
                    className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 rounded-md transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!draftState}
                    className="flex-1 sm:flex-initial min-h-[42px] px-5 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 rounded-md transition-colors cursor-pointer"
                  >
                    Save Home District
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* iOS Safari Add-to-Home-Screen Instructions Modal */}
      {iosInstallModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIosInstallModalOpen(false);
          }}
        >
          <div className="w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-lg border border-slate-200 shadow-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2
                id="ios-install-title"
                className="font-display text-base font-semibold text-slate-900"
              >
                Install on iPhone / iPad
              </h2>
              <button
                type="button"
                onClick={() => setIosInstallModalOpen(false)}
                aria-label="Close install instructions"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="text-sm text-slate-600 space-y-2 leading-relaxed list-decimal list-inside">
              <li>
                Tap the <strong className="font-semibold text-slate-900">Share</strong> button in Safari&apos;s toolbar.
              </li>
              <li>
                Scroll down and tap <strong className="font-semibold text-slate-900">Add to Home Screen</strong>.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setIosInstallModalOpen(false)}
              className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
