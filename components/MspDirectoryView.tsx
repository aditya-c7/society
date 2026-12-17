import React, { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { formatINR, OFFICIAL_MSP_DATA } from '../constants';
import { CropSeason } from '../types';

interface MspDirectoryViewProps {
  onCheckMandiForCrop: (cropName: string) => void;
}

export const MspDirectoryView: React.FC<MspDirectoryViewProps> = ({
  onCheckMandiForCrop,
}) => {
  const [seasonFilter, setSeasonFilter] = useState<'ALL' | CropSeason>('ALL');
  const [query, setQuery] = useState('');

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OFFICIAL_MSP_DATA.filter((item) => {
      if (seasonFilter !== 'ALL' && item.season !== seasonFilter) return false;
      if (!q) return true;
      return (
        item.crop.toLowerCase().includes(q) ||
        item.aliases.some((a) => a.toLowerCase().includes(q)) ||
        item.season.toLowerCase().includes(q)
      );
    });
  }, [seasonFilter, query]);

  const kharifCount = OFFICIAL_MSP_DATA.filter((r) => r.season === 'Kharif').length;
  const rabiCount = OFFICIAL_MSP_DATA.filter((r) => r.season === 'Rabi').length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-slate-900">
          Official Government of India MSP Rates
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          CACP / CCEA approved Minimum Support Prices in ₹ per Quintal for Kharif (KMS 2026-27) and Rabi (RMS 2027-28). Click any crop to check live APMC market prices.
        </p>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter crop (e.g. Gehu, Dhan, Chana, Kapas, Sarson)..."
            className="w-full h-10 pl-9 pr-3 bg-white border border-slate-300 rounded-md text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
          />
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-md self-start sm:self-auto">
          {(
            [
              { id: 'ALL', label: `All (${OFFICIAL_MSP_DATA.length})` },
              { id: 'Kharif', label: `Kharif (${kharifCount})` },
              { id: 'Rabi', label: `Rabi (${rabiCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSeasonFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                seasonFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* MSP Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredRecords.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-900 mb-1">
              No MSP-covered crop matches "{query}"
            </p>
            <p className="text-xs text-slate-500 mb-4">
              Vegetables such as Onion (Pyaaz), Potato (Aloo), and Tomato (Tamatar) are not covered under CACP MSP, but you can still search their live market prices directly.
            </p>
            <button
              type="button"
              onClick={() => onCheckMandiForCrop(query.trim())}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors cursor-pointer"
            >
              Search Live Market for "{query.trim()}"
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Commodity</th>
                  <th className="py-3 px-4">Season</th>
                  <th className="py-3 px-4 text-right">Previous MSP</th>
                  <th className="py-3 px-4 text-right">Current MSP</th>
                  <th className="py-3 px-4 text-right">YoY Change</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50 transition-colors"
                  >
                    <td className="py-3 px-5 font-medium text-slate-900">
                      {item.crop}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {item.season} · {item.marketingSeason}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {formatINR(item.mspPrevious)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatINR(item.mspCurrent)}/q
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#15803D] whitespace-nowrap">
                      +{formatINR(item.yoyIncrease)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onCheckMandiForCrop(item.crop)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:text-[#166534] underline underline-offset-2 cursor-pointer"
                      >
                        Check Market
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Note: MSP is maintained at a minimum of 1.5× all-India weighted average cost of production (A2+FL) per CACP guidelines. All figures shown are per Quintal (100 kg).
      </p>
    </div>
  );
};
