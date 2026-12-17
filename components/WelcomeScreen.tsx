import React from 'react';
import { ArrowRight } from 'lucide-react';
import { HomeLocation, WorkspaceTab } from '../types';
import { CropLogo } from './CropLogo';

interface WelcomeScreenProps {
  homeLocation: HomeLocation | null;
  watchlistCount: number;
  historyCount: number;
  onEnterWorkspace: (tab?: WorkspaceTab) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  homeLocation,
  watchlistCount,
  historyCount,
  onEnterWorkspace,
}) => {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A] flex flex-col overflow-x-hidden">
      {/* Minimal single-row header */}
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <div className="flex items-center gap-2.5 min-w-0 shrink-0" aria-label="Local Farmer Market Information System">
            <CropLogo className="w-9 h-9" />
            <span className="font-display text-sm font-semibold text-slate-900 sm:hidden truncate">
              Farmer Market Desk
            </span>
          </div>
          <nav className="hidden sm:flex items-center gap-6 text-sm text-slate-600">
            <button
              type="button"
              onClick={() => onEnterWorkspace('LIVE_MARKET')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              Market Rates
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('MSP_DIRECTORY')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              MSP &amp; Crops
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('WATCHLIST')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              Watchlist
            </button>
          </nav>
          <button
            type="button"
            onClick={() => onEnterWorkspace('LIVE_MARKET')}
            className="px-3.5 sm:px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Dashboard
          </button>
        </div>
      </header>

      {/* Main focal area */}
      <main className="flex-1 flex items-center">
        <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 md:py-14">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-slate-500 mb-3 sm:mb-4 leading-relaxed">
              India Agricultural Markets · 28 States &amp; 8 UTs · INR per Quintal
            </p>
            <h1 className="font-display text-[1.85rem] leading-[1.18] sm:text-4xl md:text-5xl font-semibold tracking-tight text-slate-900 sm:leading-[1.12] mb-4 sm:mb-5">
              Local Farmer Market Information System
            </h1>
            <p className="text-[15px] sm:text-lg text-slate-600 leading-relaxed mb-7 sm:mb-8 max-w-xl">
              Check live APMC market prices across India, compare rates against official 2026-27 Government MSP, and calculate real take-home income after transport and market fees.
            </p>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => onEnterWorkspace('LIVE_MARKET')}
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#15803D] focus-visible:ring-offset-2"
              >
                Open Market Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onEnterWorkspace('MSP_DIRECTORY')}
                className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:border-slate-400 hover:text-slate-900 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                View Crop &amp; MSP Guide
              </button>
            </div>

            {(homeLocation || watchlistCount > 0 || historyCount > 0) && (
              <div className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-slate-500">
                {homeLocation && (
                  <span>
                    Saved district:{' '}
                    <strong className="font-medium text-slate-700">
                      {homeLocation.district ? `${homeLocation.district}, ` : ''}
                      {homeLocation.state}
                    </strong>
                  </span>
                )}
                {homeLocation && (watchlistCount > 0 || historyCount > 0) && (
                  <span aria-hidden="true">·</span>
                )}
                {watchlistCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('WATCHLIST')}
                    className="underline underline-offset-2 hover:text-slate-800 cursor-pointer py-0.5"
                  >
                    {watchlistCount} saved {watchlistCount === 1 ? 'crop' : 'crops'} in watchlist
                  </button>
                )}
                {watchlistCount > 0 && historyCount > 0 && <span aria-hidden="true">·</span>}
                {historyCount > 0 && (
                  <button
                    type="button"
                    onClick={() => onEnterWorkspace('HISTORY')}
                    className="underline underline-offset-2 hover:text-slate-800 cursor-pointer py-0.5"
                  >
                    {historyCount} recent {historyCount === 1 ? 'lookup' : 'lookups'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Clean 3-column unboxed overview separated by hairline divider */}
          <div className="mt-10 sm:mt-14 pt-8 sm:pt-10 border-t border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 mb-1.5 sm:mb-2">
                01. Live APMC Rates &amp; Trends
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Search current modal, minimum, and maximum rates across nearby district markets with 30-day to 3-month movement charts.
              </p>
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 mb-1.5 sm:mb-2">
                02. Official Govt MSP &amp; FRP
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every covered crop is automatically compared against official Government Minimum Support Prices and Sugarcane FRP.
              </p>
            </div>

            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900 mb-1.5 sm:mb-2">
                03. Take-Home Profit &amp; Inter-State
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Adjust quantity, freight, and market commission live to see exact net earnings and evaluate major out-of-state terminal markets.
              </p>
            </div>
          </div>
        </div>
      </main>

      <div className="border-t border-slate-200 bg-white/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 text-center text-xs leading-relaxed text-slate-600">
          Made by{' '}
          <span className="font-semibold text-slate-800">
            Aditya Chitragar, Basanagouda Patil, Amogh Pratapure, Sujal Nadagaon
          </span>
        </div>
      </div>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center sm:items-center justify-between gap-1.5 text-center sm:text-left text-xs text-slate-500">
          <span>Local Farmer Market Information System · India</span>
          <span>Data saved locally in your browser · No account required</span>
        </div>
      </footer>
    </div>
  );
};
