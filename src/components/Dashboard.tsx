/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Building2,
  TrendingUp,
  Percent,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  DollarSign,
  Briefcase,
  Layers,
  Sparkles,
  ArrowRight,
  Plus,
  HelpCircle,
  FileSpreadsheet,
  Wrench,
  Send,
  MessageSquare,
  Bot,
  Calendar
} from 'lucide-react';
import {
  Property,
  Building,
  RentableUnit,
  Tenant,
  LeaseAgreement,
  Invoice,
  Payment,
  MaintenanceTicket
} from '../types';

interface DashboardProps {
  properties: Property[];
  buildings: Building[];
  units: RentableUnit[];
  tenants: Tenant[];
  leases: LeaseAgreement[];
  invoices: Invoice[];
  payments: Payment[];
  maintenance: MaintenanceTicket[];
  setActiveView: (view: string) => void;
  triggerQuickAction: (action: string) => void;
}

export default function Dashboard({
  properties,
  buildings,
  units,
  tenants,
  leases,
  invoices,
  payments,
  maintenance,
  setActiveView,
  triggerQuickAction
}: DashboardProps) {
  const [insightTimeframe, setInsightTimeframe] = useState<'30' | '90' | '365'>('30');
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  // Payment Date Filter State
  const [paymentDateFilter, setPaymentDateFilter] = useState('');

  const filteredPayments = payments.filter(p => {
    if (!paymentDateFilter) return true;
    return p.paymentDate === paymentDateFilter;
  });

  // RentFlow AI Copilot States & Handler
  const [copilotTab, setCopilotTab] = useState<'predictions' | 'chat'>('chat');
  const [copilotQuery, setCopilotQuery] = useState('');
  const [chatHistory, setChatHistory] = useState<{ sender: 'user' | 'gemini'; text: string }[]>([
    { sender: 'gemini', text: "Hello! I am your RentFlow AI Copilot. I have analyzed your entire commercial portfolio, properties, active leases, units, and tenant ledgers. Ask me anything!\n\nExamples:\n- 'Summarize our Noida office leases.'\n- 'Draft an email requesting overdue payment.'\n- 'Which rentable unit has the highest base rent?'" }
  ]);
  const [isCopilotLoading, setIsCopilotLoading] = useState(false);

  const handleAskCopilot = async (customQuery?: string) => {
    const queryToSubmit = customQuery || copilotQuery;
    if (!queryToSubmit.trim()) return;

    const userMsg = { sender: 'user' as const, text: queryToSubmit };
    setChatHistory(prev => [...prev, userMsg]);
    setCopilotQuery('');
    setIsCopilotLoading(true);

    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType: 'portfolio-query',
          details: queryToSubmit,
          context: {
            properties,
            units,
            leases,
            tenants
          }
        })
      });
      const data = await response.json();
      if (data.success) {
        setChatHistory(prev => [...prev, { sender: 'gemini' as const, text: data.text }]);
      } else {
        setChatHistory(prev => [...prev, { sender: 'gemini' as const, text: `Sorry, I couldn't process that query: ${data.text || 'Offline/Key unconfigured.'}` }]);
      }
    } catch (err: any) {
      setChatHistory(prev => [...prev, { sender: 'gemini' as const, text: `Error contacting the AI agent: ${err.message}` }]);
    } finally {
      setIsCopilotLoading(false);
    }
  };

  // Statistics calculations
  const totalProperties = properties.length;
  const totalBuildings = buildings.length;
  const totalUnits = units.length;

  const occupiedUnitsCount = units.filter(u => u.availabilityStatus === 'Occupied').length;
  const vacantUnitsCount = units.filter(u => u.availabilityStatus === 'Vacant').length;
  const reservedUnitsCount = units.filter(u => u.availabilityStatus === 'Reserved').length;
  const maintenanceUnitsCount = units.filter(u => u.availabilityStatus === 'Under Maintenance').length;

  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnitsCount / totalUnits) * 100) : 0;

  // Finance calculations
  const totalSecurityDepositsHeld = leases
    .filter(l => l.status === 'Active')
    .reduce((sum, l) => sum + l.securityDeposit, 0);

  // Invoiced amounts this month (July 2026)
  const currentMonthInvoices = invoices.filter(inv => inv.issueDate.startsWith('2026-07'));
  const totalInvoicedAmount = currentMonthInvoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const paidInvoicedAmount = currentMonthInvoices
    .filter(inv => inv.status === 'Paid')
    .reduce((sum, inv) => sum + inv.totalAmount, 0) +
    currentMonthInvoices
      .filter(inv => inv.status === 'Partially Paid')
      .reduce((sum, inv) => sum + (inv.paymentHistory ? inv.paymentHistory.reduce((s, p) => s + p.amount, 0) : 0), 0);

  const collectionEfficiency = totalInvoicedAmount > 0 ? Math.round((paidInvoicedAmount / totalInvoicedAmount) * 100) : 0;

  const outstandingRent = invoices
    .filter(inv => inv.status === 'Unpaid' || inv.status === 'Overdue' || inv.status === 'Partially Paid')
    .reduce((sum, inv) => {
      const alreadyPaid = inv.paymentHistory ? inv.paymentHistory.reduce((s, p) => s + p.amount, 0) : 0;
      return sum + (inv.totalAmount - alreadyPaid);
    }, 0);

  // Maintenance counts
  const activeMaintenanceCount = maintenance.filter(m => m.status === 'Open' || m.status === 'In Progress').length;
  const criticalMaintenanceCount = maintenance.filter(m => m.priority === 'Critical' && m.status !== 'Closed').length;

  // Upcoming leases expiring soon (within 12 months)
  const expiringSoonCount = leases.filter(l => {
    if (l.status !== 'Active') return false;
    const end = new Date(l.endDate);
    const today = new Date('2026-07-11');
    const diffTime = end.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 && diffDays <= 365;
  }).length;

  // Check if we have any actual data in the database
  const hasAnyInvoicesOrPayments = invoices.length > 0 || payments.length > 0 || properties.length > 0;

  // Dynamic monthly cashflow calculation based on live payments and invoices/maintenance tickets
  const getMonthlyData = () => {
    const months = [
      { key: '2026-02', label: 'Feb' },
      { key: '2026-03', label: 'Mar' },
      { key: '2026-04', label: 'Apr' },
      { key: '2026-05', label: 'May' },
      { key: '2026-06', label: 'Jun' },
      { key: '2026-07', label: 'Jul' }
    ];

    return months.map(m => {
      // Income = Sum of payments made in this month
      const monthPayments = payments.filter(p => p.paymentDate.startsWith(m.key));
      const income = monthPayments.reduce((sum, p) => sum + p.amount, 0);

      // Expenses = Sum of estimated or actual cost of maintenance tickets completed/resolved/reported in this month
      const monthMaint = maintenance.filter(t => {
        const reportedDate = t.reportedAt || '';
        const completionDate = t.completionDate || '';
        return reportedDate.includes(m.key) || completionDate.includes(m.key);
      });
      const expenses = monthMaint.reduce((sum, t) => sum + (t.actualCost || t.estimatedCost || 0), 0);

      return {
        month: m.label,
        income: hasAnyInvoicesOrPayments ? income : 0,
        expenses: hasAnyInvoicesOrPayments ? expenses : 0
      };
    });
  };

  const monthlyCashflowData = getMonthlyData();

  const maxIncome = Math.max(...monthlyCashflowData.map(d => d.income));

  return (
    <div className="space-y-6">
      {/* Header Banner with Premium Gradient */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 shadow-xl border border-slate-800 dark:border-slate-800">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-gradient-to-br from-indigo-500/20 to-purple-500/0 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-8 left-1/3 w-64 h-64 bg-gradient-to-tr from-pink-500/10 to-indigo-500/0 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-400/20 text-indigo-400 text-[10px] font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              <span>Executive Dashboard v4.1</span>
            </span>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              Welcome back, RentFlow Admin
            </h2>
            <p className="text-sm text-indigo-200/80 mt-1 max-w-xl">
              Real-time workspace logs for RentFlow Commercial Properties. Today is July 11, 2026. All building systems are operating fully.
            </p>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => triggerQuickAction('create-lease')}
              className="px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-500/20 transition-all flex items-center space-x-2 border border-indigo-400/30 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Lease Agreement</span>
            </button>
            <button
              onClick={() => triggerQuickAction('log-complaint')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl border border-slate-700 hover:border-slate-600 transition-all flex items-center space-x-2 cursor-pointer"
            >
              <Wrench className="w-4 h-4" />
              <span>File Complaint</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid of Core Animated Statistic Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        
        {/* KPI: Properties Summary */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start">
              <p className="text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase tracking-wider">Active Properties</p>
              <div className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {totalProperties > 0 ? totalProperties : "0"}
              </h2>
              <span className="text-indigo-500 text-xs font-semibold">
                {totalBuildings > 0 ? `+${totalBuildings} bldgs` : "0 bldgs"}
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1 mt-4 rounded-full overflow-hidden">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: totalProperties > 0 ? '75%' : '0%' }}></div>
          </div>
        </div>

        {/* KPI: Rentable Units */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start">
              <p className="text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase tracking-wider">Occupancy Rate</p>
              <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                <Percent className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {totalUnits > 0 ? `${occupancyRate}%` : "0%"}
              </h2>
              <span className="text-emerald-500 text-xs font-semibold">
                {totalUnits > 0 ? `${occupiedUnitsCount}/${totalUnits} Leased` : "No Units Available"}
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1 mt-4 rounded-full overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full" style={{ width: totalUnits > 0 ? `${occupancyRate}%` : '0%' }}></div>
          </div>
        </div>

        {/* KPI: Collection Efficiency */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start">
              <p className="text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase tracking-wider">Collection Eff.</p>
              <div className="p-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <h2 className="text-2xl font-black text-slate-800 dark:text-slate-100">
                {totalInvoicedAmount > 0 ? `${collectionEfficiency}%` : "0%"}
              </h2>
              <span className="text-amber-500 text-xs font-semibold">
                {totalInvoicedAmount > 0 ? `₹${(paidInvoicedAmount / 100000).toFixed(1)}L of ₹${(totalInvoicedAmount / 100000).toFixed(1)}L` : "No Invoices"}
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1 mt-4 rounded-full overflow-hidden">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: totalInvoicedAmount > 0 ? `${collectionEfficiency}%` : '0%' }}></div>
          </div>
        </div>

        {/* KPI: Outstanding Receivables */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start">
              <p className="text-slate-500 dark:text-slate-400 text-[11px] font-bold uppercase tracking-wider">Outstanding Rent</p>
              <div className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between mt-2">
              <h2 className="text-2xl font-black text-rose-600 dark:text-rose-400">
                {outstandingRent > 0 ? `₹${(outstandingRent / 100000).toFixed(2)}L` : "0"}
              </h2>
              <span className="text-rose-500 text-xs font-semibold">
                {leases.length > 0 ? `${expiringSoonCount} Expiring` : "0 Expiring"}
              </span>
            </div>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1 mt-4 rounded-full overflow-hidden">
            <div className="bg-rose-500 h-full rounded-full" style={{ width: outstandingRent > 0 ? '45%' : '0%' }}></div>
          </div>
        </div>

      </div>

      {/* Main Core Modules: Charts & AI Insights Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Section 1: Financial & Cash Flow Analytics Chart (SVG Graphic) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">Rent Income & Collection Flow</h4>
              <p className="text-xs text-slate-400 dark:text-slate-500">6-Month operational comparison (Income vs Maintenance Expenses)</p>
            </div>
            <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg text-[10px] font-bold tracking-wider">
              ₹ INR Value
            </span>
          </div>

          {/* Interactive SVG Bar Chart */}
          <div className="relative h-64 flex items-end justify-between px-2 pt-6 border-b border-slate-100 dark:border-slate-800">
            {/* Overlay if there is no data */}
            {!hasAnyInvoicesOrPayments && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/70 dark:bg-slate-900/70 backdrop-blur-[1px] z-30">
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No records found</p>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Add property ledgers or billing entries to construct timeline analytics.</p>
              </div>
            )}

            {/* Guide Gridlines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-4">
              <div className="w-full border-t border-slate-100 dark:border-slate-800/50 text-[9px] text-slate-400 pt-0.5">₹12.0L</div>
              <div className="w-full border-t border-slate-100 dark:border-slate-800/50 text-[9px] text-slate-400 pt-0.5">₹8.0L</div>
              <div className="w-full border-t border-slate-100 dark:border-slate-800/50 text-[9px] text-slate-400 pt-0.5">₹4.0L</div>
              <div className="w-full text-[9px] text-slate-400 pt-0.5">₹0</div>
            </div>

            {/* Bars */}
            {monthlyCashflowData.map((data, idx) => {
              const incomeHeight = (data.income / 1200000) * 100; // Relative to 12.0L cap
              const expensesHeight = (data.expenses / 1200000) * 100;
              const isHovered = hoveredBarIndex === idx;

              return (
                <div
                  key={data.month}
                  className="relative flex flex-col items-center flex-1 group z-10"
                  onMouseEnter={() => setHoveredBarIndex(idx)}
                  onMouseLeave={() => setHoveredBarIndex(null)}
                >
                  {/* Tooltip on Hover */}
                  {isHovered && (
                    <div className="absolute -top-16 bg-slate-900 text-white rounded-lg p-2.5 shadow-xl text-[10px] z-50 pointer-events-none min-w-[120px] border border-slate-700 animate-fade-in">
                      <p className="font-bold text-indigo-400">{data.month} Rent Metrics</p>
                      <p className="mt-1">Income: <span className="font-bold text-emerald-400">₹{(data.income / 100000).toFixed(2)}L</span></p>
                      <p>Expense: <span className="font-bold text-rose-400">₹{(data.expenses / 100000).toFixed(2)}L</span></p>
                    </div>
                  )}

                  <div className="flex items-end space-x-1.5 h-44 w-full justify-center">
                    {/* Income Bar */}
                    <div
                      style={{ height: `${Math.min(incomeHeight, 100)}%` }}
                      className={`w-4 sm:w-6 bg-gradient-to-t from-indigo-500 to-indigo-400 dark:from-indigo-600 dark:to-indigo-400 rounded-t-md transition-all duration-300 ${
                        isHovered ? 'brightness-110 shadow-lg' : 'opacity-90'
                      }`}
                    />
                    {/* Expense Bar */}
                    <div
                      style={{ height: `${Math.min(expensesHeight, 100)}%` }}
                      className={`w-4 sm:w-6 bg-gradient-to-t from-slate-400 to-slate-300 dark:from-slate-700 dark:to-slate-600 rounded-t-md transition-all duration-300 ${
                        isHovered ? 'brightness-110 shadow-lg' : 'opacity-90'
                      }`}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 mt-2">{data.month}</span>
                </div>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex justify-center items-center space-x-6 mt-4">
            <div className="flex items-center space-x-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-indigo-500" />
              <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold">Rent Collections</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3.5 h-3.5 rounded-sm bg-slate-400 dark:bg-slate-700" />
              <span className="text-xs text-slate-600 dark:text-slate-300 font-semibold">Facility Expenses (HVAC, Tax)</span>
            </div>
          </div>
        </div>

        {/* Section 2: AI Rent Forecast & Occupancy Prediction Engine */}
        <div className="bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 rounded-3xl p-6 border border-indigo-950 text-white shadow-xl flex flex-col justify-between min-h-[420px]">
          <div className="space-y-4 flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="flex items-center space-x-2 px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-[9px] font-bold tracking-widest uppercase">
                <Sparkles className="w-3 h-3 text-indigo-400" />
                <span>RentFlow AI Hub</span>
              </span>
              
              {copilotTab === 'predictions' && (
                <div className="flex space-x-1.5">
                  <button
                    onClick={() => setInsightTimeframe('30')}
                    className={`px-2 py-0.5 text-[9px] font-extrabold rounded-md transition-all cursor-pointer ${
                      insightTimeframe === '30' ? 'bg-indigo-500 text-white' : 'bg-white/10 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    30D
                  </button>
                  <button
                    onClick={() => setInsightTimeframe('90')}
                    className={`px-2 py-0.5 text-[9px] font-extrabold rounded-md transition-all cursor-pointer ${
                      insightTimeframe === '90' ? 'bg-indigo-500 text-white' : 'bg-white/10 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    90D
                  </button>
                </div>
              )}
            </div>

            {/* Premium Tab Bar */}
            <div className="grid grid-cols-2 bg-slate-950/40 p-1 rounded-xl border border-white/5">
              <button
                onClick={() => setCopilotTab('chat')}
                className={`py-1.5 text-[10px] font-extrabold rounded-lg transition-all cursor-pointer text-center ${
                  copilotTab === 'chat' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                AI PORTFOLIO COPILOT
              </button>
              <button
                onClick={() => setCopilotTab('predictions')}
                className={`py-1.5 text-[10px] font-extrabold rounded-lg transition-all cursor-pointer text-center ${
                  copilotTab === 'predictions' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
                }`}
              >
                PREDICTIVE SIGNALS
              </button>
            </div>

            {/* Tab Contents */}
            {copilotTab === 'chat' ? (
              <div className="flex-1 flex flex-col justify-between space-y-3">
                {/* Chat Message Stream */}
                <div className="max-h-56 overflow-y-auto space-y-2.5 p-3.5 bg-slate-950/30 rounded-2xl border border-white/5 text-[11px] leading-relaxed scrollbar-thin scrollbar-thumb-indigo-500/30 scrollbar-track-transparent">
                  {chatHistory.map((msg, i) => (
                    <div
                      key={i}
                      className={`flex items-start space-x-1.5 ${
                        msg.sender === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {msg.sender === 'gemini' && (
                        <div className="p-1 rounded bg-indigo-500/10 border border-indigo-400/20 text-indigo-400">
                          <Bot className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div
                        className={`p-2.5 rounded-xl max-w-[85%] whitespace-pre-line ${
                          msg.sender === 'user'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white/5 border border-white/10 text-indigo-100'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                  {isCopilotLoading && (
                    <div className="flex items-center space-x-2 text-slate-400">
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" />
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                      <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                    </div>
                  )}
                </div>

                {/* Quick Prompts Suggestions */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Summarize commercial complexes',
                    'Draft a Noida unit escalation email',
                    'What is our collection efficiency?'
                  ].map(promptText => (
                    <button
                      key={promptText}
                      onClick={() => handleAskCopilot(promptText)}
                      className="px-2 py-1 bg-white/5 hover:bg-white/10 border border-white/10 text-[9px] rounded-lg transition-all cursor-pointer text-left font-medium"
                    >
                      {promptText}
                    </button>
                  ))}
                </div>

                {/* Query Input Bar */}
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    handleAskCopilot();
                  }}
                  className="flex items-center space-x-1.5 bg-slate-950/50 border border-white/10 rounded-xl p-1"
                >
                  <input
                    type="text"
                    value={copilotQuery}
                    onChange={e => setCopilotQuery(e.target.value)}
                    placeholder="Ask Copilot about leases or write notices..."
                    className="flex-1 bg-transparent px-2 py-1.5 text-xs text-white outline-none placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    className="p-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-extrabold tracking-tight">Predictive Smart Rent Escalations</h4>
                  <p className="text-[10px] text-indigo-200/70 mt-0.5">Based on commercial real-estate supply-demand metrics and micro-location algorithms.</p>
                </div>

                {/* AI Insights Card Selector based on timeframe */}
                <div className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-3">
                  {insightTimeframe === '30' ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-indigo-300">Noida Sector-62 IT Tower</span>
                        <span className="text-xs font-bold text-emerald-400">+8.4% Rent Forecast</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        AI models project high occupancy tightness due to multi-national expansions. Highly advisable to push escalations to <span className="font-bold text-indigo-400">12%</span> on upcoming renewals for Sector-62 block in Q3.
                      </p>
                      <div className="w-full bg-white/10 rounded-full h-1.5 mt-2">
                        <div className="bg-emerald-400 h-1.5 rounded-full" style={{ width: '84%' }} />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-indigo-300">Bengaluru Retail Highstreet</span>
                        <span className="text-xs font-bold text-emerald-400">+11.2% Footfall Rise</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Upcoming metro walkway integration at MG Road near Metro Plaza Mall is estimated to drive retail shop occupancy premium. Ground floor anchor spaces can expect ₹210/SqFt in local tender renewals.
                      </p>
                      <div className="w-full bg-white/10 rounded-full h-1.5 mt-2">
                        <div className="bg-indigo-400 h-1.5 rounded-full" style={{ width: '92%' }} />
                      </div>
                    </>
                  )}
                </div>

                {/* Additional AI Occupancy prediction widget */}
                <div className="flex items-center justify-between text-xs text-indigo-200/80 p-2 bg-indigo-950/40 rounded-xl">
                  <span>Forecasted Vacancy Rate (Q3 2026):</span>
                  <span className="font-bold text-emerald-400">1.8% (Extremely Stable)</span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-indigo-900 flex justify-between items-center shrink-0">
            <span className="text-[10px] text-indigo-300/80 font-mono">Updated: 4 mins ago</span>
            <button
              onClick={() => setActiveView('properties')}
              className="flex items-center space-x-1 text-xs font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer"
            >
              <span>Property Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* Section 3: Recent Activity, Payments & Rent Expiring Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Recent Cleared Payments */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">Recent Cleared Receipts</h4>
              <p className="text-xs text-slate-400 dark:text-slate-500">Live feed of verified tenant bank deposits & UPI collections</p>
            </div>
            
            <div className="flex items-center space-x-3 text-xs">
              {/* Calendar Select Filter */}
              <div className="flex items-center space-x-1.5 bg-slate-50 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800/60">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <input
                  type="date"
                  value={paymentDateFilter}
                  onChange={e => setPaymentDateFilter(e.target.value)}
                  className="px-1 py-0.5 text-[11px] bg-transparent outline-none text-slate-700 dark:text-slate-300 cursor-pointer"
                />
                {paymentDateFilter && (
                  <button
                    type="button"
                    onClick={() => setPaymentDateFilter('')}
                    className="text-[10px] text-indigo-500 font-bold hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <button
                onClick={() => setActiveView('billing')}
                className="text-xs font-semibold text-indigo-500 hover:text-indigo-600 cursor-pointer"
              >
                View All
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
                  <th className="pb-3">Receipt No</th>
                  <th className="pb-3">Tenant Name</th>
                  <th className="pb-3">Payment Method</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPayments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 dark:text-slate-500 font-semibold">
                      No records found matching filter
                    </td>
                  </tr>
                ) : (
                  filteredPayments.map((p) => {
                    const tenant = tenants.find(t => t.id === p.tenantId);
                    return (
                      <tr key={p.id} className="text-slate-700 dark:text-slate-300 hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="py-3 font-semibold text-slate-900 dark:text-white">{p.receiptNumber}</td>
                        <td className="py-3">
                          <p className="font-bold">{tenant?.companyName || 'Unknown Tenant'}</p>
                          <p className="text-[10px] text-slate-400">{tenant?.contactPerson}</p>
                        </td>
                        <td className="py-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] font-bold uppercase">
                            {p.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3 text-slate-500">{p.paymentDate}</td>
                        <td className="py-3 text-right font-black text-emerald-600 dark:text-emerald-400">
                          ₹{p.amount.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Leases & Critical Upcoming Expirations */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-base font-bold text-slate-800 dark:text-slate-200">Critical Expirations</h4>
              <p className="text-xs text-slate-400 dark:text-slate-500">Leases ending soon requiring action</p>
            </div>
            <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400 text-[10px] font-bold flex items-center justify-center">
              {leases.filter(l => l.status === 'Active').length}
            </span>
          </div>

          <div className="space-y-4">
            {leases.length === 0 ? (
              <div className="py-8 text-center text-slate-400 dark:text-slate-500 font-semibold border border-dashed border-slate-200 dark:border-slate-800/80 rounded-xl">
                No records found
              </div>
            ) : (
              leases.map((l) => {
                const tenant = tenants.find(t => t.id === l.tenantId);
                const unit = units.find(u => u.id === l.unitId);
                return (
                  <div key={l.id} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[150px]">
                        {tenant?.companyName || 'Unknown'}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">Unit: {unit?.unitNumber || 'N/A'}</p>
                      <p className="text-[10px] text-indigo-500 font-semibold">Ends: {l.endDate}</p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs font-black text-slate-800 dark:text-slate-200">₹{(l.rentAmount / 100000).toFixed(1)}L/mo</p>
                      <button
                        onClick={() => setActiveView('leases')}
                        className="text-[10px] text-indigo-500 font-bold hover:underline cursor-pointer"
                      >
                        Renew Terms
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
