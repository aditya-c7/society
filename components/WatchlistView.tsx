import React from 'react';
import { RefreshCw, Trash2, Search } from 'lucide-react';
import { convertToPerQuintal, findMspForCrop, formatINR } from '../constants';
import { WatchlistItem } from '../types';

interface WatchlistViewProps {
  items: WatchlistItem[];
  refreshingId: string | null;
  onRefreshItem: (item: WatchlistItem) => void;
  onUpdateTargetPrice: (id: string, targetPrice: number | undefined) => void;
  onRemoveItem: (id: string) => void;
  onGoToLiveMarket: () => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  items,
  refreshingId,
  onRefreshItem,
  onUpdateTargetPrice,
  onRemoveItem,
  onGoToLiveMarket,
}) => {
  return (
    <div className="space-y-5 sm:space-y-6">
      <div>
        <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
          Saved Crops Watchlist
        </h2>
        <p className="text-sm text-slate-600 mt-1 leading-relaxed">
          Track your regular crops and markets locally in this browser. Set a target selling price (₹/Quintal) to see at a glance when rates meet your goal.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10 text-center">
          <h3 className="font-display text-base font-semibold text-slate-900 mb-1.5">
            No crops saved yet
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
            Search any crop and district under Live Market Prices, then click &ldquo;Save to Watchlist&rdquo; to pin it here for one-click daily rate refreshes.
          </p>
          <button
            type="button"
            onClick={onGoToLiveMarket}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4" />
            Run Your First Market Check
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {/* Mobile Stacked Cards */}
          <div className="md:hidden divide-y divide-slate-100">
            {items.map((item) => {
              const msp = findMspForCrop(item.cropName);
              const lastPerQuintal =
                typeof item.lastAverageNumeric === 'number'
                  ? convertToPerQuintal(item.lastAverageNumeric, item.unit)
                  : null;

              let statusText = 'No target set';
              let statusClass = 'text-slate-500';
              if (item.targetPrice && item.targetPrice > 0) {
                if (lastPerQuintal !== null) {
                  const diff = lastPerQuintal - item.targetPrice;
                  if (diff >= 0) {
                    statusText = `Target Met (+${formatINR(Math.round(diff))})`;
                    statusClass = 'text-[#15803D] font-semibold';
                  } else {
                    statusText = `${formatINR(Math.abs(Math.round(diff)))} below target`;
                    statusClass = 'text-[#B45309] font-medium';
                  }
                } else {
                  statusText = 'Refresh to compare';
                  statusClass = 'text-slate-500';
                }
              }

              const isBusy = refreshingId === item.id;

              return (
                <div key={item.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-[15px] font-semibold text-slate-900">
                        {item.cropName}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.district ? `${item.district}, ` : ''}
                        {item.state}
                        {msp ? ` · MSP ${formatINR(msp.mspCurrent)}/q` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-base font-bold tabular-nums text-slate-900 whitespace-nowrap">
                        {item.lastAverageLabel || '-'}
                      </div>
                      {item.lastCheckedAt && (
                        <div className="text-xs text-slate-500 mt-0.5">
                          {new Date(item.lastCheckedAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                          })}
                          {item.lastTrend ? ` · ${item.lastTrend}` : ''}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 items-center pt-1">
                    <div>
                      <label
                        htmlFor={`target-${item.id}`}
                        className="block text-[11px] font-medium text-slate-500 mb-1"
                      >
                        Target (₹/q)
                      </label>
                      <input
                        id={`target-${item.id}`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={item.targetPrice ?? ''}
                        onChange={(e) => {
                          const raw = e.target.value;
                          onUpdateTargetPrice(
                            item.id,
                            raw === '' ? undefined : Math.max(0, Number(raw) || 0),
                          );
                        }}
                        placeholder="Set ₹"
                        className="w-full h-10 px-3 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                      />
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">
                        Target Status
                      </span>
                      <span className={`text-xs font-mono tabular-nums ${statusClass}`}>
                        {statusText}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onRefreshItem(item)}
                      disabled={Boolean(refreshingId)}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#15803D] bg-[#15803D]/[0.06] border border-[#15803D]/25 rounded-md disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                      {isBusy ? 'Checking...' : 'Check Live'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center border border-slate-200 rounded-md text-slate-500 hover:text-[#B91C1C] hover:border-red-200 transition-colors cursor-pointer"
                      aria-label={`Remove ${item.cropName} from watchlist`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
                  <th className="py-3 px-5">Crop &amp; Location</th>
                  <th className="py-3 px-4 text-right">Last Rate</th>
                  <th className="py-3 px-4 text-right">Target (₹/q)</th>
                  <th className="py-3 px-4">Target Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {items.map((item) => {
                  const msp = findMspForCrop(item.cropName);
                  const lastPerQuintal =
                    typeof item.lastAverageNumeric === 'number'
                      ? convertToPerQuintal(item.lastAverageNumeric, item.unit)
                      : null;

                  let statusText = 'No target set';
                  let statusClass = 'text-slate-500';
                  if (item.targetPrice && item.targetPrice > 0) {
                    if (lastPerQuintal !== null) {
                      const diff = lastPerQuintal - item.targetPrice;
                      if (diff >= 0) {
                        statusText = `Target Met (+${formatINR(Math.round(diff))})`;
                        statusClass = 'text-[#15803D] font-semibold';
                      } else {
                        statusText = `${formatINR(Math.abs(Math.round(diff)))} below target`;
                        statusClass = 'text-[#B45309] font-medium';
                      }
                    } else {
                      statusText = 'Refresh to compare';
                      statusClass = 'text-slate-500';
                    }
                  }

                  const isBusy = refreshingId === item.id;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900">{item.cropName}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {item.district ? `${item.district}, ` : ''}
                          {item.state}
                          {msp ? ` · MSP ${formatINR(msp.mspCurrent)}/q` : ''}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="font-mono font-semibold tabular-nums text-slate-900">
                          {item.lastAverageLabel || '-'}
                        </div>
                        {item.lastCheckedAt && (
                          <div className="text-xs text-slate-500 mt-0.5">
                            {new Date(item.lastCheckedAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                            })}
                            {item.lastTrend ? ` · ${item.lastTrend}` : ''}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          aria-label={`Target price per quintal for ${item.cropName}`}
                          value={item.targetPrice ?? ''}
                          onChange={(e) => {
                            const raw = e.target.value;
                            onUpdateTargetPrice(
                              item.id,
                              raw === '' ? undefined : Math.max(0, Number(raw) || 0),
                            );
                          }}
                          placeholder="Set ₹"
                          className="w-28 h-9 px-2.5 text-right bg-white border border-slate-300 rounded-md font-mono text-xs tabular-nums text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
                        />
                      </td>

                      <td className={`py-3.5 px-4 text-xs font-mono tabular-nums whitespace-nowrap ${statusClass}`}>
                        {statusText}
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onRefreshItem(item)}
                            disabled={Boolean(refreshingId)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:text-[#166534] disabled:opacity-50 cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                            {isBusy ? 'Checking...' : 'Check Live'}
                          </button>

                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            className="text-slate-400 hover:text-[#B91C1C] transition-colors cursor-pointer"
                            aria-label={`Remove ${item.cropName} from watchlist`}
                            title="Remove"
                          >
                            <Trash2 className="w-4 h-4" />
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
