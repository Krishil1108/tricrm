import React from 'react';
import { AlertCircle } from 'lucide-react';
import StatMini from './StatMini';
import { formatINR, formatIndianCompact, useCountUp } from './formatters';

const HeroCashCard = ({
  collected = 0,
  pending = 0,
  totalProjects = 0,
  totalClients = 0,
  totalAssociates = 0,
  totalExpenses = 0,
  loading = false,
  error = null,
  canViewAmounts = true,
  canViewStats = true,
  onNavigate,
  onRetry
}) => {
  const animatedCollected = useCountUp(loading ? 0 : collected, 1000);
  const compactCollected = formatIndianCompact(animatedCollected);
  const compactPending = formatIndianCompact(pending);

  const totalBilled = Math.max(collected + pending, 0);
  const collectedPct = totalBilled > 0 ? Math.round((collected / totalBilled) * 100) : 0;
  const pendingPct = totalBilled > 0 ? Math.max(0, 100 - collectedPct) : 0;

  if (error) {
    return (
      <section className="tri-hero-card tri-hero-error" aria-label="Cash position error">
        <div className="tri-card-error">
          <AlertCircle size={20} strokeWidth={1.6} aria-hidden="true" />
          <div>
            <h3>Unable to load cash position</h3>
            <p>{error}</p>
          </div>
          {onRetry && (
            <button type="button" className="tri-retry-btn" onClick={onRetry}>
              Retry
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="tri-hero-card" aria-label="Cash position summary">
      {/* Left: Cash Position */}
      <div className="tri-hero-left">
        <div className="tri-hero-eyebrow">
          <span className="tri-live-dot" aria-hidden="true" />
          <span>CASH POSITION · ALL PROJECTS</span>
        </div>

        {loading ? (
          <div className="tri-hero-skeleton">
            <div className="tri-skel tri-skel-hero-num" />
            <div className="tri-skel tri-skel-hero-sub" />
            <div className="tri-skel tri-skel-hero-bar" />
          </div>
        ) : canViewAmounts ? (
          <>
            <button
              type="button"
              className="tri-hero-amount-btn"
              onClick={() => onNavigate?.('/finance')}
              aria-label={`Revenue received ${formatINR(collected)}. Open Finance Overview`}
            >
              <span className="tri-hero-amount tabular-nums">
                {compactCollected.numberPart}
                {compactCollected.unit && (
                  <span className="tri-hero-unit"> {compactCollected.unit}</span>
                )}
              </span>
            </button>

            <div className="tri-hero-subline tabular-nums">
              collected · {formatINR(collected)}
            </div>

            <div
              className="tri-hero-bar-track"
              role="img"
              aria-label={`${collectedPct}% collected, ${pendingPct}% pending`}
              onClick={() => onNavigate?.('/finance')}
            >
              <div
                className="tri-hero-bar-collected"
                style={{ width: `${collectedPct}%` }}
              />
              <div
                className="tri-hero-bar-pending"
                style={{ width: `${pendingPct}%` }}
              />
            </div>

            <div className="tri-hero-bar-labels tabular-nums">
              <span className="tri-label-collected">{collectedPct}% collected</span>
              <span className="tri-label-pending">
                {compactPending.numberPart}
                {compactPending.unit ? ` ${compactPending.unit}` : ''} pending · {pendingPct}% of billed
              </span>
            </div>
          </>
        ) : (
          <div className="tri-hero-restricted">
            <span className="tri-hero-amount">Active Workspace</span>
            <p className="tri-hero-subline">
              Financial totals are restricted for your role. Select a module on the right to continue.
            </p>
          </div>
        )}
      </div>

      {/* Right: 2x2 Mini Stats Grid */}
      {canViewStats && (
        <div className="tri-hero-right" role="group" aria-label="Workspace counts">
          <StatMini
            label="PROJECTS"
            value={totalProjects}
            loading={loading}
            onClick={() => onNavigate?.('/projects')}
            ariaLabel={`Projects: ${totalProjects}. View all projects`}
          />
          <StatMini
            label="CLIENTS"
            value={totalClients}
            loading={loading}
            onClick={() => onNavigate?.('/clients')}
            ariaLabel={`Clients: ${totalClients}. View all clients`}
          />
          <StatMini
            label="ASSOCIATES"
            value={totalAssociates}
            loading={loading}
            onClick={() => onNavigate?.('/associates')}
            ariaLabel={`Active associates: ${totalAssociates}. View all associates`}
          />
          <StatMini
            label="EXPENSES LOGGED"
            value={totalExpenses}
            loading={loading}
            onClick={() => onNavigate?.('/expenses')}
            ariaLabel={`Expenses logged: ${totalExpenses}. View expenses`}
          />
        </div>
      )}
    </section>
  );
};

export default HeroCashCard;
