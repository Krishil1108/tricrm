import React from 'react';
import { AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react';

const TONE_CLASS = {
  overdue: 'tri-pill-danger',
  week: 'tri-pill-amber',
  approval: 'tri-pill-indigo'
};

const AttentionList = ({
  items = [],
  loading = false,
  error = null,
  onSelectItem,
  onRetry
}) => {
  return (
    <section className="tri-card tri-attention-card" aria-label="Needs attention">
      <div className="tri-card-header">
        <h2 className="tri-card-title">Needs attention</h2>
        {!loading && !error && (
          <span className="tri-count-pill tabular-nums">{items.length}</span>
        )}
      </div>

      {loading ? (
        <div className="tri-list-skeleton">
          <div className="tri-skel tri-skel-row" />
          <div className="tri-skel tri-skel-row" />
          <div className="tri-skel tri-skel-row" />
        </div>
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
      ) : items.length === 0 ? (
        <div className="tri-card-empty">
          <CheckCircle2 size={20} strokeWidth={1.6} aria-hidden="true" />
          <span>All caught up — nothing urgent right now.</span>
        </div>
      ) : (
        <ul className="tri-attention-list">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="tri-attention-row"
                onClick={() => onSelectItem?.(item)}
              >
                <span className={`tri-status-pill ${TONE_CLASS[item.tone] || 'tri-pill-indigo'}`}>
                  {item.badge}
                </span>
                <span className="tri-attention-label">{item.label}</span>
                <span className="tri-attention-action">
                  {item.actionLabel || 'Review'}
                  <ChevronRight size={14} strokeWidth={1.8} aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default AttentionList;
