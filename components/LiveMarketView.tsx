import React, { Suspense, lazy, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Minus,
  RefreshCw,
  Search,
  Truck,
} from 'lucide-react';
import {
  convertToPerQuintal,
  findMspForCrop,
  formatINR,
  INDIAN_CROP_PRESETS,
  parseINRNumber,
  resolveIndianCropName,
  searchIndianCrops,
} from '../constants';
import {
  HomeLocation,
  IndianWeightUnit,
  InterStateMarketResponse,
  MarketPriceFormData,
  MarketPriceResponse,
} from '../types';
import { LocationSelector } from './LocationSelector';

const PriceTrendChart = lazy(() =>
  import('./PriceTrendChart').then((m) => ({ default: m.PriceTrendChart })),
);
const NetProfitCalculator = lazy(() =>
  import('./NetProfitCalculator').then((m) => ({ default: m.NetProfitCalculator })),
);

const LazyCardSkeleton: React.FC<{ heightClass?: string }> = ({ heightClass = 'h-48' }) => (
  <div className={`bg-white border border-slate-200 rounded-lg p-4 sm:p-6 ${heightClass} animate-pulse`}>
    <div className="h-4 w-44 bg-slate-200 rounded mb-4" />
    <div className="h-24 w-full bg-slate-100 rounded" />
  </div>
);

interface LiveMarketViewProps {
  formData: MarketPriceFormData;
  onFormChange: (updater: (prev: MarketPriceFormData) => MarketPriceFormData) => void;
  homeLocation: HomeLocation | null;
  onSaveHomeLocation: (loc: HomeLocation) => void;
  loading: boolean;
  error: string | null;
  onDismissError: () => void;
  result: MarketPriceResponse | null;
  onSearch: () => void;
  onRefresh: () => void;
  onResetResult: () => void;
  isSavedInWatchlist: boolean;
  onToggleWatchlist: () => void;
  interStateLoading: boolean;
  interStateError: string | null;
  interStateResult: InterStateMarketResponse | null;
  onCheckInterState: () => void;
}

export const LiveMarketView: React.FC<LiveMarketViewProps> = ({
  formData,
  onFormChange,
  homeLocation,
  onSaveHomeLocation,
  loading,
  error,
  onDismissError,
  result,
  onSearch,
  onRefresh,
  onResetResult,
  isSavedInWatchlist,
  onToggleWatchlist,
  interStateLoading,
  interStateError,
  interStateResult,
  onCheckInterState,
}) => {
  const [selectedPresetCat, setSelectedPresetCat] = useState<string>(
    INDIAN_CROP_PRESETS[0].category,
  );
  const [calcRateOverride, setCalcRateOverride] = useState<{
    rate: number;
    mandiName: string;
  } | null>(null);
  const [cropSuggestionsOpen, setCropSuggestionsOpen] = useState(false);

  const activeCategoryCrops = useMemo(() => {
    return (
      INDIAN_CROP_PRESETS.find((g) => g.category === selectedPresetCat)?.crops || []
    );
  }, [selectedPresetCat]);

  const cropSuggestions = useMemo(() => {
    if (!formData.cropName.trim()) return [];
    return searchIndianCrops(formData.cropName, 6);
  }, [formData.cropName]);

  const resolvedCropInfo = useMemo(() => {
    return resolveIndianCropName(formData.cropName);
  }, [formData.cropName]);

  const resultUnit: IndianWeightUnit = result?.summary?.unit || formData.unit || 'Quintal';

  const matchedMsp = useMemo(() => {
    const name = result?.summary?.crop || formData.cropName;
    return findMspForCrop(name);
  }, [result?.summary?.crop, formData.cropName]);

  const averageNumeric = useMemo(() => {
    if (!result) return 0;
    return (
      result.livePrice.averageNumeric ??
      parseINRNumber(result.livePrice.average) ??
      0
    );
  }, [result]);

  const mspComparison = useMemo(() => {
    if (!matchedMsp || !averageNumeric) return null;
    const perQuintal = convertToPerQuintal(averageNumeric, resultUnit);
    const diff = perQuintal - matchedMsp.mspCurrent;
    const pct = (diff / matchedMsp.mspCurrent) * 100;
    return {
      record: matchedMsp,
      perQuintal,
      diff,
      pct,
      isAbove: diff >= 0,
    };
  }, [matchedMsp, averageNumeric, resultUnit]);

  const mspPerActiveUnit = useMemo(() => {
    if (!matchedMsp) return null;
    if (resultUnit === 'Kg') return matchedMsp.mspCurrent / 100;
    if (resultUnit === 'Ton') return matchedMsp.mspCurrent * 10;
    return matchedMsp.mspCurrent;
  }, [matchedMsp, resultUnit]);

  const initialTransportNumeric = useMemo(() => {
    if (formData.transportCost && Number(formData.transportCost) > 0) {
      return Number(formData.transportCost);
    }
    return (
      result?.netProfit?.estimatedTransportNumeric ??
      parseINRNumber(result?.netProfit?.estimatedTransport) ??
      0
    );
  }, [formData.transportCost, result]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCalcRateOverride(null);
    onSearch();
  };

  if (loading) {
    return (
      <div className="space-y-5 sm:space-y-6" aria-busy="true" aria-label="Fetching live market prices">
        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6 space-y-4 animate-pulse">
          <div className="h-4 w-40 bg-slate-200 rounded" />
          <div className="h-8 w-56 bg-slate-200 rounded" />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
            <div className="h-12 bg-slate-100 rounded" />
            <div className="h-12 bg-slate-100 rounded" />
            <div className="col-span-2 md:col-span-1 h-12 bg-slate-100 rounded" />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6 h-56 sm:h-64 animate-pulse">
          <div className="h-4 w-40 bg-slate-200 rounded mb-6" />
          <div className="h-36 w-full bg-slate-100 rounded" />
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6 space-y-3 animate-pulse">
          <div className="h-4 w-48 bg-slate-200 rounded mb-4" />
          <div className="h-10 w-full bg-slate-100 rounded" />
          <div className="h-10 w-full bg-slate-100 rounded" />
          <div className="h-10 w-full bg-slate-100 rounded" />
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
            Check Live Indian APMC Market Prices
          </h2>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            Select your state, district, and crop (in English or local names like Pyaaz, Gehu, Kapas) to compare live market rates, official 2026-27 MSP, and net take-home profit.
          </p>
        </div>

        <form
          onSubmit={handleFormSubmit}
          className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6 space-y-5 sm:space-y-6"
        >
          {/* Step 1: Location */}
          <LocationSelector
            state={formData.state}
            district={formData.district}
            homeLocation={homeLocation}
            onStateChange={(val) => onFormChange((prev) => ({ ...prev, state: val }))}
            onDistrictChange={(val) => onFormChange((prev) => ({ ...prev, district: val }))}
            onSaveHomeLocation={onSaveHomeLocation}
          />

          <hr className="border-slate-200" />

          {/* Step 2: Crop & Quantity */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span className="text-sm font-semibold text-slate-900">
                Crop &amp; Quantity
              </span>
              <div className="flex flex-wrap gap-1.5 sm:inline-flex sm:items-center sm:p-1 sm:bg-slate-100 sm:rounded-md">
                {INDIAN_CROP_PRESETS.map((group) => (
                  <button
                    key={group.category}
                    type="button"
                    onClick={() => setSelectedPresetCat(group.category)}
                    className={`px-3 py-1.5 sm:px-2.5 sm:py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedPresetCat === group.category
                        ? 'bg-slate-900 text-white sm:bg-white sm:text-slate-900 sm:shadow-xs font-semibold'
                        : 'bg-slate-100 text-slate-600 sm:bg-transparent hover:text-slate-900'
                    }`}
                  >
                    {group.category}
                  </button>
                ))}
              </div>
            </div>

            {/* Quick Indian Crop Presets */}
            <div className="flex flex-wrap gap-2">
              {activeCategoryCrops.map((crop) => {
                const selected = formData.cropName.toLowerCase() === crop.toLowerCase();
                return (
                  <button
                    key={crop}
                    type="button"
                    onClick={() => onFormChange((prev) => ({ ...prev, cropName: crop }))}
                    className={`px-3 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:text-slate-900'
                    }`}
                  >
                    {crop}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-12 gap-3.5 sm:gap-4 pt-1">
              <div className="col-span-2 sm:col-span-6">
                <label
                  htmlFor="crop-name-input"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  Crop Name (English or Local Name)
                </label>
                <div className="relative">
                  <input
                    id="crop-name-input"
                    type="text"
                    autoComplete="off"
                    value={formData.cropName}
                    onFocus={() => setCropSuggestionsOpen(true)}
                    onBlur={() => window.setTimeout(() => setCropSuggestionsOpen(false), 150)}
                    onChange={(e) => {
                      onFormChange((prev) => ({ ...prev, cropName: e.target.value }));
                      setCropSuggestionsOpen(true);
                    }}
                    placeholder="e.g. Pyaaz, Kanda, Gehu, Kapas, Wheat"
                    className="w-full h-11 px-3.5 bg-white border border-slate-300 rounded-md text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                  />
                  {cropSuggestionsOpen && cropSuggestions.length > 0 && (
                    <div
                      role="listbox"
                      aria-label="Matching Indian crops"
                      className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100"
                    >
                      {cropSuggestions.map(({ entry, matchedAlias }) => (
                        <button
                          key={entry.canonical}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onFormChange((prev) => ({ ...prev, cropName: entry.canonical }));
                            setCropSuggestionsOpen(false);
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 transition-colors flex items-baseline justify-between gap-3 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <span className="text-sm font-medium text-slate-900">
                              {entry.canonical}
                            </span>
                            {matchedAlias && (
                              <span className="ml-1.5 text-xs font-semibold text-[#15803D]">
                                ({matchedAlias})
                              </span>
                            )}
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {entry.localNames.slice(0, 6).join(', ')}
                            </p>
                          </div>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {entry.category}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {resolvedCropInfo.matchedLocal && (
                  <p className="mt-1.5 text-xs text-slate-600">
                    Recognized as{' '}
                    <strong className="font-semibold text-slate-900">
                      {resolvedCropInfo.canonical}
                    </strong>{' '}
                    ({resolvedCropInfo.matchedLocal})
                  </p>
                )}
                {matchedMsp && (
                  <p className="mt-1 text-xs text-[#15803D] font-mono tabular-nums">
                    Official Govt {matchedMsp.priceType === 'FRP' ? 'FRP' : 'MSP'}: {formatINR(matchedMsp.mspCurrent)}/Quintal
                  </p>
                )}
              </div>

              <div className="col-span-1 sm:col-span-3">
                <label
                  htmlFor="quantity-input"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  Quantity
                </label>
                <input
                  id="quantity-input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={formData.quantity}
                  onChange={(e) =>
                    onFormChange((prev) => ({ ...prev, quantity: e.target.value }))
                  }
                  placeholder="10"
                  className="w-full h-11 px-3.5 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
              </div>

              <div className="col-span-1 sm:col-span-3">
                <label
                  htmlFor="unit-select"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  Unit
                </label>
                <select
                  id="unit-select"
                  value={formData.unit}
                  onChange={(e) =>
                    onFormChange((prev) => ({
                      ...prev,
                      unit: e.target.value as IndianWeightUnit,
                    }))
                  }
                  className="w-full h-11 px-3 bg-white border border-slate-300 rounded-md text-base sm:text-sm text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15 cursor-pointer"
                >
                  <option value="Quintal">Quintal (100 kg)</option>
                  <option value="Kg">Kilogram (Kg)</option>
                  <option value="Ton">Metric Ton (10 q)</option>
                </select>
              </div>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Step 3: Optional Transport */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-0.5 sm:gap-2">
              <span className="text-sm font-semibold text-slate-900">
                Transport Details
              </span>
              <span className="text-xs text-slate-500">
                Optional, leave blank for district estimate
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <label
                  htmlFor="transport-cost-input"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  Estimated Freight Cost (₹)
                </label>
                <input
                  id="transport-cost-input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={formData.transportCost}
                  onChange={(e) =>
                    onFormChange((prev) => ({ ...prev, transportCost: e.target.value }))
                  }
                  placeholder="e.g. 1200"
                  className="w-full h-11 px-3.5 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="distance-input"
                  className="block text-xs font-medium text-slate-600 mb-1.5"
                >
                  Distance to Market (km)
                </label>
                <input
                  id="distance-input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={formData.marketDistance}
                  onChange={(e) =>
                    onFormChange((prev) => ({ ...prev, marketDistance: e.target.value }))
                  }
                  placeholder="e.g. 25"
                  className="w-full h-11 px-3.5 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-[#B91C1C] px-4 py-3 rounded-md text-sm flex items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={onDismissError}
                className="text-xs font-semibold underline cursor-pointer shrink-0 py-1"
              >
                Dismiss
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 pt-2">
            <p className="text-xs text-slate-500 leading-relaxed">
              Searches live APMC market prices and compares with official Government MSP.
            </p>
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
            >
              <Search className="w-4 h-4" />
              Check Live Market Price
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Results View
  const isOffSeason = result.availability?.status === 'Off-Season';
  const trendColor =
    result.livePrice.trend === 'Rising'
      ? 'text-[#15803D]'
      : result.livePrice.trend === 'Falling'
        ? 'text-[#B91C1C]'
        : result.livePrice.trend === 'Off-Season'
          ? 'text-[#B45309]'
          : 'text-slate-600';

  const recColor =
    result.recommendation.action === 'Sell Now'
      ? 'text-[#15803D]'
      : result.recommendation.action === 'Wait'
        ? 'text-[#B45309]'
        : 'text-slate-900';

  const fetchedLabel = result.summary.fetchedAt
    ? new Date(result.summary.fetchedAt).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Just now';

  return (
    <div className="space-y-5 sm:space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-[#B91C1C] px-4 py-3 rounded-md text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={onDismissError}
            className="text-xs font-semibold underline cursor-pointer shrink-0 py-1"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Off-Season or Indicative Data Notice */}
      {isOffSeason && result.availability && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 sm:px-5 py-3.5 sm:py-4 text-sm text-amber-950">
          <div className="font-display font-semibold text-[#B45309]">
            Off-Season in India Right Now · Peak APMC Window: {result.availability.peakMonths}
          </div>
          <p className="mt-1 text-slate-700 leading-relaxed">
            {result.availability.note}
          </p>
        </div>
      )}

      {!isOffSeason && result.availability?.status === 'Limited / Cold Storage' && (
        <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 sm:px-5 py-3.5 text-xs text-slate-700 leading-relaxed">
          <strong className="font-semibold text-slate-900">
            Off-Peak / Cold-Storage Supply ({result.availability.peakMonths}):
          </strong>{' '}
          {result.availability.note}
        </div>
      )}

      {/* Headline Rate Card */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-4 sm:pb-5 border-b border-slate-200">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1.5">
              <span>{result.summary.location}</span>
              <span aria-hidden="true">·</span>
              <span>Per {resultUnit}</span>
              <span aria-hidden="true">·</span>
              <span>Updated {fetchedLabel}{result.summary.cachedAt ? ' (Cached)' : ''}</span>
              {result.dataQuality?.sources && result.dataQuality.sources.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Sources: {result.dataQuality.sources.join(', ')}</span>
                </>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900">
              {result.summary.crop}
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full md:w-auto shrink-0">
            <button
              type="button"
              onClick={onToggleWatchlist}
              className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 sm:py-2 min-h-[40px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                isSavedInWatchlist
                  ? 'bg-[#15803D]/10 border-[#15803D]/30 text-[#15803D]'
                  : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400 hover:text-slate-900'
              }`}
            >
              {isSavedInWatchlist ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Saved</span>
                  <span className="hidden sm:inline">in Watchlist</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5 shrink-0" />
                  <span>Save</span>
                  <span className="hidden sm:inline">to Watchlist</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setCalcRateOverride(null);
                onRefresh();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2.5 sm:py-2 min-h-[40px] text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              Refresh
            </button>
          </div>
        </div>

        {/* Key Numeric Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-4 sm:gap-6 pt-4 sm:pt-5">
          <div className="col-span-2 md:col-span-1 pb-3 border-b border-slate-100 md:pb-0 md:border-b-0">
            <p className="text-xs text-slate-500 mb-1">
              {isOffSeason ? 'Off-Season Reference Rate' : 'Modal / Average Rate'}
            </p>
            <p className="font-mono text-3xl font-semibold tabular-nums text-slate-900">
              {result.livePrice.average}
            </p>
            <p className={`inline-flex items-center gap-1 text-xs font-semibold mt-1 ${trendColor}`}>
              {result.livePrice.trend === 'Rising' ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : result.livePrice.trend === 'Falling' ? (
                <ArrowDownRight className="w-3.5 h-3.5" />
              ) : (
                <Minus className="w-3.5 h-3.5" />
              )}
              {result.livePrice.trend === 'Off-Season'
                ? 'Off-Season (No Active Trend)'
                : `${result.livePrice.trend} Trend`}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">Minimum Rate</p>
            <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-800">
              {result.livePrice.min}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">Lower grade / arrival</p>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">Maximum Rate</p>
            <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-800">
              {result.livePrice.max}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">FAQ / Grade A lot</p>
          </div>

          <div className="col-span-2 md:col-span-1 pt-3 border-t border-slate-100 md:pt-0 md:border-t-0">
            <p className="text-xs text-slate-500 mb-1">
              {matchedMsp?.priceType === 'FRP' ? 'Official Govt FRP' : 'Official Govt MSP'}
            </p>
            {mspComparison ? (
              <>
                <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-900">
                  {formatINR(mspComparison.record.mspCurrent)}/q
                </p>
                <p
                  className={`text-xs font-mono font-semibold tabular-nums mt-0.5 ${
                    mspComparison.isAbove ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {mspComparison.isAbove ? '+' : ''}
                  {formatINR(Math.round(mspComparison.diff))} (
                  {mspComparison.isAbove ? '+' : ''}
                  {mspComparison.pct.toFixed(1)}%) vs {matchedMsp?.priceType === 'FRP' ? 'FRP' : 'MSP'}
                </p>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-slate-700 mt-1">
                  Not MSP-covered
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Market-determined rate
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Price Trend Chart with MSP Reference Line */}
      {result.priceTrend && (
        <Suspense fallback={<LazyCardSkeleton heightClass="h-56 sm:h-64" />}>
          <PriceTrendChart
            trends={result.priceTrend}
            unit={resultUnit}
            mspPerUnit={mspPerActiveUnit}
            mspLabel={
              matchedMsp && mspPerActiveUnit
                ? `Official MSP ${formatINR(Math.round(mspPerActiveUnit))}/${resultUnit}`
                : undefined
            }
            trendUnavailableReason={result.dataQuality?.trendUnavailableReason}
            sources={result.dataQuality?.sources}
            groundedWithWebSearch={result.dataQuality?.groundedWithWebSearch}
          />
        </Suspense>
      )}

      {/* Nearby APMC Market Comparison */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Nearby APMC Market Comparison
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            Compare local rates and distance. Tap any market to load its rate into the profit calculator below.
          </p>
        </div>

        {/* Mobile Stacked List */}
        <div className="md:hidden divide-y divide-slate-100">
          {(result.marketComparison || []).map((market, idx) => {
            const parsedRate = market.numericPrice ?? parseINRNumber(market.price);
            const isSelectedInCalc = calcRateOverride?.mandiName === market.name;
            return (
              <div
                key={`${market.name}-${idx}`}
                className={`p-4 space-y-2 ${
                  market.isBest ? 'bg-[#15803D]/[0.04]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900">
                      {market.name}
                    </div>
                    {market.isBest && (
                      <div className="text-xs font-semibold text-[#15803D] mt-0.5">
                        Recommended Best Net Return
                      </div>
                    )}
                  </div>
                  <div className="font-mono text-base font-bold tabular-nums text-slate-900 whitespace-nowrap shrink-0">
                    {market.price}
                  </div>
                </div>

                {market.note && (
                  <p className="text-xs text-slate-600 leading-relaxed">{market.note}</p>
                )}

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    Distance: {market.distance}
                  </span>

                  {parsedRate ? (
                    <button
                      type="button"
                      onClick={() =>
                        setCalcRateOverride({ rate: parsedRate, mandiName: market.name })
                      }
                      className={`px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        isSelectedInCalc
                          ? 'bg-[#15803D] text-white border-[#15803D]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                      }`}
                    >
                      {isSelectedInCalc ? 'Loaded in Calculator' : 'Use rate'}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-6">APMC / Market</th>
                <th className="py-3 px-4">Assessment</th>
                <th className="py-3 px-4 text-right">Distance</th>
                <th className="py-3 px-4 text-right">Rate (₹)</th>
                <th className="py-3 px-6 text-right">Calculator</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {(result.marketComparison || []).map((market, idx) => {
                const parsedRate = market.numericPrice ?? parseINRNumber(market.price);
                const isSelectedInCalc = calcRateOverride?.mandiName === market.name;
                return (
                  <tr
                    key={`${market.name}-${idx}`}
                    className={`transition-colors ${
                      market.isBest ? 'bg-[#15803D]/[0.04]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      <div>{market.name}</div>
                      {market.isBest && (
                        <div className="text-xs font-semibold text-[#15803D] mt-0.5">
                          Recommended Best Net Return
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{market.note}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {market.distance}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {market.price}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      {parsedRate ? (
                        <button
                          type="button"
                          onClick={() =>
                            setCalcRateOverride({ rate: parsedRate, mandiName: market.name })
                          }
                          className={`text-xs font-semibold transition-colors cursor-pointer ${
                            isSelectedInCalc
                              ? 'text-[#15803D]'
                              : 'text-slate-600 hover:text-slate-900 underline underline-offset-2'
                          }`}
                        >
                          {isSelectedInCalc ? 'Loaded' : 'Use rate'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Net Profit Calculator */}
      <Suspense fallback={<LazyCardSkeleton heightClass="h-52" />}>
        <NetProfitCalculator
          cropName={result.summary.crop}
          unit={resultUnit}
          initialQuantity={Number(formData.quantity) || 10}
          initialRate={calcRateOverride?.rate ?? averageNumeric}
          initialTransport={initialTransportNumeric}
          initialFeePercent={result.netProfit?.estimatedFeePercent ?? 3}
          selectedMandiLabel={calcRateOverride?.mandiName}
          summaryNote={result.netProfit?.message}
        />
      </Suspense>

      {/* Selling, Seasonal & Storage Guidance */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">
              Selling Recommendation
            </p>
            <h2 className={`font-display text-xl font-semibold mb-2 ${recColor}`}>
              {result.recommendation.action}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {result.recommendation.reason}
            </p>
            {result.recommendation.batchAdvice && (
              <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                <strong className="font-semibold text-slate-800">Lot &amp; Batch Strategy:</strong>{' '}
                {result.recommendation.batchAdvice}
              </p>
            )}
          </div>

          <div className="border-t md:border-t-0 md:border-l border-slate-200 pt-5 md:pt-0 md:pl-6 space-y-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                Storage &amp; Grading Advisory
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {result.recommendation.storageAdvice ||
                  'Clean and grade lots by size and moisture before auction to qualify for FAQ / Grade A bidding.'}
              </p>
              {result.recommendation.shelfLife && (
                <p className="text-xs text-slate-500 mt-1.5">
                  Typical shelf life:{' '}
                  <strong className="font-medium text-slate-700">
                    {result.recommendation.shelfLife}
                  </strong>
                </p>
              )}
            </div>

            {result.seasonalInsight && (
              <div className="pt-3 border-t border-slate-100">
                <h3 className="font-display text-sm font-semibold text-slate-900 mb-1">
                  Seasonal Arrival Context
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {result.seasonalInsight}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Inter-State Terminal Markets Section */}
      <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Inter-State Wholesale &amp; Terminal Markets
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
              Compare your district APMC against major terminal markets in other Indian states.
            </p>
          </div>

          {!interStateResult && (
            <button
              type="button"
              onClick={onCheckInterState}
              disabled={interStateLoading}
              className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 hover:border-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Truck className="w-4 h-4 text-slate-600" />
              {interStateLoading ? 'Checking Inter-State Rates...' : 'Find Inter-State Buyers'}
            </button>
          )}
        </div>

        {interStateLoading && (
          <div className="mt-5 pt-5 border-t border-slate-100 space-y-3 animate-pulse">
            <div className="h-4 w-56 bg-slate-200 rounded" />
            <div className="h-10 w-full bg-slate-100 rounded" />
            <div className="h-10 w-full bg-slate-100 rounded" />
          </div>
        )}

        {interStateError && !interStateLoading && (
          <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-sm text-[#B91C1C]">
            <span>{interStateError}</span>
            <button
              type="button"
              onClick={onCheckInterState}
              className="text-xs font-semibold underline cursor-pointer py-1"
            >
              Try Again
            </button>
          </div>
        )}

        {interStateResult && !interStateLoading && (
          <div className="mt-5 pt-5 border-t border-slate-200 space-y-4 sm:space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <p
                  className={`text-sm font-semibold ${
                    interStateResult.isExportSuitable ? 'text-[#15803D]' : 'text-[#B45309]'
                  }`}
                >
                  {interStateResult.isExportSuitable
                    ? 'Suitable for Inter-State Sale'
                    : 'Local District Sale Recommended'}
                </p>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {interStateResult.suitabilityReason}
                </p>
              </div>
              <div className="text-xs font-mono text-slate-600 shrink-0">
                Verdict:{' '}
                <strong className="font-semibold text-slate-900">
                  {interStateResult.comparison?.recommendation || 'Local'}
                </strong>
              </div>
            </div>

            {interStateResult.options && interStateResult.options.length > 0 && (
              <>
                {/* Mobile Stacked List */}
                <div className="md:hidden border border-slate-200 rounded-md divide-y divide-slate-100">
                  {interStateResult.options.map((opt, idx) => (
                    <div key={idx} className="p-3.5 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="font-medium text-sm text-slate-900">
                          {opt.destination}
                        </div>
                        <div className="font-mono text-sm font-semibold tabular-nums text-[#15803D] whitespace-nowrap shrink-0">
                          {opt.priceRange}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                        <span>{opt.buyerType}</span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {opt.distance}
                        </span>
                      </div>
                      {opt.transportNote && (
                        <p className="text-xs text-slate-500">{opt.transportNote}</p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                        <th className="py-2.5 px-4">Destination Hub</th>
                        <th className="py-2.5 px-4">Buyer Type</th>
                        <th className="py-2.5 px-4 text-right">Distance</th>
                        <th className="py-2.5 px-4 text-right">Price Range</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {interStateResult.options.map((opt, idx) => (
                        <tr key={idx}>
                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">{opt.destination}</div>
                            <div className="text-xs text-slate-500 mt-0.5">{opt.transportNote}</div>
                          </td>
                          <td className="py-3 px-4 text-slate-600">{opt.buyerType}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                            {opt.distance}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#15803D] whitespace-nowrap">
                            {opt.priceRange}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {interStateResult.comparison?.analysis && (
              <div className="bg-slate-50 border border-slate-200 rounded-md px-4 py-3 text-sm text-slate-700 leading-relaxed">
                <span className="font-semibold text-slate-900">Quick Take:</span>{' '}
                {interStateResult.comparison.analysis}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Bottom Action */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            setCalcRateOverride(null);
            onResetResult();
          }}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-500 rounded-md transition-colors cursor-pointer"
        >
          Check Another Crop
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
