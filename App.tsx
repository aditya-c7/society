import React, { Suspense, lazy, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  HomeLocation,
  InterStateMarketResponse,
  MarketPriceFormData,
  MarketPriceResponse,
  SearchHistoryEntry,
  WatchlistItem,
  WorkspaceTab,
} from './types';
import { parseINRNumber } from './constants';
import {
  clearHomeLocation,
  clearSearchHistory,
  loadHomeLocation,
  loadSearchHistory,
  loadWatchlist,
  makeWatchlistId,
  saveHomeLocation,
  saveSearchHistory,
  saveWatchlist,
} from './services/storageService';
import {
  fetchIndianMandiPrice,
  fetchInterStateOpportunities,
} from './services/marketService';
import { WelcomeScreen } from './components/WelcomeScreen';
import { WorkspaceShell } from './components/WorkspaceShell';

const LiveMarketView = lazy(() =>
  import('./components/LiveMarketView').then((m) => ({ default: m.LiveMarketView })),
);
const MspDirectoryView = lazy(() =>
  import('./components/MspDirectoryView').then((m) => ({ default: m.MspDirectoryView })),
);
const WatchlistView = lazy(() =>
  import('./components/WatchlistView').then((m) => ({ default: m.WatchlistView })),
);
const HistoryView = lazy(() =>
  import('./components/HistoryView').then((m) => ({ default: m.HistoryView })),
);

const WorkspaceViewFallback: React.FC = () => (
  <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading view">
    <div className="space-y-2">
      <div className="h-6 w-56 bg-slate-200 rounded" />
      <div className="h-4 w-80 max-w-full bg-slate-100 rounded" />
    </div>
    <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
      <div className="h-10 w-full bg-slate-100 rounded" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-10 bg-slate-100 rounded" />
        <div className="h-10 bg-slate-100 rounded" />
      </div>
      <div className="h-11 w-44 bg-slate-200 rounded" />
    </div>
  </div>
);

const App: React.FC = () => {
  const [showWelcome, setShowWelcome] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('LIVE_MARKET');

  const [homeLocation, setHomeLocation] = useState<HomeLocation | null>(() =>
    loadHomeLocation(),
  );
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(() => loadWatchlist());
  const [history, setHistory] = useState<SearchHistoryEntry[]>(() =>
    loadSearchHistory(),
  );

  const [formData, setFormData] = useState<MarketPriceFormData>(() => {
    const savedHome = loadHomeLocation();
    return {
      state: savedHome?.state || '',
      district: savedHome?.district || '',
      cropName: '',
      quantity: '10',
      unit: 'Quintal',
      transportCost: '',
      marketDistance: '',
    };
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MarketPriceResponse | null>(null);

  const [interStateLoading, setInterStateLoading] = useState<boolean>(false);
  const [interStateError, setInterStateError] = useState<string | null>(null);
  const [interStateResult, setInterStateResult] =
    useState<InterStateMarketResponse | null>(null);

  const [refreshingWatchlistId, setRefreshingWatchlistId] = useState<string | null>(
    null,
  );

  const handleSaveHomeLocation = (loc: HomeLocation | null) => {
    if (!loc || !loc.state) {
      setHomeLocation(null);
      clearHomeLocation();
      return;
    }
    setHomeLocation(loc);
    saveHomeLocation(loc);
    if (!result) {
      setFormData((prev) => ({
        ...prev,
        state: loc.state,
        district: loc.district,
      }));
    }
  };

  const runLiveSearch = async (
    queryData: MarketPriceFormData,
    options?: { forceRefresh?: boolean },
  ) => {
    if (!queryData.state || !queryData.cropName.trim()) {
      setError('Please select an Indian State and enter a Crop Name.');
      return;
    }

    if (!homeLocation) {
      const autoLoc: HomeLocation = {
        state: queryData.state,
        district: queryData.district,
      };
      setHomeLocation(autoLoc);
      saveHomeLocation(autoLoc);
    }

    setError(null);
    setLoading(true);
    setInterStateResult(null);
    setInterStateError(null);

    try {
      const data = await fetchIndianMandiPrice(queryData, options);
      setResult(data);

      // Persist in local search history
      const entry: SearchHistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        query: { ...queryData },
        result: data,
        searchedAt: new Date().toISOString(),
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 15);
        saveSearchHistory(next);
        return next;
      });

      // Update matching watchlist entry if present
      const watchId = makeWatchlistId(
        queryData.cropName,
        queryData.state,
        queryData.district,
      );
      const avgNum =
        data.livePrice.averageNumeric ?? parseINRNumber(data.livePrice.average) ?? undefined;
      setWatchlist((prev) => {
        if (!prev.some((w) => w.id === watchId)) return prev;
        const next = prev.map((w) =>
          w.id === watchId
            ? {
                ...w,
                unit: queryData.unit,
                lastAverageNumeric: avgNum,
                lastAverageLabel: data.livePrice.average,
                lastTrend: data.livePrice.trend,
                lastCheckedAt: new Date().toISOString(),
              }
            : w,
        );
        saveWatchlist(next);
        return next;
      });
    } catch (e) {
      console.error(e);
      setError(
        e instanceof Error
          ? e.message
          : 'Failed to fetch live Indian market prices. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCheckInterState = async () => {
    if (interStateResult) return;
    setInterStateError(null);
    setInterStateLoading(true);
    try {
      const data = await fetchInterStateOpportunities(formData);
      setInterStateResult(data);
    } catch (e) {
      console.error(e);
      setInterStateError(
        e instanceof Error
          ? e.message
          : 'Could not fetch inter-state wholesale options. Try again.',
      );
    } finally {
      setInterStateLoading(false);
    }
  };

  const currentWatchlistId = useMemo(
    () => makeWatchlistId(formData.cropName, formData.state, formData.district),
    [formData.cropName, formData.state, formData.district],
  );

  const isSavedInWatchlist = useMemo(
    () => watchlist.some((w) => w.id === currentWatchlistId),
    [watchlist, currentWatchlistId],
  );

  const handleToggleWatchlist = () => {
    if (!formData.cropName.trim() || !formData.state) return;

    setWatchlist((prev) => {
      const exists = prev.some((w) => w.id === currentWatchlistId);
      let next: WatchlistItem[];
      if (exists) {
        next = prev.filter((w) => w.id !== currentWatchlistId);
      } else {
        const avgNum =
          result?.livePrice.averageNumeric ??
          parseINRNumber(result?.livePrice.average) ??
          undefined;
        const newItem: WatchlistItem = {
          id: currentWatchlistId,
          cropName: result?.summary.crop || formData.cropName.trim(),
          state: formData.state,
          district: formData.district,
          unit: formData.unit,
          lastAverageNumeric: avgNum,
          lastAverageLabel: result?.livePrice.average,
          lastTrend: result?.livePrice.trend,
          lastCheckedAt: result ? new Date().toISOString() : undefined,
        };
        next = [newItem, ...prev];
      }
      saveWatchlist(next);
      return next;
    });
  };

  const handleUpdateWatchlistTarget = (id: string, targetPrice: number | undefined) => {
    setWatchlist((prev) => {
      const next = prev.map((w) => (w.id === id ? { ...w, targetPrice } : w));
      saveWatchlist(next);
      return next;
    });
  };

  const handleRemoveWatchlistItem = (id: string) => {
    setWatchlist((prev) => {
      const next = prev.filter((w) => w.id !== id);
      saveWatchlist(next);
      return next;
    });
  };

  const handleRefreshWatchlistItem = async (item: WatchlistItem) => {
    const query: MarketPriceFormData = {
      state: item.state,
      district: item.district,
      cropName: item.cropName,
      quantity: '10',
      unit: item.unit,
      transportCost: '',
      marketDistance: '',
    };
    setFormData(query);
    setRefreshingWatchlistId(item.id);
    setActiveTab('LIVE_MARKET');
    await runLiveSearch(query, { forceRefresh: true });
    setRefreshingWatchlistId(null);
  };

  const handleCheckMandiFromMsp = (cropName: string) => {
    const nextForm: MarketPriceFormData = {
      state: formData.state || homeLocation?.state || '',
      district: formData.district || homeLocation?.district || '',
      cropName,
      quantity: formData.quantity || '10',
      unit: 'Quintal',
      transportCost: '',
      marketDistance: '',
    };
    setFormData(nextForm);
    setResult(null);
    setInterStateResult(null);
    setError(null);
    setActiveTab('LIVE_MARKET');

    if (nextForm.state) {
      void runLiveSearch(nextForm);
    }
  };

  const handleViewHistorySnapshot = (entry: SearchHistoryEntry) => {
    setFormData(entry.query);
    setResult(entry.result);
    setInterStateResult(null);
    setInterStateError(null);
    setError(null);
    setActiveTab('LIVE_MARKET');
  };

  const handleRefreshHistoryEntry = (entry: SearchHistoryEntry) => {
    setFormData(entry.query);
    setActiveTab('LIVE_MARKET');
    void runLiveSearch(entry.query, { forceRefresh: true });
  };

  const handleClearHistory = () => {
    clearSearchHistory();
    setHistory([]);
  };

  const handleResetResult = () => {
    setResult(null);
    setInterStateResult(null);
    setInterStateError(null);
    setError(null);
  };

  if (showWelcome) {
    return (
      <WelcomeScreen
        homeLocation={homeLocation}
        watchlistCount={watchlist.length}
        historyCount={history.length}
        onEnterWorkspace={(tab = 'LIVE_MARKET') => {
          setActiveTab(tab);
          setShowWelcome(false);
        }}
      />
    );
  }

  const headerAction =
    activeTab === 'LIVE_MARKET' && result ? (
      <button
        type="button"
        onClick={handleResetResult}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" />
        New Lookup
      </button>
    ) : undefined;

  return (
    <WorkspaceShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackToWelcome={() => setShowWelcome(true)}
      homeLocation={homeLocation}
      onSaveHomeLocation={handleSaveHomeLocation}
      watchlistCount={watchlist.length}
      historyCount={history.length}
      headerAction={headerAction}
    >
      <Suspense fallback={<WorkspaceViewFallback />}>
        {activeTab === 'LIVE_MARKET' && (
          <LiveMarketView
            formData={formData}
            onFormChange={setFormData}
            homeLocation={homeLocation}
            onSaveHomeLocation={handleSaveHomeLocation}
            loading={loading}
            error={error}
            onDismissError={() => setError(null)}
            result={result}
            onSearch={() => void runLiveSearch(formData)}
            onRefresh={() => void runLiveSearch(formData, { forceRefresh: true })}
            onResetResult={handleResetResult}
            isSavedInWatchlist={isSavedInWatchlist}
            onToggleWatchlist={handleToggleWatchlist}
            interStateLoading={interStateLoading}
            interStateError={interStateError}
            interStateResult={interStateResult}
            onCheckInterState={() => void handleCheckInterState()}
          />
        )}

        {activeTab === 'MSP_DIRECTORY' && (
          <MspDirectoryView onCheckMandiForCrop={handleCheckMandiFromMsp} />
        )}

        {activeTab === 'WATCHLIST' && (
          <WatchlistView
            items={watchlist}
            refreshingId={refreshingWatchlistId}
            onRefreshItem={(item) => void handleRefreshWatchlistItem(item)}
            onUpdateTargetPrice={handleUpdateWatchlistTarget}
            onRemoveItem={handleRemoveWatchlistItem}
            onGoToLiveMarket={() => {
              handleResetResult();
              setActiveTab('LIVE_MARKET');
            }}
          />
        )}

        {activeTab === 'HISTORY' && (
          <HistoryView
            entries={history}
            onViewSnapshot={handleViewHistorySnapshot}
            onRefreshEntry={handleRefreshHistoryEntry}
            onClearHistory={handleClearHistory}
            onGoToLiveMarket={() => {
              handleResetResult();
              setActiveTab('LIVE_MARKET');
            }}
          />
        )}
      </Suspense>
    </WorkspaceShell>
  );
};

export default App;