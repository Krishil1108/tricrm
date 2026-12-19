import React, { useState, useMemo } from 'react';
import { AlertCircle, TrendingUp } from 'lucide-react';
import { formatINR, formatIndianCompact } from './formatters';

const TrendChart = ({
  monthlySeries = [],
  loading = false,
  error = null,
  onDrillDown,
  onRetry
}) => {
  const [range, setRange] = useState('6M');
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const visibleData = useMemo(() => {
    const count = range === '6M' ? 6 : 12;
    return monthlySeries.slice(-count);
  }, [monthlySeries, range]);

  const totalRangeCollected = useMemo(
    () => visibleData.reduce((sum, d) => sum + (d.amount || 0), 0),
    [visibleData]
  );

  const compactTotal = formatIndianCompact(totalRangeCollected);

  // Build SVG coordinates
  const width = 340;
  const height = 136;
  const padX = 14;
  const padTop = 16;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(...visibleData.map((d) => d.amount || 0), 1);

  const points = useMemo(() => {
    if (visibleData.length === 0) return [];
    const stepX = visibleData.length > 1 ? plotW / (visibleData.length - 1) : 0;
    return visibleData.map((d, idx) => {
      const x = visibleData.length === 1 ? padX + plotW / 2 : padX + idx * stepX;
      const y = padTop + plotH - ((d.amount || 0) / maxVal) * plotH;
      return { ...d, x, y };
    });
  }, [visibleData, plotW, plotH, maxVal]);

  const linePath = useMemo(() => {
    if (points.length === 0) return '';
    return points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [points]);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  return (
    <section className="tri-card tri-trend-card" aria-label="Collections trend">
      <div className="tri-card-header">
        <div>
          <h2 className="tri-card-title">Collections trend</h2>
          {!loading && !error && (
            <div className="tri-trend-sub tabular-nums">
              {compactTotal.numberPart}
              {compactTotal.unit ? ` ${compactTotal.unit}` : ''} in last {range}
            </div>
          )}
        </div>

        <div className="tri-range-toggle" role="group" aria-label="Timeframe">
          {['6M', '12M'].map((opt) => (
            <button
              key={opt}
              type="button"
              className={`tri-range-btn ${range === opt ? 'active' : ''}`}
              onClick={() => {
                setRange(opt);
                setHoveredIdx(null);
              }}
              aria-pressed={range === opt}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="tri-skel tri-skel-chart" />
      ) : error ? (
        <div className="tri-card-empty">
          <AlertCircle size={18} strokeWidth={1.6} aria-hidden="true" />
          <span>{error}</span>
          {onRetry && (
            <button type="button" className="tri-text-action" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      ) : visibleData.length === 0 || totalRangeCollected === 0 ? (
        <div className="tri-card-empty">
          <TrendingUp size={18} strokeWidth={1.6} aria-hidden="true" />
          <span>No collections recorded in this period.</span>
        </div>
      ) : (
        <div
          className="tri-chart-wrap"
          onClick={onDrillDown}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onDrillDown?.();
            }
          }}
          aria-label={`Monthly collections line chart for last ${range}, total ${formatINR(totalRangeCollected)}. Click to view finance details.`}
        >
          {activePoint && (
            <div className="tri-chart-readout tabular-nums">
              <span className="tri-chart-readout-month">{activePoint.label}</span>
              <span className="tri-chart-readout-val">{formatINR(activePoint.amount)}</span>
            </div>
          )}

          <svg
            key={range}
            viewBox={`0 0 ${width} ${height}`}
            className="tri-trend-svg"
            role="img"
            aria-label={`Collections trend over ${range}`}
          >
            {/* Subtle horizontal baseline */}
            <line
              x1={padX}
              y1={padTop + plotH}
              x2={width - padX}
              y2={padTop + plotH}
              className="tri-chart-gridline"
            />
            <line
              x1={padX}
              y1={padTop + plotH / 2}
              x2={width - padX}
              y2={padTop + plotH / 2}
              className="tri-chart-gridline"
            />

            {/* Animated Line */}
            <path
              d={linePath}
              fill="none"
              className="tri-trend-path"
              pathLength="100"
            />

            {/* Points & X-axis labels */}
            {points.map((pt, idx) => {
              const isSelected = activePoint?.label === pt.label;
              const showLabel = range === '6M' || idx % 2 === 0 || idx === points.length - 1;
              return (
                <g
                  key={pt.label}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? 4.5 : 3}
                    className={`tri-trend-dot ${isSelected ? 'active' : ''}`}
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={12}
                    fill="transparent"
                    style={{ cursor: 'pointer' }}
                  />
                  {showLabel && (
                    <text
                      x={pt.x}
                      y={height - 6}
                      textAnchor="middle"
                      className="tri-chart-xlabel"
                    >
                      {pt.shortLabel}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
};

export default TrendChart;
