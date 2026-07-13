/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Building2,
  Grid,
  Users,
  FileText,
  Receipt,
  Wrench,
  Folder,
  Calendar,
  History,
  Settings,
  Bell,
  Sun,
  Moon,
  Sparkles,
  ShieldCheck,
  Search,
  UserCheck,
  LogOut
} from 'lucide-react';
import { UserRole } from '../types';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  notificationsCount: number;
  openNotifications: () => void;
  openCommandPalette: () => void;
  onLogout?: () => void;
}

export default function Sidebar({
  activeView,
  setActiveView,
  currentRole,
  setCurrentRole,
  darkMode,
  setDarkMode,
  notificationsCount,
  openNotifications,
  openCommandPalette,
  onLogout
}: SidebarProps) {
  const [showRoleMenu, setShowRoleMenu] = useState(false);

  const navigationItems = [
    { id: 'dashboard', label: 'Executive Board', icon: Grid, roles: ['Super Admin', 'Company Admin', 'Property Manager', 'Accountant', 'Maintenance Staff', 'Tenant', 'Owner', 'Vendor', 'Property Administrator', 'Rental Manager', 'Finance Manager', 'Office Staff', 'Maintenance Team', 'Tenant Portal User', 'Read Only Auditor'] },
    { id: 'properties', label: 'Properties', icon: Building2, roles: ['Super Admin', 'Company Admin', 'Property Manager', 'Property Administrator', 'Rental Manager', 'Read Only Auditor', 'Owner'] },
    { id: 'units', label: 'Rentable Units', icon: Grid, roles: ['Super Admin', 'Company Admin', 'Property Manager', 'Property Administrator', 'Rental Manager', 'Office Staff', 'Read Only Auditor', 'Owner', 'Tenant'] },
    { id: 'tenants', label: 'Tenants', icon: Users, roles: ['Super Admin', 'Company Admin', 'Property Manager', 'Property Administrator', 'Rental Manager', 'Office Staff', 'Read Only Auditor'] },
    { id: 'leases', label: 'Leases', icon: FileText, roles: ['Super Admin', 'Company Admin', 'Property Manager', 'Property Administrator', 'Rental Manager', 'Read Only Auditor', 'Tenant', 'Owner'] },
    { id: 'billing', label: 'Billing & Payments', icon: Receipt, roles: ['Super Admin', 'Company Admin', 'Accountant', 'Finance Manager', 'Read Only Auditor', 'Tenant'] },
    { id: 'maintenance', label: 'Maintenance Tickets', icon: Wrench, roles: ['Super Admin', 'Company Admin', 'Property Manager', 'Property Administrator', 'Rental Manager', 'Office Staff', 'Maintenance Team', 'Maintenance Staff', 'Read Only Auditor', 'Tenant', 'Vendor'] },
    { id: 'documents', label: 'Documents', icon: Folder, roles: ['Super Admin', 'Company Admin', 'Property Manager', 'Accountant', 'Property Administrator', 'Rental Manager', 'Finance Manager', 'Office Staff', 'Read Only Auditor', 'Tenant', 'Owner'] },
    { id: 'calendar', label: 'Scheduler', icon: Calendar, roles: ['Super Admin', 'Company Admin', 'Property Manager', 'Property Administrator', 'Rental Manager', 'Finance Manager', 'Office Staff', 'Read Only Auditor'] },
    { id: 'audit', label: 'System Logs', icon: History, roles: ['Super Admin', 'Company Admin', 'Read Only Auditor'] },
    { id: 'settings', label: 'Settings', icon: Settings, roles: ['Super Admin', 'Company Admin', 'Property Administrator'] },
  ];

  const rolesList: UserRole[] = [
    'Super Admin',
    'Company Admin',
    'Property Manager',
    'Accountant',
    'Maintenance Staff',
    'Tenant',
    'Owner',
    'Vendor',
    'Property Administrator',
    'Rental Manager',
    'Finance Manager',
    'Office Staff',
    'Maintenance Team',
    'Tenant Portal User',
    'Read Only Auditor'
  ];

  // Filters based on roles
  const allowedNav = navigationItems.filter(item => item.roles.includes(currentRole));

  return (
    <aside className="w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between h-screen sticky top-0 z-40 transition-colors duration-300">
      {/* Brand & Logo */}
      <div className="p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
            RF
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800 dark:text-white">
            RentFlow
          </span>
        </div>

        {/* Global Search Button / Trigger Command Palette */}
        <button
          onClick={openCommandPalette}
          className="w-full flex items-center justify-between px-3 py-2 text-xs text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 transition-all mb-4 cursor-pointer"
        >
          <span className="flex items-center space-x-2">
            <Search className="w-3.5 h-3.5" />
            <span>Search Command...</span>
          </span>
          <kbd className="px-1.5 py-0.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-[9px] font-mono shadow-sm">
            ⌘K
          </kbd>
        </button>

        {/* User Role Quick Switcher (Beautiful Interactive Overlay) */}
        <div className="relative mb-6">
          <button
            onClick={() => setShowRoleMenu(!showRoleMenu)}
            className="w-full flex items-center justify-between p-3 bg-indigo-50/50 dark:bg-indigo-950/20 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-xl border border-indigo-100/50 dark:border-indigo-900/30 transition-all text-left"
          >
            <div className="flex items-center space-x-2.5">
              <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                <UserCheck className="w-4 h-4" />
              </div>
              <div className="truncate">
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">Viewing as Role</p>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{currentRole}</p>
              </div>
            </div>
            <span className="text-[10px] text-indigo-500 font-bold bg-indigo-100/60 dark:bg-indigo-900/40 px-1.5 py-0.5 rounded-md">
              Switch
            </span>
          </button>

          {showRoleMenu && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setShowRoleMenu(false)} />
              <div className="absolute left-0 right-0 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 p-1 max-h-64 overflow-y-auto animate-fade-in">
                <div className="p-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-100 dark:border-slate-700 mb-1">
                  Available Roles
                </div>
                {rolesList.map((role) => (
                  <button
                    key={role}
                    onClick={() => {
                      setCurrentRole(role);
                      if (role === 'Tenant Portal User') {
                        setActiveView('tenant-portal');
                      } else if (activeView === 'tenant-portal') {
                        setActiveView('dashboard');
                      }
                      setShowRoleMenu(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-all flex items-center justify-between ${
                      currentRole === role
                        ? 'bg-indigo-500 text-white font-semibold shadow-sm'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span>{role}</span>
                    {currentRole === role && <ShieldCheck className="w-3.5 h-3.5 text-white" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Navigation Section */}
        {currentRole !== 'Tenant Portal User' && (
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2">Modules</p>
            {allowedNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {currentRole === 'Tenant Portal User' && (
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3 mb-2">Tenant Board</p>
            <button
              onClick={() => setActiveView('tenant-portal')}
              className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeView === 'tenant-portal'
                  ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Grid className={`w-4 h-4 ${activeView === 'tenant-portal' ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
              <span>Tenant Portal</span>
            </button>
          </div>
        )}
      </div>

      {/* Footer Controls (Theme, Notifications, Profile) */}
      <div className="p-6 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center justify-between mb-4">
          {/* Theme Switcher */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-indigo-500" />}
          </button>

          {/* Notifications Trigger */}
          <button
            onClick={openNotifications}
            className="p-2 bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all relative cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {notificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] flex items-center justify-center font-bold animate-pulse">
                {notificationsCount}
              </span>
            )}
          </button>

          {/* Sparkles / Dynamic Insight Indicator */}
          <div className="p-2 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-xl border border-purple-200/50 dark:border-purple-900/30">
            <Sparkles className="w-4 h-4 animate-pulse" />
          </div>
        </div>

        {/* Current User Metadata */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 truncate">
            <img
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
              alt="User profile"
              className="w-10 h-10 rounded-xl object-cover ring-2 ring-indigo-500/20"
            />
            <div className="truncate">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Megha Singhal</h4>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium truncate">svsdemo1@gmail.com</p>
            </div>
          </div>
          {onLogout && (
            <button
              onClick={onLogout}
              className="p-1.5 text-slate-450 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-all cursor-pointer flex-shrink-0"
              title="Sign Out Session"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
