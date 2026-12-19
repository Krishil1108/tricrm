import React from 'react';
import { Activity, AlertCircle } from 'lucide-react';

const getInitials = (text = '') => {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'TR';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const ActivityFeed = ({
  activities = [],
  loading = false,
  error = null,
  onSelectActivity,
  onRetry
}) => {
  return (
    <section className="tri-card tri-activity-card" aria-label="Recent activity">
      <div className="tri-card-header">
        <h2 className="tri-card-title">Recent activity</h2>
        {!loading && !error && activities.length > 0 && (
          <span className="tri-card-meta">Latest {activities.length}</span>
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
      ) : activities.length === 0 ? (
        <div className="tri-card-empty">
          <Activity size={18} strokeWidth={1.6} aria-hidden="true" />
          <span>No recent activity recorded yet.</span>
        </div>
      ) : (
        <ul className="tri-activity-list">
          {activities.map((act, idx) => {
            const actor = act.userName || act.performedBy || act.type || 'Team';
            const description = act.description || act.title || 'Activity logged';
            const timeAgo = act.timeAgo || 'Recently';

            return (
              <li key={act._id || idx}>
                <button
                  type="button"
                  className="tri-activity-row"
                  onClick={() => onSelectActivity?.(act)}
                >
                  <span className="tri-activity-avatar" aria-hidden="true">
                    {getInitials(actor)}
                  </span>
                  <span className="tri-activity-body">
                    <span className="tri-activity-desc">{description}</span>
                    <span className="tri-activity-time">{timeAgo}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default ActivityFeed;
