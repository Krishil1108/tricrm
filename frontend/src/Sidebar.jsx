import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  FolderKanban,
  Users,
  Handshake,
  Landmark,
  Receipt,
  TrendingUp,
  StickyNote,
  Settings,
  ShieldCheck,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  MoreHorizontal,
  ChevronUp,
  Plus,
  X
} from 'lucide-react';
import { useAuth } from './contexts/AuthContext';
import './Sidebar.css';

const Sidebar = ({ isExpanded, isOpen, toggleSidebar }) => {
  const expanded = isExpanded ?? isOpen ?? true;
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user, isAdmin, hasModuleAccess } = useAuth();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setMobileMoreOpen(false);
    setProfileMenuOpen(false);
  }, [location.pathname]);

  const navGroups = [
    {
      label: 'WORK',
      items: [
        { id: 'home', path: '/home', name: 'Home', Icon: Home },
        { id: 'projects', path: '/projects', name: 'Projects', module: 'finance', Icon: FolderKanban, matchPrefixes: ['/projects'] },
        { id: 'clients', path: '/clients', name: 'Clients', module: 'clients', Icon: Users, matchPrefixes: ['/clients'] },
        { id: 'associates', path: '/associates', name: 'Associates', module: 'associates', Icon: Handshake, matchPrefixes: ['/associates'] }
      ]
    },
    {
      label: 'MONEY',
      items: [
        { id: 'finance', path: '/finance', name: 'Finance', module: 'finance_dashboard', Icon: Landmark },
        { id: 'expenses', path: '/expenses', name: 'Expenses', module: 'expenses', Icon: Receipt },
        { id: 'analytics', path: '/analytics', name: 'Analytics', module: 'analytics', Icon: TrendingUp }
      ]
    },
    {
      label: 'ADMIN',
      items: [
        { id: 'notes', path: '/notes', name: 'Notes', Icon: StickyNote },
        { id: 'settings', path: '/settings', name: 'Settings', module: 'settings', Icon: Settings },
        {
          id: 'access-control',
          path: '/access-control',
          name: 'Users & Roles',
          module: 'admin',
          adminOnly: true,
          Icon: ShieldCheck,
          matchPrefixes: ['/user-management', '/role-management', '/access-control']
        }
      ]
    }
  ];

  const isItemVisible = (item) => {
    if (item.adminOnly && !isAdmin()) return false;
    if (item.module && !hasModuleAccess(item.module)) return false;
    return true;
  };

  const isItemActive = (item) => {
    if (location.pathname === item.path) return true;
    if (item.matchPrefixes?.some((prefix) => location.pathname.startsWith(prefix))) {
      return true;
    }
    return false;
  };

  const handleLogout = async () => {
    setProfileMenuOpen(false);
    setMobileMoreOpen(false);
    await logout();
    navigate('/login');
  };

  const displayName = user?.fullName || user?.username || 'Admin';
  const displayRole =
    user?.roleName ||
    (typeof user?.role === 'object' && user?.role !== null ? user.role.name : user?.role) ||
    'Administrator';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || 'TC';

  const allVisibleItems = navGroups.flatMap((g) => g.items.filter(isItemVisible));
  const primaryMobileIds = ['home', 'projects', 'finance'];
  const primaryMobileItems = primaryMobileIds
    .map((id) => allVisibleItems.find((i) => i.id === id))
    .filter(Boolean);

  return (
    <>
      <aside
        className={`tri-sidebar ${expanded ? 'expanded' : 'collapsed'}`}
        aria-label="Primary navigation"
      >
        {/* Brand Header */}
        <div className="tri-sidebar-header">
          <Link to="/home" className="tri-wordmark" aria-label="Trimity CRM Home">
            <span className="tri-wordmark-badge" aria-hidden="true">
              <span className="tri-lime-dot" />
            </span>
            {expanded && (
              <span className="tri-wordmark-text">
                Trimity<span className="tri-wordmark-accent">.CRM</span>
              </span>
            )}
          </Link>

          <button
            type="button"
            className="tri-collapse-btn"
            onClick={toggleSidebar}
            aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {expanded ? (
              <PanelLeftClose size={18} strokeWidth={1.6} />
            ) : (
              <PanelLeftOpen size={18} strokeWidth={1.6} />
            )}
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="tri-sidebar-nav">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter(isItemVisible);
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label} className="tri-nav-group">
                {expanded ? (
                  <div className="tri-nav-group-label">{group.label}</div>
                ) : (
                  <div className="tri-nav-group-divider" aria-hidden="true" />
                )}
                <ul className="tri-nav-list">
                  {visibleItems.map((item) => {
                    const active = isItemActive(item);
                    const IconComponent = item.Icon;
                    return (
                      <li key={item.id}>
                        <Link
                          to={item.path}
                          className={`tri-nav-item ${active ? 'active' : ''}`}
                          title={!expanded ? item.name : undefined}
                          aria-label={item.name}
                          aria-current={active ? 'page' : undefined}
                        >
                          <IconComponent
                            size={18}
                            strokeWidth={1.6}
                            className="tri-nav-icon"
                            aria-hidden="true"
                          />
                          {expanded && <span className="tri-nav-label">{item.name}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Pinned Bottom Profile Card */}
        <div className="tri-sidebar-footer" ref={profileRef}>
          {profileMenuOpen && (
            <div className="tri-profile-menu" role="menu">
              <div className="tri-profile-menu-meta">
                <span className="tri-profile-menu-name">{displayName}</span>
                <span className="tri-profile-menu-role">{displayRole}</span>
              </div>
              <button
                type="button"
                className="tri-profile-logout"
                onClick={handleLogout}
                role="menuitem"
              >
                <LogOut size={16} strokeWidth={1.6} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          )}

          <button
            type="button"
            className="tri-profile-card"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            aria-expanded={profileMenuOpen}
            aria-label="Account menu"
            title={!expanded ? `${displayName} (${displayRole})` : undefined}
          >
            <span className="tri-profile-avatar" aria-hidden="true">
              {initials}
            </span>
            {expanded && (
              <>
                <span className="tri-profile-info">
                  <span className="tri-profile-name">{displayName}</span>
                  <span className="tri-profile-role">{displayRole}</span>
                </span>
                <ChevronUp
                  size={16}
                  strokeWidth={1.6}
                  className={`tri-profile-chevron ${profileMenuOpen ? 'open' : ''}`}
                  aria-hidden="true"
                />
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile Floating + New Action */}
      <button
        type="button"
        className="tri-mobile-fab"
        onClick={() => navigate('/projects', { state: { openAddModal: true } })}
        aria-label="Create new project"
      >
        <Plus size={22} strokeWidth={2} aria-hidden="true" />
      </button>

      {/* Mobile Fixed Dark Bottom Tab Bar */}
      <nav className="tri-mobile-tabbar" aria-label="Mobile navigation">
        {primaryMobileItems.map((item) => {
          const active = isItemActive(item);
          const IconComponent = item.Icon;
          return (
            <Link
              key={item.id}
              to={item.path}
              className={`tri-mobile-tab ${active ? 'active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <IconComponent size={18} strokeWidth={1.6} aria-hidden="true" />
              <span>{item.name}</span>
            </Link>
          );
        })}
        <button
          type="button"
          className={`tri-mobile-tab ${mobileMoreOpen ? 'active' : ''}`}
          onClick={() => setMobileMoreOpen((prev) => !prev)}
          aria-expanded={mobileMoreOpen}
          aria-label="More navigation options"
        >
          <MoreHorizontal size={18} strokeWidth={1.6} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMoreOpen && (
        <div
          className="tri-mobile-sheet-backdrop"
          onClick={() => setMobileMoreOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="All navigation links"
        >
          <div className="tri-mobile-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="tri-mobile-sheet-header">
              <div className="tri-mobile-sheet-user">
                <span className="tri-profile-avatar">{initials}</span>
                <div>
                  <div className="tri-profile-name">{displayName}</div>
                  <div className="tri-profile-role">{displayRole}</div>
                </div>
              </div>
              <button
                type="button"
                className="tri-collapse-btn"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Close menu"
              >
                <X size={18} strokeWidth={1.6} />
              </button>
            </div>

            <div className="tri-mobile-sheet-grid">
              {allVisibleItems.map((item) => {
                const IconComponent = item.Icon;
                const active = isItemActive(item);
                return (
                  <Link
                    key={item.id}
                    to={item.path}
                    className={`tri-mobile-sheet-link ${active ? 'active' : ''}`}
                    onClick={() => setMobileMoreOpen(false)}
                  >
                    <IconComponent size={18} strokeWidth={1.6} aria-hidden="true" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>

            <button
              type="button"
              className="tri-mobile-sheet-logout"
              onClick={handleLogout}
            >
              <LogOut size={16} strokeWidth={1.6} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
