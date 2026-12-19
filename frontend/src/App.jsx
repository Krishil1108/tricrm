import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './App.css';
import './styles/theme.css';
import './components/ui/ui.css';
import './styles/appShell.css';
import { CompanyProvider } from './CompanyContext';
import { AppModeProvider } from './contexts/AppModeContext';
import { AuthProvider } from './contexts/AuthContext';
import { LoadingProvider } from './contexts/LoadingContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './ProtectedRoute';
import PublicRoute from './PublicRoute';
import DefaultRoute from './DefaultRoute';
import ErrorBoundary from './components/ErrorBoundary';
import TableSkeleton from './components/common/TableSkeleton';
import TopBar from './components/TopBar';

// QueryClient instance for @tanstack/react-query (used in FinanceDashboard and elsewhere)
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,       // treat data fresh for 30s
      gcTime: 5 * 60_000,      // keep unused cache for 5 min
      retry: 1,                // only retry once on failure
      refetchOnWindowFocus: false,
    },
  },
});

// Lazy load all route components for code splitting and faster initial load
const LoginPage = lazy(() => import('./LoginPage'));
const ForgotPasswordPage = lazy(() => import('./ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./ResetPasswordPage'));
const Sidebar = lazy(() => import('./Sidebar'));
const HomePage = lazy(() => import('./HomePage'));
const ClientsPage = lazy(() => import('./ClientsPage'));
const ClientProjectsPage = lazy(() => import('./ClientProjectsPage'));
const AssociatesPage = lazy(() => import('./AssociatesPage'));
const AssociateProjectsPage = lazy(() => import('./AssociateProjectsPage'));
const SettingsPage = lazy(() => import('./SettingsPage'));
const ProjectPage = lazy(() => import('./ProjectPage'));
const ProjectDetailPage = lazy(() => import('./ProjectDetailPage'));
const AccessControlPage = lazy(() => import('./AccessControlPage'));
const AnalyticsDashboard = lazy(() => import('./AnalyticsDashboard'));
const FinanceDashboard   = lazy(() => import('./FinanceDashboard'));
const ExpensesPage       = lazy(() => import('./ExpensesPage'));
const AIAssistant        = lazy(() => import('./components/AIAssistant/AIAssistant'));
const CommandPalette     = lazy(() => import('./components/CommandPalette/CommandPalette'));
const NotesPage          = lazy(() => import('./NotesPage'));
const NotFoundPage       = lazy(() => import('./NotFoundPage'));

function App() {
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);

  // Apply saved theme immediately on mount so dark mode persists across reloads
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  // Hide the HTML loading screen the moment React mounts — no overlap with Suspense
  useEffect(() => {
    const el = document.getElementById('loading-screen');
    if (el) {
      el.classList.add('hidden');
      setTimeout(() => { el.style.display = 'none'; }, 300);
    }
  }, []);

  const toggleSidebar = () => {
    setIsSidebarExpanded(!isSidebarExpanded);
  };

  return (
    <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
    <Router>
      <AuthProvider>
        <LoadingProvider>
          <CompanyProvider>
            <AppModeProvider>
              <ToastProvider>
                <Suspense fallback={<div style={{ padding: '24px' }}><TableSkeleton rows={8} /></div>}>
                  <Routes>
                    {/* Public route - Login */}
                    <Route path="/login" element={
                      <PublicRoute>
                        <LoginPage />
                      </PublicRoute>
                    } />

                    {/* Public routes - Password Recovery */}
                    <Route path="/forgot-password" element={
                      <PublicRoute>
                        <ForgotPasswordPage />
                      </PublicRoute>
                    } />
                    <Route path="/reset-password/:token" element={
                      <PublicRoute>
                        <ResetPasswordPage />
                      </PublicRoute>
                    } />
                    <Route path="/reset-password" element={
                      <PublicRoute>
                        <ResetPasswordPage />
                      </PublicRoute>
                    } />
                    
                    {/* Full-screen project detail page - No sidebar */}
                    <Route 
                      path="/projects/:projectId" 
                      element={
                        <ProtectedRoute requireModule="finance">
                          <ProjectDetailPage />
                        </ProtectedRoute>
                      } 
                    />

                    {/* Full-screen client projects page - No sidebar */}
                    <Route
                      path="/clients/:clientId/projects"
                      element={
                        <ProtectedRoute requireModule="clients">
                          <ClientProjectsPage />
                        </ProtectedRoute>
                      }
                    />

                    {/* Full-screen associate projects page - No sidebar */}
                    <Route
                      path="/associates/:associateId/projects"
                      element={
                        <ProtectedRoute requireModule="associates">
                          <AssociateProjectsPage />
                        </ProtectedRoute>
                      }
                    />
                    
                    {/* Protected routes with layout */}
                    <Route
                      path="/*"
                      element={
                        <ProtectedRoute>
                          <div className="App">
                            <Sidebar 
                              isExpanded={isSidebarExpanded} 
                              toggleSidebar={toggleSidebar}
                            />
                            
                            <div className={`main-content ${isSidebarExpanded ? 'sidebar-expanded' : 'sidebar-collapsed'}`}>
                            <TopBar />
                            <Routes>
                            <Route path="/" element={<DefaultRoute />} />
                            
                            <Route 
                              path="/home" 
                              element={
                                <ProtectedRoute requireModule="home">
                                  <HomePage />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/clients" 
                              element={
                                <ProtectedRoute requireModule="clients">
                                  <ClientsPage />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/associates" 
                              element={
                                <ProtectedRoute requireModule="associates">
                                  <AssociatesPage />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/projects" 
                              element={
                                <ProtectedRoute requireModule="finance">
                                  <ProjectPage />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/analytics" 
                              element={
                                <ProtectedRoute requireModule="analytics">
                                  <AnalyticsDashboard />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/finance" 
                              element={
                                <ProtectedRoute requireModule="finance_dashboard">
                                  <FinanceDashboard />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/expenses" 
                              element={
                                <ProtectedRoute requireModule="expenses">
                                  <ExpensesPage />
                                </ProtectedRoute>
                              } 
                            />

                            
                            <Route 
                              path="/settings"
                              element={
                                <ProtectedRoute requireModule="settings">
                                  <SettingsPage />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/notes" 
                              element={
                                <ProtectedRoute>
                                  <NotesPage />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/access-control" 
                              element={
                                <ProtectedRoute requireAdmin>
                                  <AccessControlPage defaultTab="users" />
                                </ProtectedRoute>
                              } 
                            />

                            <Route 
                              path="/user-management" 
                              element={
                                <ProtectedRoute requireAdmin>
                                  <AccessControlPage defaultTab="users" />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route 
                              path="/role-management" 
                              element={
                                <ProtectedRoute requireAdmin>
                                  <AccessControlPage defaultTab="roles" />
                                </ProtectedRoute>
                              } 
                            />
                            
                            <Route path="*" element={<NotFoundPage />} />
                          </Routes>
                        </div>
                        {/* Global AI Assistant & Command Palette */}
                        <AIAssistant />
                        <CommandPalette />
                      </div>
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </Suspense>
            </ToastProvider>
          </AppModeProvider>
        </CompanyProvider>
      </LoadingProvider>
    </AuthProvider>
    </Router>
    </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;