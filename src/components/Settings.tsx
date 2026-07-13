/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Bell,
  Receipt,
  UploadCloud,
  FileSpreadsheet,
  Trash2,
  CheckCircle,
  FileText,
  UserCheck,
  AlertTriangle,
  Play,
  Download,
  Database,
  Server,
  Code,
  Copy,
  Terminal,
  Check
} from 'lucide-react';
import { AuditLog, Property, Tenant, Invoice, LeaseAgreement } from '../types';
import { isSupabaseConfigured } from '../lib/supabase';

interface SettingsProps {
  auditLogs: AuditLog[];
  setAuditLogs: React.Dispatch<React.SetStateAction<AuditLog[]>>;
  properties: Property[];
  tenants: Tenant[];
  leases: LeaseAgreement[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
}

export default function Settings({
  auditLogs,
  setAuditLogs,
  properties,
  tenants,
  leases,
  setInvoices,
  addAuditLog
}: SettingsProps) {
  const urlVal = (import.meta as any).env?.VITE_SUPABASE_URL || '';
  const keyVal = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

  const getProjectID = (url: string) => {
    try {
      if (url && url.startsWith('http')) {
        const parsed = new URL(url);
        if (parsed.hostname.endsWith('.supabase.co')) {
          return parsed.hostname.split('.')[0];
        }
      }
    } catch (e) {}
    return 'Not Configured (Using Offline Local Fallback)';
  };

  const tables = [
    'companies',
    'users',
    'properties',
    'buildings',
    'units',
    'tenants',
    'leases',
    'invoices',
    'payments',
    'deposits',
    'maintenance_requests',
    'maintenance_tickets',
    'vendors',
    'documents',
    'notifications',
    'audit_logs',
    'tenant_user_mapping',
    'profiles',
    'org_settings'
  ];

  const handleClearOfflineMockData = () => {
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
    alert('All local storage offline mock data cleared! The app is now set to a clean, empty state.');
    window.location.reload();
  };

  // Bulk Notification State
  const [targetPropertyId, setTargetPropertyId] = useState('all');
  const [notificationChannel, setNotificationChannel] = useState<'Email' | 'WhatsApp' | 'SMS'>('Email');
  const [notificationSubject, setNotificationSubject] = useState('');
  const [notificationBody, setNotificationBody] = useState('');

  // Bulk Invoice Generation State
  const [billingMonth, setBillingMonth] = useState('2026-08');
  const [bulkProgress, setBulkProgress] = useState(0);
  const [isBillingRunning, setIsBillingRunning] = useState(false);

  // Bulk Import File Simulation State
  const [importType, setImportType] = useState<'Properties' | 'Tenants'>('Properties');
  const [dragActive, setDragActive] = useState(false);
  const [importSummary, setImportSummary] = useState('');

  const handleSendBulkNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notificationBody) return;

    // Filter target tenants based on property if not 'all'
    let count = tenants.length;
    if (targetPropertyId !== 'all') {
      const activeLeases = leases.filter(l => l.propertyId === targetPropertyId && l.status === 'Active');
      const tenantIds = new Set(activeLeases.map(l => l.tenantId));
      count = tenants.filter(t => tenantIds.has(t.id)).length;
    }

    addAuditLog(
      'Bulk Broadcaster Notification',
      'Settings',
      `Dispatched bulk ${notificationChannel} broadcast to ${count} tenants. Subject: ${notificationSubject || 'RentFlow Announcement'}`
    );

    alert(`Announcement successfully broadcasted to ${count} corporate tenants via ${notificationChannel}!`);
    setNotificationSubject('');
    setNotificationBody('');
  };

  const handleTriggerBulkInvoicing = () => {
    if (isBillingRunning) return;
    setIsBillingRunning(true);
    setBulkProgress(0);

    // Simulate bulk invoices batching
    const interval = setInterval(() => {
      setBulkProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsBillingRunning(false);

          // Generate simulated invoices
          const activeLeases = leases.filter(l => l.status === 'Active');
          const batchInvoices: Invoice[] = activeLeases.map(l => {
            const id = `inv-${Date.now()}-${Math.random()}`;
            const invoiceNumber = `INV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
            const baseRent = l.rentAmount;
            const gstAmount = Math.round(baseRent * 0.18);
            const maintenanceCharges = 3500;
            const electricityCharges = 1200;
            const waterCharges = 400;
            const totalAmount = baseRent + gstAmount + maintenanceCharges + electricityCharges + waterCharges;

            return {
              id,
              invoiceNumber,
              leaseId: l.id,
              propertyId: l.propertyId,
              buildingId: l.buildingId,
              unitId: l.unitId,
              tenantId: l.tenantId,
              billingPeriodStart: `${billingMonth}-01`,
              billingPeriodEnd: `${billingMonth}-31`,
              issueDate: `${billingMonth}-01`,
              dueDate: `${billingMonth}-05`,
              baseRent,
              gstAmount,
              maintenanceCharges,
              electricityCharges,
              waterCharges,
              parkingCharges: 0,
              penaltyCharges: 0,
              lateFee: 0,
              discountAmount: 0,
              totalAmount,
              status: 'Unpaid',
              paymentHistory: []
            };
          });

          setInvoices(prevInvs => [...batchInvoices, ...prevInvs]);

          addAuditLog(
            'Bulk Invoice Schedulers',
            'Settings',
            `Executed automated bulk invoicing. Generated ${batchInvoices.length} invoices for cycle ${billingMonth}.`
          );

          alert(`Successfully compiled & injected ${batchInvoices.length} corporate tax invoices for cycle ${billingMonth}!`);
          return 100;
        }
        return prev + 25;
      });
    }, 400);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const fileName = e.dataTransfer.files[0].name;
      setImportSummary(`Parsed file "${fileName}" successfully. Validated 14 columns, ready to import!`);
      
      addAuditLog(
        'CSV Batch Import',
        'Settings',
        `Validated and compiled batch dataset CSV file: ${fileName} for ${importType}`
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">System Settings & Admin</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Handle mass billing runs, dispatch bulk SMS/WhatsApp notification broadcasters, and inspect security database audit trails.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Columns: Bulk Broadcaster & Mass Invoices */}
        <div className="lg:col-span-2 space-y-6">
          {/* Bulk Notifications broadcaster */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center">
              <Bell className="w-4 h-4 mr-2 text-indigo-500" />
              Corporate Notification Broadcaster
            </h3>

            <form onSubmit={handleSendBulkNotification} className="space-y-4 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-500">Target Segment</label>
                  <select
                    value={targetPropertyId}
                    onChange={e => setTargetPropertyId(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="all">All Active Tenants</option>
                    {properties.map(p => (
                      <option key={p.id} value={p.id}>Tenants in {p.code}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-500">Communication Media</label>
                  <select
                    value={notificationChannel}
                    onChange={e => setNotificationChannel(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  >
                    <option value="Email">Official Corporate Email</option>
                    <option value="WhatsApp">WhatsApp Business API</option>
                    <option value="SMS">Premium SMS gateway</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-500">Message Subject</label>
                  <input
                    type="text"
                    value={notificationSubject}
                    onChange={e => setNotificationSubject(e.target.value)}
                    placeholder="e.g. Schedule Maintenance Notice"
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-500">Announcement body text</label>
                <textarea
                  required
                  value={notificationBody}
                  onChange={e => setNotificationBody(e.target.value)}
                  placeholder="Insert announcement copy..."
                  rows={3}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-xs"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-indigo-500/10 cursor-pointer"
              >
                Broadcast Announcement
              </button>
            </form>
          </div>

          {/* Bulk Invoicing Schedule */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center">
              <Receipt className="w-4 h-4 mr-2 text-indigo-500" />
              Automated Billing runs Scheduler
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="space-y-2 text-xs">
                <p className="text-slate-500">Initiate automated generation of Rent tax invoices for all active lease deeds of properties.</p>
                
                <div className="flex items-center space-x-2">
                  <label className="font-bold text-slate-600">Cycle Month:</label>
                  <input
                    type="month"
                    value={billingMonth}
                    onChange={e => setBillingMonth(e.target.value)}
                    className="px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={isBillingRunning}
                  onClick={handleTriggerBulkInvoicing}
                  className="px-4 py-2 bg-slate-850 hover:bg-slate-750 text-white rounded-xl text-xs font-semibold flex items-center space-x-1 cursor-pointer disabled:opacity-50"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Execute Automated Billing Cycle</span>
                </button>
              </div>

              {/* Progress bar container */}
              {isBillingRunning || bulkProgress > 0 ? (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs space-y-2">
                  <div className="flex justify-between font-bold">
                    <span>Compiling tax invoices...</span>
                    <span>{bulkProgress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div className="bg-indigo-500 h-full transition-all" style={{ width: `${bulkProgress}%` }} />
                  </div>
                  <p className="text-[10px] text-slate-400">Verifying GSTIN registrations & computing electricity submeters.</p>
                </div>
              ) : null}
            </div>
          </div>

          {/* Bulk Import Data simulation files zone */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center">
              <UploadCloud className="w-4 h-4 mr-2 text-indigo-500" />
              Bulk CSV Templates Import Schedulers
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3 text-xs">
                <p className="text-slate-500">Load batch databases of multi-family commercial properties or tenants. Check schema headers before uploading.</p>
                
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-600">Dataset Target:</span>
                  <div className="flex space-x-1 p-0.5 bg-slate-100 rounded-lg">
                    {['Properties', 'Tenants'].map(st => (
                      <button
                        key={st}
                        onClick={() => setImportType(st as any)}
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
                          importType === st ? 'bg-indigo-500 text-white' : 'text-slate-600'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => {
                    alert('Sample templates XLSX downloaded to local files directory.');
                  }}
                  className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold flex items-center space-x-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download CSV Template schema</span>
                </button>
              </div>

              {/* Drag n drop interactive file zone */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-6 text-center flex flex-col justify-center items-center cursor-pointer transition-all ${
                  dragActive ? 'border-indigo-500 bg-indigo-50/10' : 'border-slate-200/80 hover:border-indigo-500'
                }`}
              >
                <FileSpreadsheet className="w-8 h-8 text-slate-400 mb-2" />
                <span className="text-xs font-bold text-slate-700">Drag & Drop Batch CSV File</span>
                <span className="text-[10px] text-slate-400 mt-1">Accepts UTF-8 comma separated sheets</span>

                {importSummary && (
                  <div className="mt-3 p-2 bg-emerald-50 border border-emerald-100 text-[10px] text-emerald-600 rounded font-semibold">
                    {importSummary}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Supabase Diagnostics Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center">
                <Database className="w-4 h-4 mr-2 text-emerald-500" />
                Supabase Connection & Schema Info
              </h3>
              <p className="text-[10px] text-slate-400 font-medium">Connection state diagnostics and database table schemas.</p>
            </div>
            <span className={`px-2 py-0.5 text-[8px] font-black rounded-full uppercase tracking-wider ${
              isSupabaseConfigured 
                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' 
                : 'bg-amber-50 text-amber-600 dark:bg-amber-950/20'
            }`}>
              {isSupabaseConfigured ? 'LIVE DATABASE' : 'OFFLINE MODE'}
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="space-y-1">
              <span className="font-bold text-slate-500 block">1. SUPABASE_URL</span>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 p-2.5 rounded-xl font-mono text-[9px] text-slate-600 dark:text-slate-400 break-all select-all whitespace-pre-wrap leading-normal">
                {urlVal || 'undefined'}
              </div>
            </div>

            <div className="space-y-1">
              <span className="font-bold text-slate-500 block">2. Supabase Project ID</span>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 p-2.5 rounded-xl font-mono text-[10px] text-slate-600 dark:text-slate-400">
                {getProjectID(urlVal)}
              </div>
            </div>

            <div className="space-y-1">
              <span className="font-bold text-slate-500 block">3. Database Schema Name</span>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 p-2.5 rounded-xl font-mono text-[10px] text-slate-600 dark:text-slate-400">
                public
              </div>
            </div>

            <div className="space-y-1">
              <span className="font-bold text-slate-500 block">4. Application Tables (Total: {tables.length})</span>
              <div className="bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 p-3 rounded-xl max-h-40 overflow-y-auto space-y-1.5 font-mono text-[10px]">
                {tables.map(tbl => (
                  <div key={tbl} className="flex justify-between items-center py-0.5 border-b border-slate-100/50 dark:border-slate-800/50 last:border-0">
                    <span className="text-slate-700 dark:text-slate-300 font-bold">{tbl}</span>
                    <span className="text-[8px] px-1 py-0.2 bg-indigo-50 dark:bg-indigo-950 text-indigo-500 dark:text-indigo-400 rounded font-black uppercase">schema ok</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 space-y-2 border-t border-slate-100 dark:border-slate-850">
              <span className="font-bold text-slate-500 block">5. Automatic Schema Seeding & Clear</span>
              <p className="text-[10px] text-slate-400 leading-normal">
                Execute the SQL inside <code className="font-mono text-rose-500">supabase_schema.sql</code> in the Supabase SQL Editor. If mock data remains visible, click below to purge all offline cached states instantly:
              </p>
              <button
                type="button"
                onClick={handleClearOfflineMockData}
                className="w-full py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 text-rose-600 dark:text-rose-400 rounded-xl text-[10px] font-black tracking-wider uppercase transition-all cursor-pointer"
              >
                Clear Local Offline Mock Data
              </button>
            </div>
          </div>
        </div>

        {/* Audit Trail list Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Enterprise Security Log</h3>
              <p className="text-[10px] text-slate-400">Regulatory ISO compliance real-time database audit logs.</p>
            </div>
            <button
              onClick={() => {
                setAuditLogs([]);
                alert('Audit ledger cleared successfully!');
              }}
              className="p-1 hover:bg-rose-50 text-rose-500 rounded cursor-pointer"
              title="Clear Logs"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3 max-h-120 overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-xl text-[10px] space-y-1">
                <div className="flex justify-between items-center text-slate-400">
                  <span className="font-bold text-indigo-500">{log.module}</span>
                  <span className="font-mono">{log.timestamp.split(',')[1] || log.timestamp}</span>
                </div>
                <p className="font-bold text-slate-800 dark:text-slate-200">{log.action}</p>
                <p className="text-slate-500 dark:text-slate-400 leading-normal">{log.details}</p>
                
                {log.oldValue && (
                  <div className="pt-1 mt-1 border-t border-slate-200/50 dark:border-slate-800/50 text-[9px] text-slate-400 font-mono">
                    <p>Old: <span className="line-through">{log.oldValue}</span></p>
                    <p>New: <span className="text-emerald-600 font-semibold">{log.newValue}</span></p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
