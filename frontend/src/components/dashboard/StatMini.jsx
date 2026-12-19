import React from 'react';
import { useCountUp } from './formatters';

const StatMini = ({ label, value, loading, onClick, ariaLabel }) => {
  const animated = useCountUp(loading ? 0 : value, 800);
  const displayValue = loading ? '—' : Math.round(animated).toLocaleString('en-IN');

  return (
    <button
      type="button"
      className="tri-stat-mini"
      onClick={onClick}
      aria-label={ariaLabel || `${label}: ${value}`}
    >
      <span className="tri-stat-mini-value tabular-nums">{displayValue}</span>
      <span className="tri-stat-mini-label">{label}</span>
    </button>
  );
};

export default StatMini;
