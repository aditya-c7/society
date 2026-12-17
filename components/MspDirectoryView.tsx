import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpDown, Download, Search, X } from 'lucide-react';
import { formatINR, INDIAN_CROP_DIRECTORY, OFFICIAL_MSP_DATA } from '../constants';
import { CropSeason, IndianWeightUnit, MspRecord } from '../types';

interface MspDirectoryViewProps {
  onCheckMandiForCrop: (cropName: string) => void;
}

type DirectoryMode = 'MSP' | 'MARKET_CROPS';
type SortField = 'default' | 'crop' | 'previous' | 'current' | 'yoyPercent';
type SortDir = 'asc' | 'desc';

const CROP_GROUP_MAP: Record<string, string> = {
  'paddy-common': 'Cereals',
  'paddy-grade-a': 'Cereals',
  'jowar-hybrid': 'Millets',
  'jowar-maldandi': 'Millets',
  bajra: 'Millets',
  ragi: 'Millets',
  maize: 'Cereals',
  'tur-arhar': 'Pulses',
  moong: 'Pulses',
  urad: 'Pulses',
  groundnut: 'Oilseeds',
  sunflower: 'Oilseeds',
  soybean: 'Oilseeds',
  sesamum: 'Oilseeds',
  nigerseed: 'Oilseeds',
  'cotton-medium': 'Cash Crops',
  'cotton-long': 'Cash Crops',
  wheat: 'Cereals',
  barley: 'Cereals',
  'gram-chana': 'Pulses',
  'lentil-masur': 'Pulses',
  mustard: 'Oilseeds',
  toria: 'Oilseeds',
  safflower: 'Oilseeds',
  'sugarcane-frp': 'Cash Crops',
  'raw-jute': 'Cash Crops',
  'copra-milling': 'Cash Crops',
  'copra-ball': 'Cash Crops',
};

const MSP_GROUPS = ['ALL', 'Cereals', 'Millets', 'Pulses', 'Oilseeds', 'Cash Crops'] as const;
type MspGroup = (typeof MSP_GROUPS)[number];

const MARKET_CROP_GROUPS = ['ALL', 'Vegetables', 'Spices', 'Fruits', 'Pulses & Cash Crops'] as const;
type MarketCropGroup = (typeof MARKET_CROP_GROUPS)[number];

const SPICE_NAMES = new Set([
  'Garlic',
  'Ginger',
  'Turmeric',
  'Red Chilli',
  'Cumin (Jeera)',
  'Coriander',
  'Fenugreek (Methi)',
  'Black Pepper',
  'Cardamom',
  'Clove',
  'Fennel (Saunf)',
  'Ajwain',
  'Tamarind',
]);

function getFarmerSeasonLabel(season: CropSeason): string {
  if (season === 'Kharif') return 'Kharif (Monsoon)';
  if (season === 'Rabi') return 'Rabi (Winter)';
  return 'Annual / Cash Crop';
}

function convertFromQuintal(perQuintal: number, unit: IndianWeightUnit): number {
  if (unit === 'Kg') return perQuintal / 100;
  if (unit === 'Ton') return perQuintal * 10;
  return perQuintal;
}

function formatUnitRate(perQuintal: number, unit: IndianWeightUnit): string {
  const converted = convertFromQuintal(perQuintal, unit);
  return formatINR(converted, unit === 'Kg' ? 2 : 0);
}

function unitShortSuffix(unit: IndianWeightUnit): string {
  if (unit === 'Kg') return 'kg';
  if (unit === 'Ton') return 't';
  return 'q';
}

function getLocalHint(record: MspRecord): string {
  const cropLower = record.crop.toLowerCase();
  const distinctAliases = record.aliases
    .filter((a) => !cropLower.includes(a.toLowerCase()) && a.length <= 16)
    .slice(0, 3)
    .map((a) => a.replace(/\b\w/g, (ch) => ch.toUpperCase()));
  return distinctAliases.join(', ');
}

export const MspDirectoryView: React.FC<MspDirectoryViewProps> = ({
  onCheckMandiForCrop,
}) => {
  const [mode, setMode] = useState<DirectoryMode>('MSP');
  const [seasonFilter, setSeasonFilter] = useState<'ALL' | CropSeason>('ALL');
  const [mspGroup, setMspGroup] = useState<MspGroup>('ALL');
  const [marketGroup, setMarketGroup] = useState<MarketCropGroup>('ALL');
  const [unit, setUnit] = useState<IndianWeightUnit>('Quintal');
  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('default');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const summaryStats = useMemo(() => {
    const kharif = OFFICIAL_MSP_DATA.filter((r) => r.season === 'Kharif');
    const rabi = OFFICIAL_MSP_DATA.filter((r) => r.season === 'Rabi');
    const annual = OFFICIAL_MSP_DATA.filter((r) => r.season === 'Annual');

    let topHike = OFFICIAL_MSP_DATA[0];
    for (const item of OFFICIAL_MSP_DATA) {
      if (item.yoyIncrease > topHike.yoyIncrease) {
        topHike = item;
      }
    }
    const topHikePct =
      topHike.mspPrevious > 0 ? (topHike.yoyIncrease / topHike.mspPrevious) * 100 : 0;
    const sugarcane = OFFICIAL_MSP_DATA.find((r) => r.id === 'sugarcane-frp');

    return {
      totalCount: OFFICIAL_MSP_DATA.length,
      kharifCount: kharif.length,
      rabiCount: rabi.length,
      annualCount: annual.length,
      topHike,
      topHikePct,
      sugarcane,
    };
  }, []);

  const marketOnlyCrops = useMemo(() => {
    const mspCanonicalNames = new Set(
      OFFICIAL_MSP_DATA.map((m) => m.crop.toLowerCase()),
    );
    return INDIAN_CROP_DIRECTORY.filter((entry) => {
      const lower = entry.canonical.toLowerCase();
      if (mspCanonicalNames.has(lower)) return false;
      if (lower === 'sugarcane' || lower === 'raw jute') return false;
      return true;
    }).map((entry) => {
      let farmerGroup: Exclude<MarketCropGroup, 'ALL'> = 'Pulses & Cash Crops';
      if (entry.category === 'Fruits') {
        farmerGroup = 'Fruits';
      } else if (SPICE_NAMES.has(entry.canonical)) {
        farmerGroup = 'Spices';
      } else if (entry.category === 'Vegetables & Spices') {
        farmerGroup = 'Vegetables';
      }
      return {
        ...entry,
        farmerGroup,
      };
    });
  }, []);

  const filteredMspRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = OFFICIAL_MSP_DATA.filter((item) => {
      if (seasonFilter !== 'ALL' && item.season !== seasonFilter) return false;
      if (mspGroup !== 'ALL' && CROP_GROUP_MAP[item.id] !== mspGroup) return false;
      if (!q) return true;
      const group = (CROP_GROUP_MAP[item.id] || '').toLowerCase();
      return (
        item.crop.toLowerCase().includes(q) ||
        item.aliases.some((a) => a.toLowerCase().includes(q)) ||
        getFarmerSeasonLabel(item.season).toLowerCase().includes(q) ||
        group.includes(q)
      );
    });

    if (sortField === 'default') return list;

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'crop') {
        cmp = a.crop.localeCompare(b.crop);
      } else if (sortField === 'previous') {
        cmp = a.mspPrevious - b.mspPrevious;
      } else if (sortField === 'current') {
        cmp = a.mspCurrent - b.mspCurrent;
      } else if (sortField === 'yoyPercent') {
        const aPct = a.mspPrevious > 0 ? a.yoyIncrease / a.mspPrevious : 0;
        const bPct = b.mspPrevious > 0 ? b.yoyIncrease / b.mspPrevious : 0;
        cmp = aPct - bPct;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [seasonFilter, mspGroup, query, sortField, sortDir]);

  const filteredMarketCrops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return marketOnlyCrops.filter((entry) => {
      if (marketGroup !== 'ALL' && entry.farmerGroup !== marketGroup) return false;
      if (!q) return true;
      return (
        entry.canonical.toLowerCase().includes(q) ||
        entry.farmerGroup.toLowerCase().includes(q) ||
        entry.localNames.some((n) => n.toLowerCase().includes(q))
      );
    });
  }, [marketOnlyCrops, marketGroup, query]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortDir === 'desc') {
        setSortDir('asc');
      } else {
        setSortField('default');
      }
    } else {
      setSortField(field);
      setSortDir(field === 'crop' ? 'asc' : 'desc');
    }
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-slate-400 shrink-0" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-[#15803D] shrink-0" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#15803D] shrink-0" />
    );
  };

  const handleDownloadCsv = () => {
    const unitCol = unit === 'Kg' ? 'INR/Kg' : unit === 'Ton' ? 'INR/Ton' : 'INR/Quintal';
    const headers = [
      'Crop',
      'Category',
      'Season',
      'Type',
      `Last Year (${unitCol})`,
      `Govt Rate (${unitCol})`,
      `Increase (${unitCol})`,
      'Increase (%)',
    ];

    const rows = filteredMspRecords.map((item) => {
      const prev = convertFromQuintal(item.mspPrevious, unit);
      const curr = convertFromQuintal(item.mspCurrent, unit);
      const diff = convertFromQuintal(item.yoyIncrease, unit);
      const pct = item.mspPrevious > 0 ? ((item.yoyIncrease / item.mspPrevious) * 100).toFixed(1) : '0.0';
      return [
        `"${item.crop}"`,
        `"${CROP_GROUP_MAP[item.id] || 'Other'}"`,
        `"${getFarmerSeasonLabel(item.season)}"`,
        item.priceType || 'MSP',
        unit === 'Kg' ? prev.toFixed(2) : String(Math.round(prev)),
        unit === 'Kg' ? curr.toFixed(2) : String(Math.round(curr)),
        unit === 'Kg' ? diff.toFixed(2) : String(Math.round(diff)),
        `${pct}%`,
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `india-govt-msp-frp-${unit.toLowerCase()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const hasActiveFilters =
    mode === 'MSP'
      ? seasonFilter !== 'ALL' || mspGroup !== 'ALL' || query.trim().length > 0 || sortField !== 'default'
      : marketGroup !== 'ALL' || query.trim().length > 0;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Title & Responsive Mode Switch */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
            Indian Crop &amp; Support Price Guide
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Check guaranteed Government support prices (MSP &amp; Sugarcane FRP) or browse vegetables, spices, and fruits for today&apos;s live market rate.
          </p>
        </div>

        {/* Clean 2-tab switch: full-width 2-col on mobile, compact inline on desktop */}
        <div className="grid grid-cols-2 md:inline-flex items-center p-1 bg-slate-100 rounded-md w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setMode('MSP')}
            className={`px-3 py-2.5 md:py-2 text-xs font-medium rounded transition-colors whitespace-nowrap text-center cursor-pointer ${
              mode === 'MSP'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Govt MSP &amp; FRP ({summaryStats.totalCount})
          </button>
          <button
            type="button"
            onClick={() => setMode('MARKET_CROPS')}
            className={`px-3 py-2.5 md:py-2 text-xs font-medium rounded transition-colors whitespace-nowrap text-center cursor-pointer ${
              mode === 'MARKET_CROPS'
                ? 'bg-white text-slate-900 shadow-xs font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="sm:hidden">Other Crops ({marketOnlyCrops.length})</span>
            <span className="hidden sm:inline">
              Vegetables, Spices &amp; Fruits ({marketOnlyCrops.length})
            </span>
          </button>
        </div>
      </div>

      {/* Farmer-Focused Quick Summary Strip */}
      {mode === 'MSP' && (
        <section
          aria-label="Government support price highlights"
          className="bg-white border border-slate-200 rounded-lg grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200"
        >
          <div className="p-4 sm:p-5">
            <p className="text-xs text-slate-500">Govt Protected Crops</p>
            <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-900 mt-1">
              {summaryStats.totalCount} Crops
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {summaryStats.kharifCount} Monsoon · {summaryStats.rabiCount} Winter · {summaryStats.annualCount} Cash Crops
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs text-slate-500">Biggest Price Increase</p>
            <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-[#15803D] mt-1">
              +{formatUnitRate(summaryStats.topHike.yoyIncrease, unit)}/{unitShortSuffix(unit)}
            </p>
            <p className="text-xs text-slate-600 mt-1 truncate">
              {summaryStats.topHike.crop} (+{summaryStats.topHikePct.toFixed(1)}% vs last year)
            </p>
          </div>

          <div className="p-4 sm:p-5">
            <p className="text-xs text-slate-500">Sugarcane Govt Rate (FRP)</p>
            <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-slate-900 mt-1">
              {summaryStats.sugarcane
                ? `${formatUnitRate(summaryStats.sugarcane.mspCurrent, unit)}/${unitShortSuffix(unit)}`
                : '-'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              At 10.25% sugar recovery (min ₹338.30/q)
            </p>
          </div>
        </section>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-lg p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === 'MSP'
                  ? 'Search crop (e.g. Gehu, Dhan, Ganna, Kapas)...'
                  : 'Search crop (e.g. Pyaaz, Aloo, Haldi, Mirchi)...'
              }
              aria-label="Search Indian crops"
              className="w-full h-11 sm:h-10 pl-9 pr-9 bg-white border border-slate-300 rounded-md text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[32px] min-h-[32px] flex items-center justify-center text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {mode === 'MSP' && (
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
              {/* Season Filter: clean 4-column grid on mobile, inline on sm+ */}
              <div className="grid grid-cols-4 sm:inline-flex items-center p-1 bg-slate-100 rounded-md w-full sm:w-auto">
                {(
                  [
                    { id: 'ALL', short: `All (${summaryStats.totalCount})`, full: `All (${summaryStats.totalCount})` },
                    { id: 'Kharif', short: 'Kharif', full: `Kharif (${summaryStats.kharifCount})` },
                    { id: 'Rabi', short: 'Rabi', full: `Rabi (${summaryStats.rabiCount})` },
                    { id: 'Annual', short: 'Cash', full: `Cash (${summaryStats.annualCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSeasonFilter(tab.id)}
                    className={`px-2 sm:px-2.5 py-2 sm:py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap text-center cursor-pointer ${
                      seasonFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span className="sm:hidden">{tab.short}</span>
                    <span className="hidden sm:inline">{tab.full}</span>
                  </button>
                ))}
              </div>

              {/* Weight Unit Converter + CSV button */}
              <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
                <div
                  className="grid grid-cols-3 sm:inline-flex items-center p-1 bg-slate-100 rounded-md flex-1 sm:flex-initial"
                  role="group"
                  aria-label="Rate display unit"
                >
                  {(['Quintal', 'Kg', 'Ton'] as IndianWeightUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnit(u)}
                      className={`px-2.5 py-2 sm:py-1.5 text-xs font-mono rounded transition-colors whitespace-nowrap text-center cursor-pointer ${
                        unit === u
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ₹/{u}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  disabled={filteredMspRecords.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-500 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Category Filter Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
          {mode === 'MSP' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {MSP_GROUPS.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setMspGroup(grp)}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mspGroup === grp
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 bg-slate-50 sm:bg-transparent hover:bg-slate-100'
                  }`}
                >
                  {grp === 'ALL' ? 'All Categories' : grp}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {MARKET_CROP_GROUPS.map((grp) => (
                <button
                  key={grp}
                  type="button"
                  onClick={() => setMarketGroup(grp)}
                  className={`px-3 py-1.5 min-h-[34px] text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    marketGroup === grp
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900 bg-slate-50 sm:bg-transparent hover:bg-slate-100'
                  }`}
                >
                  {grp === 'ALL' ? `All (${marketOnlyCrops.length})` : grp}
                </button>
              ))}
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSeasonFilter('ALL');
                setMspGroup('ALL');
                setMarketGroup('ALL');
                setQuery('');
                setSortField('default');
              }}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline underline-offset-2 whitespace-nowrap py-1 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Content View: Govt MSP & FRP OR Other Farm Crops */}
      {mode === 'MSP' ? (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {filteredMspRecords.length === 0 ? (
            <div className="p-6 sm:p-10 text-center">
              <p className="text-sm font-medium text-slate-900 mb-1">
                No Govt MSP crop matches {query.trim() ? `"${query.trim()}"` : 'these filters'}
              </p>
              <p className="text-xs text-slate-500 mb-5 max-w-md mx-auto leading-relaxed">
                Vegetables, fruits, and spices do not have a fixed Government MSP — they sell at daily APMC market rates.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => onCheckMandiForCrop(query.trim())}
                    className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors cursor-pointer"
                  >
                    Check Live Market for &ldquo;{query.trim()}&rdquo;
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setMode('MARKET_CROPS')}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-500 rounded-md transition-colors cursor-pointer"
                >
                  Browse Vegetables, Spices &amp; Fruits
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Card List (Zero Horizontal Scroll) */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredMspRecords.map((item) => {
                  const category = CROP_GROUP_MAP[item.id] || 'Crop';
                  const localHint = getLocalHint(item);
                  const yoyPct =
                    item.mspPrevious > 0 ? (item.yoyIncrease / item.mspPrevious) * 100 : 0;

                  return (
                    <div key={item.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-semibold text-slate-900 leading-snug">
                            {item.crop}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                            {category} · {getFarmerSeasonLabel(item.season)}
                            {localHint ? ` · ${localHint}` : ''}
                            {item.priceType === 'FRP' ? ' · Sugarcane FRP' : ''}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="font-mono text-base font-bold tabular-nums text-slate-900 whitespace-nowrap">
                            {formatUnitRate(item.mspCurrent, unit)}/{unitShortSuffix(unit)}
                          </p>
                          <p className="font-mono text-xs tabular-nums text-[#15803D] font-medium whitespace-nowrap">
                            +{formatUnitRate(item.yoyIncrease, unit)} (+{yoyPct.toFixed(1)}%)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span className="text-xs text-slate-500 font-mono tabular-nums">
                          Last year: {formatUnitRate(item.mspPrevious, unit)}/{unitShortSuffix(unit)}
                        </span>

                        <button
                          type="button"
                          onClick={() => onCheckMandiForCrop(item.crop)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-[#15803D] bg-[#15803D]/[0.06] border border-[#15803D]/25 hover:bg-[#15803D]/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Check Market
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Data Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-3 px-5">
                        <button
                          type="button"
                          onClick={() => handleSort('crop')}
                          className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap"
                        >
                          Crop
                          {renderSortIcon('crop')}
                        </button>
                      </th>
                      <th className="py-3 px-4 whitespace-nowrap">Growing Season</th>
                      <th className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('previous')}
                          className="inline-flex items-center justify-end gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap ml-auto"
                        >
                          Last Year
                          {renderSortIcon('previous')}
                        </button>
                      </th>
                      <th className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('current')}
                          className="inline-flex items-center justify-end gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap ml-auto"
                        >
                          Govt Rate (₹/{unitShortSuffix(unit)})
                          {renderSortIcon('current')}
                        </button>
                      </th>
                      <th className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort('yoyPercent')}
                          className="inline-flex items-center justify-end gap-1 hover:text-slate-900 cursor-pointer whitespace-nowrap ml-auto"
                        >
                          Price Hike
                          {renderSortIcon('yoyPercent')}
                        </button>
                      </th>
                      <th className="py-3 px-5 text-right whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredMspRecords.map((item) => {
                      const category = CROP_GROUP_MAP[item.id] || 'Crop';
                      const localHint = getLocalHint(item);
                      const yoyPct =
                        item.mspPrevious > 0 ? (item.yoyIncrease / item.mspPrevious) * 100 : 0;

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-5">
                            <div className="font-medium text-slate-900">{item.crop}</div>
                            <div className="text-xs text-slate-500 mt-0.5 truncate max-w-[260px]">
                              {category}
                              {localHint ? ` · ${localHint}` : ''}
                              {item.priceType === 'FRP' ? ' · Fair & Remunerative Price' : ''}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                            {getFarmerSeasonLabel(item.season)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                            {formatUnitRate(item.mspPrevious, unit)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                            {formatUnitRate(item.mspCurrent, unit)}/{unitShortSuffix(unit)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className="font-medium text-[#15803D]">
                              +{formatUnitRate(item.yoyIncrease, unit)}
                            </span>
                            <span className="text-xs text-slate-500 ml-1.5">
                              (+{yoyPct.toFixed(1)}%)
                            </span>
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onCheckMandiForCrop(item.crop)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:text-[#166534] underline underline-offset-2 cursor-pointer whitespace-nowrap"
                            >
                              Check Market
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {filteredMarketCrops.length === 0 ? (
            <div className="p-6 sm:p-10 text-center">
              <p className="text-sm font-medium text-slate-900 mb-1">
                No crop matches {query.trim() ? `"${query.trim()}"` : 'these filters'}
              </p>
              <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                You can still search live market prices for any crop name directly.
              </p>
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => onCheckMandiForCrop(query.trim())}
                  className="w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors cursor-pointer"
                >
                  Check Live Market for &ldquo;{query.trim()}&rdquo;
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Mobile Card List (Zero Horizontal Scroll) */}
              <div className="md:hidden divide-y divide-slate-100">
                {filteredMarketCrops.map((crop) => (
                  <div key={crop.canonical} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <h3 className="text-[15px] font-semibold text-slate-900">
                          {crop.canonical}
                        </h3>
                        <span className="text-xs text-slate-500">{crop.farmerGroup}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        {crop.localNames.slice(0, 5).join(', ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onCheckMandiForCrop(crop.canonical)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-semibold text-[#15803D] bg-[#15803D]/[0.06] border border-[#15803D]/25 hover:bg-[#15803D]/10 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Check Price
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Desktop Data Table (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                      <th className="py-3 px-5">Crop</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Local / Regional Names</th>
                      <th className="py-3 px-4 whitespace-nowrap">Pricing</th>
                      <th className="py-3 px-5 text-right whitespace-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredMarketCrops.map((crop) => (
                      <tr key={crop.canonical} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3 px-5 font-medium text-slate-900 whitespace-nowrap">
                          {crop.canonical}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {crop.farmerGroup}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-500 max-w-md">
                          {crop.localNames.slice(0, 6).join(', ')}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          Daily Market Rate
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onCheckMandiForCrop(crop.canonical)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:text-[#166534] underline underline-offset-2 cursor-pointer whitespace-nowrap"
                          >
                            Check Live Price
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Simple Farmer-Friendly Footnote */}
      <p className="text-xs text-slate-500 leading-relaxed">
        {mode === 'MSP'
          ? 'Government MSP and Sugarcane FRP guarantee a minimum floor rate for 28 major Indian crops (procured by FCI, NAFED, CCI, and state agencies for Fair Average Quality produce).'
          : 'Vegetables, fruits, spices, and plantation crops are not covered under Government MSP—their prices depend on daily local APMC market arrivals and quality.'}
      </p>
    </div>
  );
};
