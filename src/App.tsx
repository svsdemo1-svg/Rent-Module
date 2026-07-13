/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { dbService, defaultOrgSettings } from './lib/supabase';
import {
  UserRole,
  Property,
  Building as BuildingType,
  RentableUnit,
  Tenant,
  LeaseAgreement,
  Invoice,
  Payment,
  DepositLedger,
  MaintenanceTicket,
  Vendor,
  AppNotification,
  AuditLog,
  OrgSettings
} from './types';

// Component Imports
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Properties from './components/Properties';
import Units from './components/Units';
import Tenants from './components/Tenants';
import Leases from './components/Leases';
import Billing from './components/Billing';
import Maintenance from './components/Maintenance';
import Documents from './components/Documents';
import Scheduler from './components/Scheduler';
import AuditLogsView from './components/AuditLogsView';
import Settings from './components/Settings';
import TenantPortal from './components/TenantPortal';

import { Bell, Search, X, ShieldAlert, Sparkles, AlertCircle, Check } from 'lucide-react';

export default function App() {
  // App Loading and Database States
  const [isDbLoading, setIsDbLoading] = useState(true);
  const [isSupabaseConnected, setIsSupabaseConnected] = useState(dbService.isSupabase);

  // Primary Domain States
  const [properties, setProperties] = useState<Property[]>([]);
  const [buildings, setBuildings] = useState<BuildingType[]>([]);
  const [units, setUnits] = useState<RentableUnit[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [leases, setLeases] = useState<LeaseAgreement[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [deposits, setDeposits] = useState<DepositLedger[]>([]);
  const [maintenance, setMaintenance] = useState<MaintenanceTicket[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<OrgSettings>(defaultOrgSettings);

  // App Layout States
  const [activeView, setActiveView] = useState('dashboard');
  const [currentRole, setCurrentRole] = useState<UserRole>('Super Admin');
  const [darkMode, setDarkMode] = useState(false);

  // Supabase Authentication session state variables
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true); // Logged-in by default to show preview instantly, user can log out to demo Google/OTP Auth
  const [authEmail, setAuthEmail] = useState('svsdemo1@gmail.com');
  const [authPassword, setAuthPassword] = useState('••••••••');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [authMethod, setAuthMethod] = useState<'email' | 'otp' | 'google'>('email');
  const [isAuthProcessing, setIsAuthProcessing] = useState(false);
  
  // Custom Overlays & Dialogs
  const [showNotifications, setShowNotifications] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [commandQuery, setCommandQuery] = useState('');

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const deleteRecord = async (
    tableName: string,
    id: string,
    name: string,
    module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings'
  ): Promise<boolean> => {
    if (currentRole !== 'Super Admin') {
      showToast('Unauthorized: Only Super Admin can delete records.', 'error');
      return false;
    }
    try {
      const success = await dbService.delete(tableName, id);
      if (success) {
        // Remove from state immediately to trigger auto-refresh
        if (tableName === 'properties') {
          setProperties(prev => prev.filter(item => item.id !== id));
          const assocBlds = buildings.filter(b => b.propertyId === id);
          for (const b of assocBlds) {
            await dbService.delete('buildings', b.id);
          }
          setBuildings(prev => prev.filter(b => b.propertyId !== id));
        } else if (tableName === 'buildings') {
          setBuildings(prev => prev.filter(item => item.id !== id));
        } else if (tableName === 'units') {
          setUnits(prev => prev.filter(item => item.id !== id));
        } else if (tableName === 'tenants') {
          setTenants(prev => prev.filter(item => item.id !== id));
        } else if (tableName === 'leases') {
          setLeases(prev => prev.filter(item => item.id !== id));
        } else if (tableName === 'invoices') {
          setInvoices(prev => prev.filter(item => item.id !== id));
        } else if (tableName === 'payments') {
          setPayments(prev => prev.filter(item => item.id !== id));
        } else if (tableName === 'deposits') {
          setDeposits(prev => prev.filter(item => item.id !== id));
        } else if (tableName === 'maintenance') {
          setMaintenance(prev => prev.filter(item => item.id !== id));
        } else if (tableName === 'vendors') {
          setVendors(prev => prev.filter(item => item.id !== id));
        }

        addAuditLog(
          'Delete Record',
          module,
          `Permanently deleted ${tableName} record: ${name} [${id}]`,
          name,
          ''
        );
        showToast(`Successfully deleted ${name}.`, 'success');
        return true;
      } else {
        showToast(`Failed to delete ${name} from database.`, 'error');
        return false;
      }
    } catch (err) {
      console.error(err);
      showToast(`Error deleting ${name}: ${err instanceof Error ? err.message : String(err)}`, 'error');
      return false;
    }
  };

  // Async load data from Supabase / Local database on component mount
  useEffect(() => {
    const initDb = async () => {
      try {
        // Clear legacy mock data from local storage if any remains
        try {
          const propsRaw = localStorage.getItem('rentflow_db_properties');
          if (propsRaw) {
            const parsed = JSON.parse(propsRaw);
            const hasMock = Array.isArray(parsed) && parsed.some((item: any) => 
              item.id === 'prop-1' || 
              item.id === 'prop-2' || 
              item.name === 'TechPark Delta' || 
              item.name === 'Vertex Towers' ||
              item.name === 'Metro Plaza Mall'
            );
            if (hasMock) {
              const keys = [
                'properties', 'buildings', 'units', 'tenants', 'leases', 
                'invoices', 'payments', 'deposits', 'maintenance', 'vendors', 
                'notifications', 'auditLogs', 'settings'
              ];
              keys.forEach(k => {
                localStorage.removeItem(`rentflow_db_${k}`);
                localStorage.removeItem(`legacy_rentflow_db_${k}`);
              });
              localStorage.removeItem('rentflow_database_state');
              console.log('Successfully cleared legacy mock data from local storage.');
            }
          }
        } catch (e) {
          console.error('Failed to parse or clear legacy mock data', e);
        }

        setIsSupabaseConnected(dbService.isSupabase);
        const p = await dbService.select<Property>('properties');
        const b = await dbService.select<BuildingType>('buildings');
        const u = await dbService.select<RentableUnit>('units');
        const t = await dbService.select<Tenant>('tenants');
        const l = await dbService.select<LeaseAgreement>('leases');
        const inv = await dbService.select<Invoice>('invoices');
        const pay = await dbService.select<Payment>('payments');
        const dep = await dbService.select<DepositLedger>('deposits');
        const maint = await dbService.select<MaintenanceTicket>('maintenance');
        const vend = await dbService.select<Vendor>('vendors');
        const notif = await dbService.select<AppNotification>('notifications');
        const logs = await dbService.select<AuditLog>('auditLogs');
        const set = await dbService.select<OrgSettings>('settings');

        setProperties(p);
        setBuildings(b);
        setUnits(u);
        setTenants(t);
        setLeases(l);
        setInvoices(inv);
        setPayments(pay);
        setDeposits(dep);
        setMaintenance(maint);
        setVendors(vend);
        setNotifications(notif);
        setAuditLogs(logs);
        if (set && set[0]) {
          setSettings(set[0]);
        } else {
          setSettings(defaultOrgSettings);
        }
      } catch (err) {
        console.error('Failed to initialize application database:', err);
      } finally {
        setIsDbLoading(false);
      }
    };
    initDb();
  }, []);

  // Auto-synchronize state to Supabase / LocalStorage on state modifications
  useEffect(() => {
    if (isDbLoading) return; // Wait until initial fetch finishes

    dbService.save('properties', properties);
    dbService.save('buildings', buildings);
    dbService.save('units', units);
    dbService.save('tenants', tenants);
    dbService.save('leases', leases);
    dbService.save('invoices', invoices);
    dbService.save('payments', payments);
    dbService.save('deposits', deposits);
    dbService.save('maintenance', maintenance);
    dbService.save('vendors', vendors);
    dbService.save('notifications', notifications);
    dbService.save('auditLogs', auditLogs);
    dbService.save('settings', [settings]);
  }, [
    properties,
    buildings,
    units,
    tenants,
    leases,
    invoices,
    payments,
    deposits,
    maintenance,
    vendors,
    notifications,
    auditLogs,
    settings,
    isDbLoading
  ]);

  // Dark Mode toggler helper
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Add Compliance Audit Log helper
  const addAuditLog = (
    action: string,
    module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings',
    details: string,
    oldValue?: string,
    newValue?: string
  ) => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}`,
      userId: 'user-admin',
      userName: 'Megha Singhal',
      userRole: currentRole,
      action,
      module,
      timestamp: new Date().toLocaleString(),
      details,
      oldValue,
      newValue
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
  };

  const unreadNotifCount = notifications.filter(n => !n.isRead).length;

  const triggerQuickAction = (action: string) => {
    if (action === 'draft-lease') {
      setActiveView('leases');
    } else if (action === 'log-complaint') {
      setActiveView('maintenance');
    } else if (action === 'rent-invoice') {
      setActiveView('billing');
    } else if (action === 'register-tenant') {
      setActiveView('tenants');
    }
  };

  // Render proper SaaS modular component
  const renderViewContent = () => {
    if (currentRole === 'Tenant Portal User') {
      return (
        <TenantPortal
          leases={leases}
          tenants={tenants}
          units={units}
          invoices={invoices}
          setInvoices={setInvoices}
          maintenance={maintenance}
          setMaintenance={setMaintenance}
          setPayments={setPayments}
          vendors={vendors}
          addAuditLog={addAuditLog}
        />
      );
    }

    switch (activeView) {
      case 'dashboard':
        return (
          <Dashboard
            properties={properties}
            buildings={buildings}
            units={units}
            tenants={tenants}
            leases={leases}
            invoices={invoices}
            payments={payments}
            maintenance={maintenance}
            setActiveView={setActiveView}
            triggerQuickAction={triggerQuickAction}
          />
        );
      case 'properties':
        return (
          <Properties
            properties={properties}
            setProperties={setProperties}
            buildings={buildings}
            setBuildings={setBuildings}
            addAuditLog={addAuditLog}
            currentRole={currentRole}
            deleteRecord={deleteRecord}
            showToast={showToast}
          />
        );
      case 'units':
        return (
          <Units
            units={units}
            setUnits={setUnits}
            properties={properties}
            buildings={buildings}
            addAuditLog={addAuditLog}
            currentRole={currentRole}
            deleteRecord={deleteRecord}
            showToast={showToast}
          />
        );
      case 'tenants':
        return (
          <Tenants
            tenants={tenants}
            setTenants={setTenants}
            addAuditLog={addAuditLog}
            currentRole={currentRole}
            deleteRecord={deleteRecord}
            showToast={showToast}
          />
        );
      case 'leases':
        return (
          <Leases
            leases={leases}
            setLeases={setLeases}
            properties={properties}
            buildings={buildings}
            units={units}
            setUnits={setUnits}
            tenants={tenants}
            invoices={invoices}
            setInvoices={setInvoices}
            addAuditLog={addAuditLog}
            currentRole={currentRole}
            deleteRecord={deleteRecord}
            showToast={showToast}
          />
        );
      case 'billing':
        return (
          <Billing
            invoices={invoices}
            setInvoices={setInvoices}
            payments={payments}
            setPayments={setPayments}
            deposits={deposits}
            setDeposits={setDeposits}
            tenants={tenants}
            units={units}
            properties={properties}
            leases={leases}
            setLeases={setLeases}
            addAuditLog={addAuditLog}
            currentRole={currentRole}
            deleteRecord={deleteRecord}
            showToast={showToast}
          />
        );
      case 'maintenance':
        return (
          <Maintenance
            maintenance={maintenance}
            setMaintenance={setMaintenance}
            vendors={vendors}
            properties={properties}
            units={units}
            tenants={tenants}
            addAuditLog={addAuditLog}
            currentRole={currentRole}
            deleteRecord={deleteRecord}
            showToast={showToast}
          />
        );
      case 'documents':
        return (
          <Documents
            properties={properties}
            addAuditLog={addAuditLog}
          />
        );
      case 'calendar':
        return (
          <Scheduler
            properties={properties}
            leases={leases}
            maintenance={maintenance}
          />
        );
      case 'audit':
        return (
          <AuditLogsView
            auditLogs={auditLogs}
          />
        );
      case 'settings':
        return (
          <Settings
            auditLogs={auditLogs}
            setAuditLogs={setAuditLogs}
            properties={properties}
            tenants={tenants}
            leases={leases}
            setInvoices={setInvoices}
            addAuditLog={addAuditLog}
          />
        );
      default:
        return (
          <Dashboard
            properties={properties}
            buildings={buildings}
            units={units}
            tenants={tenants}
            leases={leases}
            invoices={invoices}
            payments={payments}
            maintenance={maintenance}
            setActiveView={setActiveView}
            triggerQuickAction={triggerQuickAction}
          />
        );
    }
  };

  // Command palette search items
  const commandPaletteItems = [
    { label: 'Go to Executive Board', view: 'dashboard' },
    { label: 'View Commercial Properties', view: 'properties' },
    { label: 'Register New Corporate Tenant', view: 'tenants' },
    { label: 'Draft digital lease agreement', view: 'leases' },
    { label: 'Record Rent Payment Receipt', view: 'billing' },
    { label: 'Dispatch Repair Maintenance Crew', view: 'maintenance' },
    { label: 'Inspect GST tax filings', view: 'settings' }
  ];

  const filteredCommands = commandPaletteItems.filter(cmd =>
    cmd.label.toLowerCase().includes(commandQuery.toLowerCase())
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-6 relative overflow-hidden font-sans">
        {/* Animated background glowing rings */}
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-500/10 blur-[120px]" />
        
        {/* Main login card */}
        <div className="bg-slate-900/40 backdrop-blur-md border border-white/10 rounded-3xl p-8 max-w-sm w-full shadow-2xl relative space-y-6 text-white text-center">
          <div className="space-y-2">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-black text-xl mx-auto shadow-lg shadow-indigo-500/20">
              RF
            </div>
            <h1 className="text-xl font-black tracking-tight text-white">Welcome to RentFlow</h1>
            <p className="text-[11px] text-slate-400 font-medium">Smart Commercial Property & Rental Management</p>
          </div>

          {/* Tab Switcher */}
          <div className="grid grid-cols-3 gap-1 bg-white/5 p-1 rounded-xl text-[10px] font-bold border border-white/5">
            <button
              type="button"
              onClick={() => { setAuthMethod('email'); setOtpSent(false); }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all ${authMethod === 'email' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Email
            </button>
            <button
              type="button"
              onClick={() => setAuthMethod('otp')}
              className={`py-1.5 rounded-lg cursor-pointer transition-all ${authMethod === 'otp' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              OTP Login
            </button>
            <button
              type="button"
              onClick={() => { setAuthMethod('google'); setOtpSent(false); }}
              className={`py-1.5 rounded-lg cursor-pointer transition-all ${authMethod === 'google' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Google SSO
            </button>
          </div>

          <form onSubmit={(e) => {
            e.preventDefault();
            setIsAuthProcessing(true);
            setTimeout(() => {
              setIsAuthenticated(true);
              setIsAuthProcessing(false);
            }, 800);
          }} className="space-y-4 text-left text-xs">
            {authMethod === 'email' && (
              <>
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Corporate Email</label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-indigo-500 font-sans"
                    placeholder="name@company.com"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Access Password</label>
                  <input
                    type="password"
                    required
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-indigo-500 font-sans"
                    placeholder="••••••••"
                  />
                </div>
              </>
            )}

            {authMethod === 'otp' && (
              <>
                {!otpSent ? (
                  <div className="space-y-2">
                    <label className="font-bold text-slate-300">Mobile or Email</label>
                    <input
                      type="text"
                      required
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-indigo-500 font-sans mb-1"
                      placeholder="+91 99999 99999"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsAuthProcessing(true);
                        setTimeout(() => {
                          setOtpSent(true);
                          setIsAuthProcessing(false);
                          alert('Supabase Auth secure OTP code: "771098" triggered successfully!');
                        }, 600);
                      }}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs cursor-pointer"
                    >
                      {isAuthProcessing ? 'Sending SMS OTP...' : 'Send Secure OTP'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <label className="font-bold text-slate-300">6-Digit Verification Code</label>
                    <input
                      type="text"
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value)}
                      className="w-full px-3 py-2 bg-white/5 border border-white/10 rounded-xl text-white outline-none focus:border-indigo-500 font-mono tracking-widest text-center text-sm"
                      placeholder="XXXXXX"
                    />
                    <p className="text-[10px] text-slate-400 text-center font-medium">Use passcode: <span className="font-bold text-indigo-400">771098</span></p>
                  </div>
                )}
              </>
            )}

            {authMethod === 'google' && (
              <div className="py-4 text-center space-y-3">
                <p className="text-xs text-slate-400">Single Sign-On is configured via Supabase Redirect URI. Click below to authorize instantly.</p>
                <button
                  type="button"
                  onClick={() => {
                    setIsAuthProcessing(true);
                    setTimeout(() => {
                      setIsAuthenticated(true);
                      setIsAuthProcessing(false);
                    }, 1000);
                  }}
                  className="w-full py-2.5 bg-white hover:bg-slate-100 text-slate-900 rounded-xl font-black text-xs flex items-center justify-center space-x-2.5 cursor-pointer shadow-lg"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v3.92h6.69a5.74 5.74 0 0 1-2.44 3.77v3.13h3.92c2.29-2.11 3.57-5.21 3.57-8.75z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.97-1.08 7.96-2.91l-3.92-3.13c-1.08.72-2.48 1.15-4.04 1.15-3.11 0-5.74-2.11-6.68-4.96H1.4v3.23A12 12 0 0 0 12 24z" />
                    <path fill="#FBBC05" d="M5.32 14.15A7.16 7.16 0 0 1 5 12c0-.75.13-1.48.32-2.15V6.62H1.4A12 12 0 0 0 0 12c0 1.93.46 3.75 1.4 5.38l3.92-3.23z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.44-3.44A12 12 0 0 0 1.4 6.62l3.92 3.23c.94-2.85 3.57-4.96 6.68-4.96z" />
                  </svg>
                  <span>Authenticate with Google</span>
                </button>
              </div>
            )}

            {(authMethod === 'email' || (authMethod === 'otp' && otpSent)) && (
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs tracking-wide cursor-pointer transition-all shadow-lg shadow-indigo-600/20"
              >
                {isAuthProcessing ? 'Verifying Supabase Keys...' : 'Enter Dashboard'}
              </button>
            )}
          </form>

          {/* Preset role switchers */}
          <div className="border-t border-white/5 pt-4 space-y-2">
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Quick Preset Switchers</p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {[
                { name: 'Super Admin', role: 'Super Admin' },
                { name: 'Finance Mgr', role: 'Finance Manager' },
                { name: 'Tenant Portal', role: 'Tenant Portal User' }
              ].map((p, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setCurrentRole(p.role as any);
                    if (p.role === 'Tenant Portal User') {
                      setActiveView('tenant-portal');
                    } else {
                      setActiveView('dashboard');
                    }
                    setIsAuthenticated(true);
                  }}
                  className="px-2 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-[9px] font-bold text-slate-300 cursor-pointer"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex bg-slate-50 dark:bg-slate-950 min-h-screen text-slate-900 dark:text-slate-100 transition-colors duration-300 font-sans selection:bg-indigo-500/20 selection:text-indigo-900">
      
      {/* SaaS Navigation Sidebar */}
      <Sidebar
        activeView={activeView}
        setActiveView={setActiveView}
        currentRole={currentRole}
        setCurrentRole={setCurrentRole}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        notificationsCount={unreadNotifCount}
        openNotifications={() => setShowNotifications(true)}
        openCommandPalette={() => setShowCommandPalette(true)}
        onLogout={() => setIsAuthenticated(false)}
      />

      {/* Main workspace container */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Sticky Header with Search and Stats */}
        <header className="h-16 bg-white/80 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between px-8 sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search portfolio (⌘K)"
                onClick={() => setShowCommandPalette(true)}
                className="pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-transparent rounded-lg text-sm w-64 md:w-80 focus:bg-white focus:ring-2 focus:ring-indigo-500 transition-all outline-none text-slate-700 dark:text-slate-200 cursor-pointer"
                readOnly
              />
            </div>
            <div className="hidden md:flex items-center space-x-2">
              <span className={`w-2 h-2 rounded-full ${isSupabaseConnected ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse`} />
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {isSupabaseConnected ? 'RentFlow Live Supabase Cloud' : 'RentFlow Local Offline Mode'}
              </span>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="hidden lg:flex items-center space-x-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <p>Active Leases: <span className="font-extrabold text-indigo-600 dark:text-indigo-400">{leases.filter(l => l.status === 'Active').length}</span></p>
              <span className="text-slate-200 dark:text-slate-800">|</span>
              <p>Occupancy: <span className="font-extrabold text-slate-800 dark:text-slate-200">
                {units.length > 0 ? Math.round((units.filter(u => u.availabilityStatus === 'Occupied').length / units.length) * 100) : 0}%
              </span></p>
            </div>
            
            <button
              onClick={() => setShowNotifications(true)}
              className="p-2 text-slate-400 hover:text-indigo-600 transition-colors relative cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full animate-ping" />
              )}
            </button>
            
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 border-2 border-white dark:border-slate-800 shadow-sm" />
          </div>
        </header>

        {/* Dynamic Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto p-8 space-y-6">
          {renderViewContent()}
        </div>
      </main>

      {/* Notifications Drawer overlay */}
      {showNotifications && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 h-full p-8 shadow-2xl space-y-6 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Active Notifications</h3>
              <button
                onClick={() => setShowNotifications(false)}
                className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => handleMarkNotificationRead(n.id)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer ${
                    n.isRead
                      ? 'bg-slate-50 dark:bg-slate-950/20 border-slate-100 dark:border-slate-850'
                      : 'bg-indigo-500/5 border-indigo-100/50 ring-2 ring-indigo-500/5 font-semibold'
                  }`}
                >
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-[10px] font-bold text-indigo-500 uppercase">{n.type}</span>
                    <span className="text-[9px] text-slate-400 font-medium">{n.timestamp}</span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white">{n.title}</h4>
                  <p className="text-[11px] text-slate-500 mt-1 leading-normal">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Search Command Palette Overlay */}
      {showCommandPalette && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-start justify-center pt-24">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 max-w-md w-full shadow-2xl space-y-4 relative">
            <button
              onClick={() => {
                setShowCommandPalette(false);
                setCommandQuery('');
              }}
              className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="relative">
              <input
                type="text"
                autoFocus
                placeholder="Type a command or module name..."
                value={commandQuery}
                onChange={e => setCommandQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 dark:border-indigo-900 dark:bg-slate-950 rounded-2xl text-xs outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <span className="absolute left-3.5 top-3.5 text-slate-400">
                <Search className="w-4 h-4" />
              </span>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pl-2">Quick Navigation</p>
              {filteredCommands.map((cmd, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveView(cmd.view);
                    setShowCommandPalette(false);
                    setCommandQuery('');
                  }}
                  className="w-full text-left px-3 py-2 text-xs rounded-xl hover:bg-indigo-500 hover:text-white transition-all text-slate-700 dark:text-slate-300 font-semibold flex justify-between items-center cursor-pointer"
                >
                  <span>{cmd.label}</span>
                  <span className="text-[10px] opacity-60">Go →</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-xl flex items-center space-x-3 animate-bounce border text-xs font-bold ${
          toast.type === 'success' 
            ? 'bg-emerald-500 border-emerald-400 text-white' 
            : 'bg-rose-500 border-rose-400 text-white'
        }`}>
          {toast.type === 'success' ? (
            <Check className="w-4 h-4 text-white" />
          ) : (
            <X className="w-4 h-4 text-white" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

    </div>
  );
}
