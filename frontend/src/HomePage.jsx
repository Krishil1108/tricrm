import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, X } from 'lucide-react';
import Calendar from './Calendar';
import ActionModal from './components/ActionModal';
import Watermark from './components/Watermark';
import HeroCashCard from './components/dashboard/HeroCashCard';
import AttentionList from './components/dashboard/AttentionList';
import WeekStrip from './components/dashboard/WeekStrip';
import TrendChart from './components/dashboard/TrendChart';
import ActivityFeed from './components/dashboard/ActivityFeed';
import TopClientsBar from './components/dashboard/TopClientsBar';
import { formatIndianCompact } from './components/dashboard/formatters';
import { useAuth } from './contexts/AuthContext';
import API_BASE_URL from './config/api';
import { getAuthHeader } from './utils/api';
import clientCache from './utils/clientCache';
import { dataEventManager, DATA_TYPES } from './services/dataEventManager';
import FinanceService from './services/FinanceService';
import ActivityService from './services/ActivityService';
import './components/dashboard/HomeDashboard.css';

const buildMonthlyCollectionsSeries = (projects = []) => {
  const now = new Date();
  const buckets = [];
  const bucketMap = new Map();

  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = {
      key,
      shortLabel: d.toLocaleDateString('en-IN', { month: 'short' }),
      label: d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
      amount: 0
    };
    buckets.push(bucket);
    bucketMap.set(key, bucket);
  }

  projects.forEach((proj) => {
    const payments = Array.isArray(proj.payments) ? proj.payments : [];
    payments.forEach((pay) => {
      const amt = Number(pay?.amount) || 0;
      if (amt <= 0 || !pay?.date) return;
      const pd = new Date(pay.date);
      if (isNaN(pd)) return;
      const key = `${pd.getFullYear()}-${String(pd.getMonth() + 1).padStart(2, '0')}`;
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.amount += amt;
      }
    });
  });

  return buckets;
};

const buildTopClients = (projects = []) => {
  const map = new Map();
  projects.forEach((proj) => {
    const clientObj = proj.clientId && typeof proj.clientId === 'object' ? proj.clientId : null;
    const id = clientObj?._id || proj.clientId || proj.clientName || 'unknown';
    const name = clientObj?.name || clientObj?.companyName || proj.clientName || 'Unnamed client';
    const revenue = Number(proj.totalReceivedFees) || 0;
    if (revenue <= 0) return;

    const existing = map.get(String(id)) || {
      id: clientObj?._id || null,
      name,
      revenue: 0,
      projectCount: 0
    };
    existing.revenue += revenue;
    existing.projectCount += 1;
    map.set(String(id), existing);
  });

  return Array.from(map.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);
};

const HomePage = () => {
  const navigate = useNavigate();
  const { hasPermission, hasModuleAccess, canViewStats, canViewAmounts } = useAuth();

  // Modal states
  const [selectedDate, setSelectedDate] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  // Hero stats
  const [stats, setStats] = useState({
    totalProjects: 0,
    totalClients: 0,
    totalAssociates: 0,
    totalExpenses: 0,
    totalRevenue: 0,
    pendingAmount: 0,
    loading: true,
    error: null
  });

  // Finance-derived data (trend, top clients, pending projects)
  const [financeData, setFinanceData] = useState({
    monthlySeries: [],
    topClients: [],
    pendingProjectsCount: 0,
    pendingReceiptsTotal: 0,
    loading: true,
    error: null
  });

  // Meetings / Week events
  const [meetings, setMeetings] = useState([]);
  const [meetingsLoading, setMeetingsLoading] = useState(true);
  const [meetingsError, setMeetingsError] = useState(null);

  // Expenses pending approval
  const [pendingExpensesCount, setPendingExpensesCount] = useState(0);

  // Activities
  const [activities, setActivities] = useState([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState(null);

  const fetchStats = useCallback(async (forceRefresh = false) => {
    try {
      setStats((prev) => ({ ...prev, loading: true, error: null }));
      const data = await clientCache.fetchWithCache(
        'dashboard-stats',
        async () => {
          const response = await fetch(`${API_BASE_URL}/dashboard-stats`, {
            headers: getAuthHeader()
          });
          if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
          }
          const result = await response.json();
          return result.data || result;
        },
        { forceRefresh }
      );

      setStats({
        totalProjects: data.totalProjects || 0,
        totalClients: data.totalClients || 0,
        totalAssociates: data.totalAssociates || 0,
        totalExpenses: data.totalExpenses || 0,
        totalRevenue: data.totalRevenue || 0,
        pendingAmount: data.pendingAmount || 0,
        loading: false,
        error: null
      });
    } catch (err) {
      console.error('Error fetching dashboard stats:', err);
      setStats((prev) => ({
        ...prev,
        loading: false,
        error: 'Could not load dashboard metrics.'
      }));
    }
  }, []);

  const fetchProjectsData = useCallback(async (forceRefresh = false) => {
    if (!hasModuleAccess('finance')) {
      setFinanceData((prev) => ({ ...prev, loading: false }));
      return;
    }
    try {
      setFinanceData((prev) => ({ ...prev, loading: true, error: null }));
      const res = await FinanceService.getAllProjects({}, { forceRefresh });
      const projects = Array.isArray(res) ? res : (res?.data || res?.projects || []);

      const pendingProjects = projects.filter((p) => {
        const finalized = Number(p.finalizedFees) || 0;
        const received = Number(p.totalReceivedFees) || 0;
        return finalized > received && p.status !== 'cancelled';
      });
      const pendingTotal = pendingProjects.reduce(
        (sum, p) => sum + Math.max(0, (Number(p.finalizedFees) || 0) - (Number(p.totalReceivedFees) || 0)),
        0
      );

      setFinanceData({
        monthlySeries: buildMonthlyCollectionsSeries(projects),
        topClients: buildTopClients(projects),
        pendingProjectsCount: pendingProjects.length,
        pendingReceiptsTotal: pendingTotal,
        loading: false,
        error: null
      });
    } catch (err) {
      console.error('Error fetching finance projects for dashboard:', err);
      setFinanceData((prev) => ({
        ...prev,
        loading: false,
        error: 'Could not load project collections.'
      }));
    }
  }, [hasModuleAccess]);

  const fetchMeetings = useCallback(async () => {
    try {
      setMeetingsLoading(true);
      setMeetingsError(null);
      const response = await fetch(`${API_BASE_URL}/meetings?limit=30&sort=dateTime`, {
        headers: getAuthHeader()
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      setMeetings(Array.isArray(data?.meetings) ? data.meetings : []);
    } catch (err) {
      console.error('Error fetching meetings:', err);
      setMeetings([]);
      setMeetingsError('Could not load schedule.');
    } finally {
      setMeetingsLoading(false);
    }
  }, []);

  const fetchPendingExpenses = useCallback(async () => {
    if (!hasModuleAccess('expenses')) return;
    try {
      const response = await fetch(`${API_BASE_URL}/expenses?limit=100`, {
        headers: getAuthHeader()
      });
      if (!response.ok) return;
      const payload = await response.json();
      const list = Array.isArray(payload) ? payload : (payload?.data || payload?.expenses || []);
      const pending = list.filter(
        (e) => e.status === 'pending' || e.approvalStatus === 'pending'
      );
      setPendingExpensesCount(pending.length);
    } catch {
      setPendingExpensesCount(0);
    }
  }, [hasModuleAccess]);

  const fetchActivities = useCallback(async () => {
    try {
      setActivitiesLoading(true);
      setActivitiesError(null);
      const data = await ActivityService.getRecentActivities(6);
      if (Array.isArray(data)) {
        setActivities(data.map((a) => ActivityService.formatActivityDescription(a)));
      } else {
        setActivities([]);
      }
    } catch (err) {
      console.error('Error fetching activities:', err);
      setActivities([]);
      setActivitiesError('Could not load recent activity.');
    } finally {
      setActivitiesLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchProjectsData();
    fetchMeetings();
    fetchPendingExpenses();
    fetchActivities();

    const refreshAll = () => {
      fetchStats(true);
      fetchProjectsData(true);
      fetchPendingExpenses();
      fetchActivities();
    };

    const unsubClients = dataEventManager.subscribe(DATA_TYPES.CLIENTS, refreshAll);
    const unsubAssociates = dataEventManager.subscribe(DATA_TYPES.ASSOCIATES, refreshAll);
    const unsubProjects = dataEventManager.subscribe(DATA_TYPES.PROJECTS, refreshAll);
    const unsubExpenses = dataEventManager.subscribe(DATA_TYPES.EXPENSES, refreshAll);

    const handleActivityEvt = () => fetchActivities();
    const handleMeetingEvt = () => {
      fetchMeetings();
      fetchActivities();
    };

    window.addEventListener('activityUpdated', handleActivityEvt);
    window.addEventListener('clientAdded', handleActivityEvt);
    window.addEventListener('noteAdded', handleActivityEvt);
    window.addEventListener('meetingScheduled', handleMeetingEvt);

    return () => {
      unsubClients();
      unsubAssociates();
      unsubProjects();
      unsubExpenses();
      window.removeEventListener('activityUpdated', handleActivityEvt);
      window.removeEventListener('clientAdded', handleActivityEvt);
      window.removeEventListener('noteAdded', handleActivityEvt);
      window.removeEventListener('meetingScheduled', handleMeetingEvt);
    };
  }, [fetchStats, fetchProjectsData, fetchMeetings, fetchPendingExpenses, fetchActivities]);

  // Build real Needs Attention items
  const attentionItems = [];
  if (financeData.pendingProjectsCount > 0) {
    const compact = formatIndianCompact(financeData.pendingReceiptsTotal);
    attentionItems.push({
      id: 'pending-receipts',
      tone: 'overdue',
      badge: 'Overdue',
      label: `${financeData.pendingProjectsCount} projects with ${compact.numberPart}${compact.unit ? ` ${compact.unit}` : ''} pending`,
      actionLabel: 'Review',
      path: '/projects'
    });
  }

  const now = new Date();
  const nextWeek = new Date();
  nextWeek.setDate(now.getDate() + 7);
  const weekMeetingsCount = meetings.filter((m) => {
    const d = new Date(m.dateTime || m.date);
    return !isNaN(d) && d >= now && d <= nextWeek && m.status !== 'cancelled';
  }).length;

  if (weekMeetingsCount > 0) {
    attentionItems.push({
      id: 'week-schedule',
      tone: 'week',
      badge: 'This week',
      label: `${weekMeetingsCount} scheduled ${weekMeetingsCount === 1 ? 'meeting' : 'meetings'} in the next 7 days`,
      actionLabel: 'Open',
      onClick: () => setIsCalendarOpen(true)
    });
  }

  if (pendingExpensesCount > 0) {
    attentionItems.push({
      id: 'pending-expenses',
      tone: 'approval',
      badge: 'Approval',
      label: `${pendingExpensesCount} ${pendingExpensesCount === 1 ? 'expense' : 'expenses'} awaiting approval`,
      actionLabel: 'Review',
      path: '/expenses'
    });
  }

  const quickActions = [
    hasModuleAccess('finance') && {
      label: 'Project',
      onClick: () => navigate('/projects', { state: { openAddModal: true } })
    },
    hasModuleAccess('clients') && {
      label: 'Client',
      onClick: () => navigate('/clients', { state: { openAddModal: true } })
    },
    hasModuleAccess('expenses') && {
      label: 'Expense',
      onClick: () => navigate('/expenses', { state: { openAddModal: true } })
    },
    {
      label: 'Note',
      onClick: () => navigate('/notes', { state: { openAddModal: true } })
    }
  ].filter(Boolean);

  const handleDateSelect = (date) => {
    setSelectedDate(date);
    setIsCalendarOpen(false);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedDate(null);
    fetchMeetings();
  };

  return (
    <div className="tri-dashboard-page">
      {/* 1. Hero Cash Position Card */}
      <HeroCashCard
        collected={stats.totalRevenue}
        pending={stats.pendingAmount}
        totalProjects={stats.totalProjects}
        totalClients={stats.totalClients}
        totalAssociates={stats.totalAssociates}
        totalExpenses={stats.totalExpenses}
        loading={stats.loading}
        error={stats.error}
        canViewAmounts={canViewAmounts('home')}
        canViewStats={canViewStats('home')}
        onNavigate={(path) => navigate(path)}
        onRetry={() => fetchStats(true)}
      />

      {/* 2. Quick Action Chips */}
      {hasPermission('home', 'quick_actions') && quickActions.length > 0 && (
        <div className="tri-quick-chips" role="group" aria-label="Quick actions">
          {quickActions.map((qa) => (
            <button
              key={qa.label}
              type="button"
              className="tri-chip-btn"
              onClick={qa.onClick}
            >
              <Plus size={14} strokeWidth={2} aria-hidden="true" />
              <span>{qa.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* 3. Three-Card Row (1.2fr / 1fr / 1fr) */}
      <div className="tri-three-row">
        <AttentionList
          items={attentionItems}
          loading={financeData.loading && meetingsLoading}
          error={financeData.error && meetingsError ? 'Unable to load attention items.' : null}
          onSelectItem={(item) => {
            if (item.onClick) {
              item.onClick();
            } else if (item.path) {
              navigate(item.path);
            }
          }}
          onRetry={() => {
            fetchProjectsData(true);
            fetchMeetings();
          }}
        />

        <WeekStrip
          events={meetings}
          loading={meetingsLoading}
          error={meetingsError}
          onDateSelect={handleDateSelect}
          onOpenCalendar={() => setIsCalendarOpen(true)}
          onRetry={fetchMeetings}
        />

        <TrendChart
          monthlySeries={financeData.monthlySeries}
          loading={financeData.loading}
          error={financeData.error}
          onDrillDown={() => navigate('/finance')}
          onRetry={() => fetchProjectsData(true)}
        />
      </div>

      {/* 4. Below the Fold: Recent Activity & Top Clients by Revenue */}
      <div className="tri-below-fold">
        <ActivityFeed
          activities={activities}
          loading={activitiesLoading}
          error={activitiesError}
          onSelectActivity={() => navigate('/projects')}
          onRetry={fetchActivities}
        />

        <TopClientsBar
          clients={financeData.topClients}
          loading={financeData.loading}
          error={financeData.error}
          onSelectClient={(client) => {
            if (client.id) {
              navigate(`/clients/${client.id}/projects`);
            } else {
              navigate('/clients');
            }
          }}
          onViewAll={() => navigate('/clients')}
          onRetry={() => fetchProjectsData(true)}
        />
      </div>

      {/* Full Month Calendar Modal */}
      {isCalendarOpen && (
        <div
          className="tri-modal-backdrop"
          onClick={() => setIsCalendarOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Full month calendar"
        >
          <div className="tri-calendar-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tri-calendar-modal-header">
              <h2>Schedule Calendar</h2>
              <button
                type="button"
                className="tri-modal-close-btn"
                onClick={() => setIsCalendarOpen(false)}
                aria-label="Close calendar"
              >
                <X size={18} strokeWidth={1.8} />
              </button>
            </div>
            <Calendar onDateSelect={handleDateSelect} />
          </div>
        </div>
      )}

      {/* Action Modal */}
      <ActionModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        selectedDate={selectedDate}
      />

      <Watermark />
    </div>
  );
};

export default HomePage;
