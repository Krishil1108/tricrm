import React from 'react';
import { Building2, AlertCircle } from 'lucide-react';
import { formatIndianCompact, formatINR } from './formatters';

const TopClientsBar = ({
  clients = [],
  loading = false,
  error = null,
  onSelectClient,
  onViewAll,
  onRetry
}) => {
  const maxRevenue = Math.max(...clients.map((c) => c.revenue || 0), 1);

  return (
    <section className="tri-card tri-top-clients-card" aria-label="Top clients by revenue">
      <div className="tri-card-header">
        <h2 className="tri-card-title">Top clients by revenue</h2>
        <button type="button" className="tri-text-action" onClick={onViewAll}>
          All clients
        </button>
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
      ) : clients.length === 0 ? (
        <div className="tri-card-empty">
          <Building2 size={18} strokeWidth={1.6} aria-hidden="true" />
          <span>No client revenue recorded yet.</span>
        </div>
      ) : (
        <ul className="tri-clients-bar-list">
          {clients.map((client) => {
            const pct = Math.max(4, Math.round(((client.revenue || 0) / maxRevenue) * 100));
            const compact = formatIndianCompact(client.revenue);

            return (
              <li key={client.id || client.name}>
                <button
                  type="button"
                  className="tri-client-bar-row"
                  onClick={() => onSelectClient?.(client)}
                  aria-label={`${client.name}: ${formatINR(client.revenue)} across ${client.projectCount} projects`}
                >
                  <div className="tri-client-bar-top">
                    <span className="tri-client-bar-name">{client.name}</span>
                    <span className="tri-client-bar-amount tabular-nums">
                      {compact.numberPart}
                      {compact.unit ? ` ${compact.unit}` : ''}
                    </span>
                  </div>
                  <div className="tri-client-bar-track">
                    <div
                      className="tri-client-bar-fill"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default TopClientsBar;
