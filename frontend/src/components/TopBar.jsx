import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Search, Plus, Bell, Sun, Moon, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import ActivityService from '../services/ActivityService';
import './TopBar.css';

const ROUTE_LABELS = {
  '/home': 'Home',
  '/clients': 'Clients',
  '/associates': 'Associates',
  '/projects': 'Projects',
  '/finance': 'Finance Overview',
  '/expenses': 'Expenses',
  '/analytics': 'Analytics',
  '/notes': 'Notes',
  '/settings': 'Settings',
  '/access-control': 'Users & Roles',
  '/user-management': 'Users',
  '/role-management': 'Roles & Permissions'
};

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

const formatTodayDate = () => {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};

const TopBar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, hasModuleAccess } = useAuth();
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading, setNotifLoading] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');

  const menuRef = useRef(null);
  const notifRef = useRef(null);

  const isHome = location.pathname === '/home' || location.pathname === '/';

  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', saved);
    setTheme(saved);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowNewMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('theme', next);
  };

  const handleToggleNotifications = async () => {
    const nextOpen = !showNotifications;
    setShowNotifications(nextOpen);
    setShowNewMenu(false);
    if (nextOpen && notifications.length === 0) {
      try {
        setNotifLoading(true);
        const recent = await ActivityService.getRecentActivities(6);
        if (Array.isArray(recent)) {
          setNotifications(recent.map((item) => ActivityService.formatActivityDescription(item)));
        }
      } catch {
        setNotifications([]);
      } finally {
        setNotifLoading(false);
      }
    }
  };

  const getBreadcrumbs = () => {
    const path = location.pathname;
    if (ROUTE_LABELS[path]) {
      return [{ label: 'Home', path: '/home' }, ...(path !== '/home' ? [{ label: ROUTE_LABELS[path] }] : [])];
    }
    if (/^\/clients\/[^/]+\/projects/.test(path)) {
      return [{ label: 'Home', path: '/home' }, { label: 'Clients', path: '/clients' }, { label: 'Client Projects' }];
    }
    if (/^\/associates\/[^/]+\/projects/.test(path)) {
      return [{ label: 'Home', path: '/home' }, { label: 'Associates', path: '/associates' }, { label: 'Associate Projects' }];
    }
    if (/^\/projects\/[^/]+$/.test(path)) {
      return [{ label: 'Home', path: '/home' }, { label: 'Projects', path: '/projects' }, { label: 'Project Details' }];
    }
    return [{ label: 'Home', path: '/home' }];
  };

  const breadcrumbs = getBreadcrumbs();

  const createOptions = [
    hasModuleAccess('finance') && { label: 'Project', action: () => navigate('/projects', { state: { openAddModal: true } }) },
    hasModuleAccess('clients') && { label: 'Client', action: () => navigate('/clients', { state: { openAddModal: true } }) },
    hasModuleAccess('expenses') && { label: 'Expense', action: () => navigate('/expenses', { state: { openAddModal: true } }) },
    { label: 'Note', action: () => navigate('/notes', { state: { openAddModal: true } }) }
  ].filter(Boolean);

  const rawName = user?.fullName || user?.username || 'there';
  const firstName = rawName.split(' ')[0];

  return (
    <header className={`app-topbar ${isHome ? 'app-topbar-home' : ''}`}>
      {isHome ? (
        <div className="topbar-home-greeting">
          <span className="topbar-date">{formatTodayDate()}</span>
          <h1 className="topbar-greeting-title">
            {getGreeting()}, {firstName}
          </h1>
        </div>
      ) : (
        <nav className="topbar-breadcrumbs" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <span className="topbar-crumb-sep">/</span>}
              {crumb.path && idx < breadcrumbs.length - 1 ? (
                <Link to={crumb.path} className="topbar-crumb-link">{crumb.label}</Link>
              ) : (
                <span className="topbar-crumb-current">{crumb.label}</span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      <div className="topbar-actions">
        <button
          type="button"
          className="topbar-search-pill"
          onClick={() => window.dispatchEvent(new CustomEvent('open-command-palette'))}
          aria-label="Open global search (Ctrl+K)"
        >
          <Search size={15} strokeWidth={1.6} aria-hidden="true" />
          <span className="topbar-search-text">Search projects, clients…</span>
          <kbd>Ctrl+K</kbd>
        </button>

        {/* Notifications Bell */}
        <div className="topbar-notif-wrap" ref={notifRef}>
          <button
            type="button"
            className="topbar-icon-btn"
            onClick={handleToggleNotifications}
            aria-label="Notifications"
            aria-expanded={showNotifications}
            title="Notifications"
          >
            <Bell size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>

          {showNotifications && (
            <div className="topbar-popover" role="region" aria-label="Recent notifications">
              <div className="topbar-popover-header">
                <span>Recent updates</span>
                <button
                  type="button"
                  className="topbar-popover-link"
                  onClick={() => {
                    setShowNotifications(false);
                    navigate('/projects');
                  }}
                >
                  View projects
                </button>
              </div>
              {notifLoading ? (
                <div className="topbar-popover-empty">Loading updates…</div>
              ) : notifications.length === 0 ? (
                <div className="topbar-popover-empty">No recent notifications.</div>
              ) : (
                <ul className="topbar-notif-list">
                  {notifications.map((item, idx) => (
                    <li key={item._id || idx} className="topbar-notif-item">
                      <span className="topbar-notif-title">{item.description || item.title || 'Update recorded'}</span>
                      <span className="topbar-notif-time">{item.timeAgo || 'Recently'}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Theme Toggle */}
        <button
          type="button"
          className="topbar-icon-btn"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {theme === 'dark' ? (
            <Sun size={18} strokeWidth={1.6} aria-hidden="true" />
          ) : (
            <Moon size={18} strokeWidth={1.6} aria-hidden="true" />
          )}
        </button>

        {/* + New Split Menu */}
        <div className="topbar-new-wrap" ref={menuRef}>
          <button
            type="button"
            className="topbar-new-btn"
            onClick={() => {
              setShowNewMenu((v) => !v);
              setShowNotifications(false);
            }}
            aria-expanded={showNewMenu}
            aria-haspopup="menu"
          >
            <Plus size={16} strokeWidth={2} aria-hidden="true" />
            <span>New</span>
            <ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
          </button>

          {showNewMenu && createOptions.length > 0 && (
            <div className="topbar-new-dropdown" role="menu">
              {createOptions.map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  className="topbar-new-item"
                  role="menuitem"
                  onClick={() => {
                    setShowNewMenu(false);
                    opt.action();
                  }}
                >
                  <Plus size={14} strokeWidth={1.8} aria-hidden="true" />
                  <span>New {opt.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopBar;
