import React, { useState } from 'react';
import { ArrowRight, RefreshCw, Search, Trash2 } from 'lucide-react';
import { SearchHistoryEntry } from '../types';

interface HistoryViewProps {
  entries: SearchHistoryEntry[];
  onViewSnapshot: (entry: SearchHistoryEntry) => void;
  onRefreshEntry: (entry: SearchHistoryEntry) => void;
  onClearHistory: () => void;
  onGoToLiveMarket: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  entries,
  onViewSnapshot,
  onRefreshEntry,
  onClearHistory,
  onGoToLiveMarket,
}) => {
  const [confirmingClear, setConfirmingClear] = useState(false);

  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 sm:gap-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
            Recent Market Searches
          </h2>
          <p className="text-sm text-slate-600 mt-1 leading-relaxed">
            Your last 15 Indian APMC price lookups saved locally in this browser for instant offline review or fresh updates.
          </p>
        </div>

        {entries.length > 0 && (
          <div className="shrink-0">
            {confirmingClear ? (
              <div className="inline-flex items-center gap-2 text-xs">
                <span className="text-slate-600">Clear all history?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmingClear(false);
                  }}
                  className="px-3 py-2 sm:py-1.5 font-semibold text-white bg-[#B91C1C] hover:bg-red-800 rounded-md cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingClear(false)}
                  className="px-3 py-2 sm:py-1.5 font-medium text-slate-600 border border-slate-300 rounded-md hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingClear(true)}
                className="inline-flex items-center gap-1.5 py-1 text-xs font-medium text-slate-500 hover:text-[#B91C1C] transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear History
              </button>
            )}
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
            No recent searches yet
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
            Every live APMC price check you run is automatically archived here so you can reopen past quotes without waiting.
          </p>
          <button
            type="button"
            onClick={onGoToLiveMarket}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
            Check Live Market Prices
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {entries.map((entry) => {
              const trend = entry.result?.livePrice?.trend || 'Stable';
              const trendColor =
                trend === 'Rising'
                  ? 'text-[#15803D]'
                  : trend === 'Falling'
                    ? 'text-[#B91C1C]'
                    : trend === 'Off-Season'
                      ? 'text-[#B45309]'
                      : 'text-slate-600';

              return (
                <div key={entry.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-slate-900">
                        {entry.result?.summary?.crop || entry.query.cropName}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {entry.result?.summary?.location || entry.query.state} ·{' '}
                        {entry.query.quantity || '10'} {entry.query.unit}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-base font-bold tabular-nums text-slate-900 whitespace-nowrap">
                        {entry.result?.livePrice?.average || '-'}
                      </div>
                      <div className={`text-xs font-semibold ${trendColor}`}>{trend}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-slate-500 font-mono tabular-nums">
                      {new Date(entry.searchedAt).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onViewSnapshot(entry)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md cursor-pointer"
                      >
                        View
                        <ArrowRight className="w-3 h-3" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onRefreshEntry(entry)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#15803D] bg-[#15803D]/[0.06] border border-[#15803D]/25 rounded-md cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Refresh
                      </button>
                    </div>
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
                  <th className="py-3 px-5">Crop &amp; Market Location</th>
                  <th className="py-3 px-4 text-right">Modal Rate</th>
                  <th className="py-3 px-4">Trend</th>
                  <th className="py-3 px-4">Checked</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {entries.map((entry) => {
                  const trend = entry.result?.livePrice?.trend || 'Stable';
                  const trendColor =
                    trend === 'Rising'
                      ? 'text-[#15803D]'
                      : trend === 'Falling'
                        ? 'text-[#B91C1C]'
                        : trend === 'Off-Season'
                          ? 'text-[#B45309]'
                          : 'text-slate-600';

                  return (
                    <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900">
                          {entry.result?.summary?.crop || entry.query.cropName}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {entry.result?.summary?.location || entry.query.state} · {entry.query.quantity || '10'}{' '}
                          {entry.query.unit}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {entry.result?.livePrice?.average || '-'}
                      </td>

                      <td className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap ${trendColor}`}>
                        {trend}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                        {new Date(entry.searchedAt).toLocaleString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => onViewSnapshot(entry)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                          >
                            View
                            <ArrowRight className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onRefreshEntry(entry)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:text-[#166534] cursor-pointer"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Refresh
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
