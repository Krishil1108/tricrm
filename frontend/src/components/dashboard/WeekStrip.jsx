import React, { useMemo } from 'react';
import { Calendar as CalendarIcon, AlertCircle, Clock } from 'lucide-react';

const EVENT_TONE = {
  meeting: 'tri-dot-indigo',
  deadline: 'tri-dot-danger',
  call: 'tri-dot-lime',
  review: 'tri-dot-amber'
};

const WeekStrip = ({
  events = [],
  loading = false,
  error = null,
  onDateSelect,
  onOpenCalendar,
  onRetry
}) => {
  const today = new Date();
  const todayKey = today.toDateString();

  // Build Mon-Sat strip for current week
  const weekDays = useMemo(() => {
    const base = new Date();
    const dayOfWeek = base.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMonday);

    const days = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dKey = d.toDateString();
      const dayEvents = events.filter((ev) => {
        const evDate = new Date(ev.dateTime || ev.date);
        return !isNaN(evDate) && evDate.toDateString() === dKey;
      });
      days.push({
        date: d,
        label: d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3),
        dayNum: d.getDate(),
        isToday: dKey === todayKey,
        hasEvent: dayEvents.length > 0
      });
    }
    return days;
  }, [events, todayKey]);

  const upcomingEvents = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return [...events]
      .filter((ev) => {
        const d = new Date(ev.dateTime || ev.date);
        return !isNaN(d) && d >= startOfToday && ev.status !== 'cancelled';
      })
      .sort((a, b) => new Date(a.dateTime || a.date) - new Date(b.dateTime || b.date))
      .slice(0, 4);
  }, [events]);

  return (
    <section className="tri-card tri-week-card" aria-label="This week schedule">
      <div className="tri-card-header">
        <h2 className="tri-card-title">This week</h2>
        <button
          type="button"
          className="tri-text-action"
          onClick={onOpenCalendar}
        >
          Open calendar
        </button>
      </div>

      {/* Mon-Sat Day Strip */}
      <div className="tri-week-strip" role="group" aria-label="Monday to Saturday">
        {weekDays.map((day) => (
          <button
            key={day.dayNum}
            type="button"
            className={`tri-week-day ${day.isToday ? 'today' : ''}`}
            onClick={() => onDateSelect?.(day.date)}
            aria-label={`${day.date.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}${day.hasEvent ? ', has scheduled events' : ''}`}
          >
            <span className="tri-week-day-name">{day.label}</span>
            <span className="tri-week-day-num tabular-nums">{day.dayNum}</span>
            {day.hasEvent && <span className="tri-week-day-dot" aria-hidden="true" />}
          </button>
        ))}
      </div>

      {/* Upcoming Real Events */}
      {loading ? (
        <div className="tri-list-skeleton">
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
      ) : upcomingEvents.length === 0 ? (
        <div className="tri-card-empty">
          <CalendarIcon size={18} strokeWidth={1.6} aria-hidden="true" />
          <span>No upcoming meetings or deadlines scheduled.</span>
        </div>
      ) : (
        <ul className="tri-events-list">
          {upcomingEvents.map((ev) => {
            const evDate = new Date(ev.dateTime || ev.date);
            const dateStr = evDate.toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short'
            });
            const timeStr = evDate.toLocaleTimeString('en-IN', {
              hour: '2-digit',
              minute: '2-digit'
            });
            const dotClass = EVENT_TONE[ev.type] || 'tri-dot-indigo';

            return (
              <li key={ev._id || `${ev.title}-${ev.dateTime}`}>
                <button
                  type="button"
                  className="tri-event-row"
                  onClick={onOpenCalendar}
                >
                  <span className={`tri-event-dot ${dotClass}`} aria-hidden="true" />
                  <span className="tri-event-info">
                    <span className="tri-event-title">{ev.title}</span>
                    <span className="tri-event-meta">
                      <Clock size={12} strokeWidth={1.6} aria-hidden="true" />
                      {dateStr}, {timeStr}
                    </span>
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

export default WeekStrip;
