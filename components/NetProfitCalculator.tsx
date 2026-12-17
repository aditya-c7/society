import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { formatINR } from '../constants';
import { IndianWeightUnit } from '../types';

interface NetProfitCalculatorProps {
  cropName: string;
  unit: IndianWeightUnit;
  initialQuantity: number;
  initialRate: number;
  initialTransport: number;
  initialFeePercent: number;
  selectedMandiLabel?: string;
  summaryNote?: string;
}

export const NetProfitCalculator: React.FC<NetProfitCalculatorProps> = ({
  cropName,
  unit,
  initialQuantity,
  initialRate,
  initialTransport,
  initialFeePercent,
  selectedMandiLabel,
  summaryNote,
}) => {
  const [quantity, setQuantity] = useState<string>(String(initialQuantity || 10));
  const [rate, setRate] = useState<string>(String(Math.round(initialRate || 0)));
  const [transport, setTransport] = useState<string>(String(Math.round(initialTransport || 0)));
  const [feePercent, setFeePercent] = useState<string>(String(initialFeePercent || 3));
  const [hammali, setHammali] = useState<string>('0');

  useEffect(() => {
    setQuantity(String(initialQuantity || 10));
    setRate(String(Math.round(initialRate || 0)));
    setTransport(String(Math.round(initialTransport || 0)));
    setFeePercent(String(initialFeePercent || 3));
    setHammali('0');
  }, [initialQuantity, initialRate, initialTransport, initialFeePercent]);

  const numQty = Math.max(0, Number(quantity) || 0);
  const numRate = Math.max(0, Number(rate) || 0);
  const numTransport = Math.max(0, Number(transport) || 0);
  const numFeePct = Math.max(0, Math.min(25, Number(feePercent) || 0));
  const numHammali = Math.max(0, Number(hammali) || 0);

  const grossRevenue = numQty * numRate;
  const mandiFees = (grossRevenue * numFeePct) / 100;
  const totalDeductions = numTransport + mandiFees + numHammali;
  const netIncome = grossRevenue - totalDeductions;
  const effectivePerUnit = numQty > 0 ? netIncome / numQty : 0;
  const deductionShare = grossRevenue > 0 ? (totalDeductions / grossRevenue) * 100 : 0;

  const handleReset = () => {
    setQuantity(String(initialQuantity || 10));
    setRate(String(Math.round(initialRate || 0)));
    setTransport(String(Math.round(initialTransport || 0)));
    setFeePercent(String(initialFeePercent || 3));
    setHammali('0');
  };

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 mb-4 sm:mb-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Interactive Net Profit Calculator
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
            {selectedMandiLabel
              ? `Using rate from ${selectedMandiLabel} · Adjust any number below for live math`
              : `Adjust quantity, rate, freight, or market fees for ${cropName}`}
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset to estimate
        </button>
      </div>

      {/* Editable Inputs: 2 cols on mobile, 3 on tablet, 5 on desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pb-5 border-b border-slate-200">
        <div>
          <label
            htmlFor="calc-qty"
            className="block text-xs font-medium text-slate-600 mb-1.5 truncate"
          >
            Quantity ({unit})
          </label>
          <input
            id="calc-qty"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full h-11 sm:h-10 px-3 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
          />
        </div>

        <div>
          <label
            htmlFor="calc-rate"
            className="block text-xs font-medium text-slate-600 mb-1.5 truncate"
          >
            Rate (₹/{unit})
          </label>
          <input
            id="calc-rate"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="w-full h-11 sm:h-10 px-3 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
          />
        </div>

        <div>
          <label
            htmlFor="calc-transport"
            className="block text-xs font-medium text-slate-600 mb-1.5 truncate"
          >
            Transport (₹)
          </label>
          <input
            id="calc-transport"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={transport}
            onChange={(e) => setTransport(e.target.value)}
            className="w-full h-11 sm:h-10 px-3 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
          />
        </div>

        <div>
          <label
            htmlFor="calc-fees"
            className="block text-xs font-medium text-slate-600 mb-1.5 truncate"
          >
            Market Fees (%)
          </label>
          <input
            id="calc-fees"
            type="number"
            inputMode="decimal"
            min="0"
            max="25"
            step="any"
            value={feePercent}
            onChange={(e) => setFeePercent(e.target.value)}
            className="w-full h-11 sm:h-10 px-3 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
          />
        </div>

        <div className="col-span-2 sm:col-span-1">
          <label
            htmlFor="calc-hammali"
            className="block text-xs font-medium text-slate-600 mb-1.5 truncate"
          >
            Hammali / Labour (₹)
          </label>
          <input
            id="calc-hammali"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={hammali}
            onChange={(e) => setHammali(e.target.value)}
            className="w-full h-11 sm:h-10 px-3 bg-white border border-slate-300 rounded-md font-mono text-base sm:text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15"
          />
        </div>
      </div>

      {/* Live Breakdown */}
      <div className="pt-4 sm:pt-5 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-end">
        <dl className="space-y-2.5 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-slate-600 min-w-0">
              Gross Value ({numQty} {unit} × {formatINR(numRate)})
            </dt>
            <dd className="font-mono font-medium tabular-nums text-slate-900 shrink-0">
              {formatINR(grossRevenue)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-slate-600 min-w-0">Transport &amp; Freight</dt>
            <dd className="font-mono tabular-nums text-[#B91C1C] shrink-0">
              − {formatINR(numTransport)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-slate-600 min-w-0">
              APMC Cess &amp; Commission ({numFeePct}%)
            </dt>
            <dd className="font-mono tabular-nums text-[#B91C1C] shrink-0">
              − {formatINR(Math.round(mandiFees))}
            </dd>
          </div>
          {numHammali > 0 && (
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-slate-600 min-w-0">Hammali / Weighing</dt>
              <dd className="font-mono tabular-nums text-[#B91C1C] shrink-0">
                − {formatINR(numHammali)}
              </dd>
            </div>
          )}
        </dl>

        <div className="md:text-right border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6">
          <p className="text-xs font-medium text-slate-500 mb-1">
            Real Take-Home Net Income
          </p>
          <p
            className={`font-mono text-3xl sm:text-4xl font-semibold tabular-nums tracking-tight ${
              netIncome >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {formatINR(Math.round(netIncome))}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums mt-1.5 leading-relaxed">
            Effective net: {formatINR(Math.round(effectivePerUnit))}/{unit} · Costs take{' '}
            {deductionShare.toFixed(1)}% of gross
          </p>
        </div>
      </div>

      {summaryNote && (
        <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
          {summaryNote}
        </p>
      )}
    </section>
  );
};
