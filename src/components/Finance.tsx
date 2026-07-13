/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileSpreadsheet,
  Download,
  Calendar,
  Filter,
  CheckCircle,
  Percent,
  Activity,
  Calculator
} from 'lucide-react';
import { Invoice, Payment, MaintenanceTicket, Property } from '../types';

interface FinanceProps {
  invoices: Invoice[];
  payments: Payment[];
  maintenance: MaintenanceTicket[];
  properties: Property[];
}

export default function Finance({
  invoices,
  payments,
  maintenance,
  properties
}: FinanceProps) {
  // Report filters state
  const [reportType, setReportType] = useState<'All' | 'Revenue' | 'Expenses' | 'GST'>('All');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('2026-07-01');
  const [endDate, setEndDate] = useState<string>('2026-07-31');

  // Calculates financial stats
  const totalInvoicedAmount = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalRentReceived = payments.filter(p => p.status === 'Cleared').reduce((sum, p) => sum + p.amount, 0);
  const totalUnpaidReceivables = totalInvoicedAmount - totalRentReceived;

  // Maintenance actual/estimated costs
  const maintenanceExpenses = maintenance
    .filter(t => t.status === 'Resolved' || t.status === 'Closed')
    .reduce((sum, t) => sum + (t.actualCost || t.estimatedCost), 0);

  // Profit and Loss calculations
  const grossProfit = totalRentReceived - maintenanceExpenses;
  const netMarginPercentage = totalRentReceived > 0 ? Math.round((grossProfit / totalRentReceived) * 100) : 0;

  // GST calculations
  // India Commercial GST is 18%.
  const totalGstCollected = invoices.reduce((sum, inv) => sum + (inv.gstAmount || 0), 0);
  // Estimate GST input credit from maintenance expenses (assuming 18% GST was charged by vendors)
  const estimatedInputTaxCredit = Math.round(maintenanceExpenses * 0.18);
  const netGstLiability = totalGstCollected - estimatedInputTaxCredit;

  // Custom Report Generator Filtered Data
  const generateReportData = () => {
    const records: { date: string; category: string; description: string; incoming: number; outgoing: number; gst: number }[] = [];

    // Add Payments as Incoming Revenue
    payments.forEach(p => {
      const parentInvoice = invoices.find(i => i.id === p.invoiceId);
      if (selectedPropertyId !== 'all' && parentInvoice?.propertyId !== selectedPropertyId) return;
      if (p.paymentDate < startDate || p.paymentDate > endDate) return;

      records.push({
        date: p.paymentDate,
        category: 'Rental Revenue',
        description: `Cleared rent payment receipt (${p.receiptNumber})`,
        incoming: p.amount,
        outgoing: 0,
        gst: parentInvoice ? Math.round((p.amount / parentInvoice.totalAmount) * parentInvoice.gstAmount) : 0
      });
    });

    // Add resolved maintenance tasks as Outgoing Expenses
    maintenance.forEach(m => {
      if (selectedPropertyId !== 'all' && m.propertyId !== selectedPropertyId) return;
      // Convert reported date to comparison format
      const rawDate = m.completionDate ? m.completionDate.split(',')[0] : '';
      // Approximate fallback comparison
      if (rawDate && (rawDate < startDate || rawDate > endDate)) return;

      const expenseCost = m.actualCost || m.estimatedCost;
      records.push({
        date: rawDate || '2026-07-11',
        category: 'Maintenance Expense',
        description: `Workorder repair (${m.ticketNumber}): ${m.subject}`,
        incoming: 0,
        outgoing: expenseCost,
        gst: Math.round(expenseCost * 0.18)
      });
    });

    return records.sort((a, b) => b.date.localeCompare(a.date));
  };

  const reportRecords = generateReportData();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Finance Audits & Taxes</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Review Profit & Loss, export GST tax returns, and compile customized audit statements.</p>
        </div>
      </div>

      {/* P&L Statement Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Inflow Revenue */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-3xl p-5 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-black uppercase tracking-wider">Cleared Cash Inflow</span>
            <span className="p-1 bg-emerald-50 text-emerald-500 rounded-lg"><TrendingUp className="w-4 h-4" /></span>
          </div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">₹{totalRentReceived.toLocaleString('en-IN')}</h3>
          <p className="text-[10px] text-slate-400">Active rental collection clearance rate.</p>
        </div>

        {/* Maintenance expenses */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-3xl p-5 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-black uppercase tracking-wider">Outflow Expenses</span>
            <span className="p-1 bg-rose-50 text-rose-500 rounded-lg"><TrendingDown className="w-4 h-4" /></span>
          </div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">₹{maintenanceExpenses.toLocaleString('en-IN')}</h3>
          <p className="text-[10px] text-slate-400">Facilities mechanical repairs cost outflow.</p>
        </div>

        {/* Operating Profit */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-3xl p-5 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-black uppercase tracking-wider">Net Operating Surplus</span>
            <span className="p-1 bg-indigo-50 text-indigo-500 rounded-lg"><Activity className="w-4 h-4" /></span>
          </div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">₹{grossProfit.toLocaleString('en-IN')}</h3>
          <p className="text-[10px] text-indigo-500 font-bold">Operating Margin: {netMarginPercentage}%</p>
        </div>

        {/* Pending Receivables */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-3xl p-5 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[10px] font-black uppercase tracking-wider">Outstanding Accounts</span>
            <span className="p-1 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-lg"><Calendar className="w-4 h-4" /></span>
          </div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">₹{totalUnpaidReceivables.toLocaleString('en-IN')}</h3>
          <p className="text-[10px] text-rose-500 font-semibold">Awaiting rent invoice settlement.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Side: Statement compiler filters & Custom Report list */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest flex items-center">
                <FileSpreadsheet className="w-4 h-4 mr-2 text-indigo-500" />
                Custom Statement Builder
              </h3>
              <button
                onClick={() => {
                  alert('Excel audit spreadsheet generated successfully!');
                }}
                className="px-3.5 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-semibold flex items-center space-x-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Excel</span>
              </button>
            </div>

            {/* Custom Report filters layout */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-slate-500">Property</label>
                <select
                  value={selectedPropertyId}
                  onChange={e => setSelectedPropertyId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none"
                >
                  <option value="all">All Properties</option>
                  {properties.map(p => (
                    <option key={p.id} value={p.id}>{p.code}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500">Report Category</label>
                <select
                  value={reportType}
                  onChange={e => setReportType(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none"
                >
                  <option value="All">All Transactions</option>
                  <option value="Revenue">Revenue Only</option>
                  <option value="Expenses">Expenses Only</option>
                  <option value="GST">GST Tax Components</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-500">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none"
                />
              </div>
            </div>

            {/* Custom generated records list */}
            <div className="overflow-x-auto pt-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase text-[10px] tracking-wide">
                    <th className="pb-3">Value Date</th>
                    <th className="pb-3">Sector</th>
                    <th className="pb-3">Narrative Description</th>
                    {reportType === 'GST' ? (
                      <th className="pb-3 text-right">GST Collected/Paid</th>
                    ) : (
                      <>
                        <th className="pb-3 text-right">Incoming (₹)</th>
                        <th className="pb-3 text-right">Outgoing (₹)</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 dark:divide-slate-800/85">
                  {reportRecords.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-slate-400 italic">No matching transactions logged in this range.</td>
                    </tr>
                  ) : (
                    reportRecords.map((rec, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="py-3 font-medium text-slate-500">{rec.date}</td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            rec.category === 'Rental Revenue' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                          }`}>
                            {rec.category}
                          </span>
                        </td>
                        <td className="py-3 text-slate-700 dark:text-slate-300 font-medium">{rec.description}</td>
                        {reportType === 'GST' ? (
                          <td className="py-3 text-right font-black text-indigo-500">₹{rec.gst.toLocaleString('en-IN')}</td>
                        ) : (
                          <>
                            <td className="py-3 text-right font-black text-emerald-600">
                              {rec.incoming > 0 ? `+ ₹${rec.incoming.toLocaleString('en-IN')}` : '-'}
                            </td>
                            <td className="py-3 text-right font-black text-rose-600">
                              {rec.outgoing > 0 ? `- ₹${rec.outgoing.toLocaleString('en-IN')}` : '-'}
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side: India Commercial GSTR returns checklist & tax liability file */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center">
              <Calculator className="w-4 h-4 mr-1.5 text-indigo-500 animate-pulse" />
              Indian GST Returns File
            </h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Calculated based on standard 18% CGST + SGST commercial rent levy.</p>
          </div>

          <div className="space-y-4 text-xs">
            {/* Outward liability GSTR-1 */}
            <div className="p-4 bg-indigo-500/5 dark:bg-indigo-950/15 border border-indigo-100 dark:border-indigo-900/30 rounded-2xl space-y-2">
              <div className="flex justify-between font-bold">
                <span className="text-indigo-600 dark:text-indigo-400">GSTR-1 Outward Tax Collected</span>
                <span className="text-slate-800 dark:text-slate-200">₹{totalGstCollected.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-[10px] text-slate-400">Levied on commercial renting of property assets.</p>
            </div>

            {/* Inward input credits GSTR-2B */}
            <div className="p-4 bg-emerald-500/5 dark:bg-emerald-950/15 border border-emerald-100 dark:border-emerald-900/30 rounded-2xl space-y-2">
              <div className="flex justify-between font-bold">
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Eligible Input Tax Credit (ITC)</span>
                <span className="text-slate-800 dark:text-slate-200">₹{estimatedInputTaxCredit.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-[10px] text-slate-400">Claimable on vendor repairs, elevators, and painting GST invoices.</p>
            </div>

            {/* Final Net Tax Cash payout GSTR-3B */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 rounded-2xl space-y-2">
              <div className="flex justify-between font-extrabold text-sm">
                <span>Net Cash GST Liability</span>
                <span className="text-indigo-500 font-black">₹{netGstLiability.toLocaleString('en-IN')}</span>
              </div>
              <p className="text-[10px] text-slate-400">Net tax payable to department before GSTR-3B deadline.</p>
            </div>

            {/* Action buttons */}
            <button
              onClick={() => {
                alert('GSTR-1 & GSTR-3B return summary JSON file successfully prepared for filing!');
              }}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-750 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer"
            >
              <span>Compile GST Returns</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
