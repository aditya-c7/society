import React, { useState } from 'react';
import { IndianWeightUnit, TrendData, TrendDuration } from '../types';
import { formatINR } from '../constants';

interface PriceTrendChartProps {
  trends: {
    '30_DAYS': TrendData;
    '2_MONTHS': TrendData;
    '3_MONTHS': TrendData;
  };
  unit: IndianWeightUnit;
  mspPerUnit?: number | null;
  mspLabel?: string;
  trendUnavailableReason?: string;
  sources?: string[];
  groundedWithWebSearch?: boolean;
}

export const PriceTrendChart: React.FC<PriceTrendChartProps> = ({
  trends,
  unit,
  mspPerUnit,
  mspLabel,
  trendUnavailableReason,
  sources,
  groundedWithWebSearch,
}) => {
  const [range, setRange] = useState<TrendDuration>('30_DAYS');
  const [hoverData, setHoverData] = useState<{
    x: number;
    y: number;
    price: number;
    date: string;
  } | null>(null);

  const availableRanges = (['30_DAYS', '2_MONTHS', '3_MONTHS'] as TrendDuration[]).filter(
    (r) =>
      (trends?.[r]?.data || []).filter(
        (pt) => typeof pt.price === 'number' && Number.isFinite(pt.price) && pt.price > 0,
      ).length >= 2,
  );

  if (availableRanges.length === 0) {
    if (!trendUnavailableReason) return null;
    return (
      <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Market Price Trend
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          {trendUnavailableReason}
        </p>
      </section>
    );
  }

  const effectiveRange = availableRanges.includes(range) ? range : availableRanges[0];
  const currentTrend = trends[effectiveRange];
  const data = (currentTrend?.data || []).filter(
    (pt) => typeof pt.price === 'number' && Number.isFinite(pt.price) && pt.price > 0,
  );

  if (data.length < 2) return null;

  // Slightly narrower logical SVG coordinate space keeps axis labels larger and legible on phones
  const width = 600;
  const height = 220;
  const paddingLeft = 64;
  const paddingRight = 18;
  const paddingTop = 26;
  const paddingBottom = 34;
  const graphWidth = width - paddingLeft - paddingRight;
  const graphHeight = height - paddingTop - paddingBottom;

  const prices = data.map((d) => d.price);
  const allValues = mspPerUnit ? [...prices, mspPerUnit] : prices;
  const minVal = Math.min(...allValues);
  const maxVal = Math.max(...allValues);
  const yBuffer = (maxVal - minVal) * 0.14 || maxVal * 0.05 || 10;
  const yMin = Math.max(0, minVal - yBuffer);
  const yMax = maxVal + yBuffer;
  const yRange = yMax - yMin || 1;

  const getX = (index: number) =>
    paddingLeft + (index / (data.length - 1)) * graphWidth;
  const getY = (price: number) =>
    height - paddingBottom - ((price - yMin) / yRange) * graphHeight;

  const startPrice = data[0].price;
  const endPrice = data[data.length - 1].price;
  const delta = endPrice - startPrice;
  const deltaPct = startPrice > 0 ? (delta / startPrice) * 100 : 0;
  const isRising = delta >= 0;

  const lineColor = isRising ? '#15803D' : '#B91C1C';
  const fillColor = isRising ? '#15803D' : '#B91C1C';

  let linePath = `M ${getX(0)} ${getY(data[0].price)}`;
  let areaPath = `M ${getX(0)} ${height - paddingBottom} L ${getX(0)} ${getY(data[0].price)}`;

  for (let i = 1; i < data.length; i++) {
    const x = getX(i);
    const y = getY(data[i].price);
    const prevX = getX(i - 1);
    const prevY = getY(data[i - 1].price);
    const cp1x = prevX + (x - prevX) / 3;
    const cp2x = x - (x - prevX) / 3;
    const seg = `C ${cp1x} ${prevY}, ${cp2x} ${y}, ${x} ${y}`;
    linePath += ` ${seg}`;
    areaPath += ` ${seg}`;
  }
  areaPath += ` L ${getX(data.length - 1)} ${height - paddingBottom} Z`;

  const updatePointerAtClientX = (clientX: number, rect: DOMRect) => {
    const x = clientX - rect.left;
    const svgX = (x / rect.width) * width;

    if (svgX < paddingLeft || svgX > width - paddingRight) {
      setHoverData(null);
      return;
    }

    const index = Math.round(((svgX - paddingLeft) / graphWidth) * (data.length - 1));
    if (index >= 0 && index < data.length) {
      setHoverData({
        x: getX(index),
        y: getY(data[index].price),
        price: data[index].price,
        date: data[index].date,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    updatePointerAtClientX(e.clientX, e.currentTarget.getBoundingClientRect());
  };

  const handleTouchPoint = (e: React.TouchEvent<SVGSVGElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    updatePointerAtClientX(touch.clientX, e.currentTarget.getBoundingClientRect());
  };

  const yTicks = [0, 0.5, 1].map((t) => yMin + t * yRange);
  const mspY = mspPerUnit ? getY(mspPerUnit) : null;
  const sourceSummary = sources && sources.length > 0 ? sources.join(', ') : null;

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-5">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Market Price Trend
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {isRising ? '+' : ''}
            {formatINR(delta)} ({isRising ? '+' : ''}
            {deltaPct.toFixed(1)}%) over selected window · Per {unit}
          </p>
          {(groundedWithWebSearch || sourceSummary) && (
            <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
              {sourceSummary
                ? `Sources: ${sourceSummary}`
                : 'Touch or hover graph to inspect dates'}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 sm:inline-flex items-center p-1 bg-slate-100 rounded-md w-full sm:w-auto shrink-0">
          {availableRanges.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRange(r);
                setHoverData(null);
              }}
              className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap text-center cursor-pointer ${
                effectiveRange === r
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r === '30_DAYS' ? '30 Days' : r === '2_MONTHS' ? '2 Months' : '3 Months'}
            </button>
          ))}
        </div>
      </div>

      {/* Crisp HTML readout row so mobile users always read exact values without squinting */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-3 py-2 mb-3 bg-slate-50 border border-slate-100 rounded-md text-xs">
        {hoverData ? (
          <div className="flex items-center gap-2 font-mono tabular-nums">
            <span className="text-slate-500">{hoverData.date}:</span>
            <span className="font-semibold text-slate-900">
              {formatINR(Math.round(hoverData.price))}/{unit}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-slate-600">
            <span>
              {data[0].date}: <strong className="text-slate-900">{formatINR(Math.round(startPrice))}</strong>
            </span>
            <span aria-hidden="true">→</span>
            <span>
              {data[data.length - 1].date}:{' '}
              <strong className="text-slate-900">{formatINR(Math.round(endPrice))}</strong>
            </span>
          </div>
        )}

        {mspPerUnit && (
          <span className="font-mono tabular-nums text-slate-700 font-medium">
            {mspLabel || `MSP: ${formatINR(Math.round(mspPerUnit))}/${unit}`}
          </span>
        )}
      </div>

      <div
        className="w-full relative select-none"
        onMouseLeave={() => setHoverData(null)}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto cursor-crosshair overflow-visible touch-pan-y"
          onMouseMove={handleMouseMove}
          onTouchStart={handleTouchPoint}
          onTouchMove={handleTouchPoint}
          onTouchEnd={() => setHoverData(null)}
          role="img"
          aria-label="Historical market price trend chart"
        >
          {/* Horizontal grid lines & Y axis */}
          {yTicks.map((val, i) => {
            const y = getY(val);
            return (
              <g key={i}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={width - paddingRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={paddingLeft - 8}
                  y={y}
                  textAnchor="end"
                  dominantBaseline="middle"
                  fontSize="12"
                  fill="#64748B"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {formatINR(Math.round(val))}
                </text>
              </g>
            );
          })}

          {/* Official MSP Reference Line */}
          {mspY !== null && mspPerUnit && (
            <g>
              <line
                x1={paddingLeft}
                y1={mspY}
                x2={width - paddingRight}
                y2={mspY}
                stroke="#0F172A"
                strokeWidth="1.25"
                strokeDasharray="5 4"
                opacity="0.65"
              />
              <text
                x={width - paddingRight}
                y={Math.max(14, mspY - 6)}
                textAnchor="end"
                fontSize="11"
                fill="#0F172A"
                fontWeight="600"
                fontFamily="IBM Plex Mono, monospace"
              >
                {mspLabel || `Official MSP ${formatINR(Math.round(mspPerUnit))}`}
              </text>
            </g>
          )}

          {/* Subtle Area Fill */}
          <path d={areaPath} fill={fillColor} fillOpacity="0.08" stroke="none" />

          {/* Main Trend Line */}
          <path
            d={linePath}
            fill="none"
            stroke={lineColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Start & End Points */}
          <circle
            cx={getX(0)}
            cy={getY(data[0].price)}
            r="3.5"
            fill={lineColor}
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          <circle
            cx={getX(data.length - 1)}
            cy={getY(data[data.length - 1].price)}
            r="4"
            fill={lineColor}
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />

          {/* Hover Indicator */}
          {hoverData && (
            <g>
              <line
                x1={hoverData.x}
                y1={paddingTop}
                x2={hoverData.x}
                y2={height - paddingBottom}
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <circle
                cx={hoverData.x}
                cy={hoverData.y}
                r="5"
                fill="#FFFFFF"
                stroke={lineColor}
                strokeWidth="2.5"
              />
            </g>
          )}

          {/* X Axis Labels */}
          <text
            x={paddingLeft}
            y={height - 10}
            textAnchor="start"
            fontSize="12"
            fill="#64748B"
            fontFamily="IBM Plex Mono, monospace"
          >
            {data[0].date}
          </text>
          <text
            x={paddingLeft + graphWidth / 2}
            y={height - 10}
            textAnchor="middle"
            fontSize="12"
            fill="#64748B"
            fontFamily="IBM Plex Mono, monospace"
          >
            {data[Math.floor(data.length / 2)].date}
          </text>
          <text
            x={width - paddingRight}
            y={height - 10}
            textAnchor="end"
            fontSize="12"
            fill="#64748B"
            fontFamily="IBM Plex Mono, monospace"
          >
            {data[data.length - 1].date}
          </text>
        </svg>

        {/* Desktop Floating Tooltip (clamped safely inside viewport) */}
        {hoverData && (
          <div
            className="hidden sm:block absolute bg-slate-900 text-white px-3 py-2 rounded-md shadow-md pointer-events-none z-20 whitespace-nowrap"
            style={{
              left: `${Math.min(82, Math.max(18, (hoverData.x / width) * 100))}%`,
              top: `${Math.max(24, (hoverData.y / height) * 100)}%`,
              transform: 'translate(-50%, -115%)',
            }}
          >
            <div className="text-[11px] text-slate-300 font-mono">{hoverData.date}</div>
            <div className="text-sm font-mono font-semibold tabular-nums">
              {formatINR(Math.round(hoverData.price))}/{unit}
            </div>
          </div>
        )}
      </div>

      {currentTrend.explanation && (
        <p className="mt-4 pt-3 border-t border-slate-100 text-sm text-slate-600 leading-relaxed">
          {currentTrend.explanation}
        </p>
      )}
    </section>
  );
};