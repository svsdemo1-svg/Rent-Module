/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Building2,
  FileText,
  Receipt,
  Wrench,
  QrCode,
  CheckCircle,
  X,
  CreditCard,
  PlusCircle,
  Star,
  Activity,
  Award
} from 'lucide-react';
import { LeaseAgreement, Tenant, RentableUnit, Invoice, MaintenanceTicket, Vendor, Payment } from '../types';

interface TenantPortalProps {
  leases: LeaseAgreement[];
  tenants: Tenant[];
  units: RentableUnit[];
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  maintenance: MaintenanceTicket[];
  setMaintenance: React.Dispatch<React.SetStateAction<MaintenanceTicket[]>>;
  setPayments: React.Dispatch<React.SetStateAction<Payment[]>>;
  vendors: Vendor[];
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
}

export default function TenantPortal({
  leases,
  tenants,
  units,
  invoices,
  setInvoices,
  maintenance,
  setMaintenance,
  setPayments,
  vendors,
  addAuditLog
}: TenantPortalProps) {
  // We simulate "tenant-1" (Vertex Global Solutions - Megha Singhal) logging in.
  const myTenant = tenants.find(t => t.id === 'tenant-1') || tenants[0];
  const myLease = leases.find(l => l.tenantId === myTenant.id && l.status === 'Active');
  const myUnit = units.find(u => u.id === myLease?.unitId);

  // Filter invoices for my tenant
  const myInvoices = invoices.filter(inv => inv.tenantId === myTenant.id);
  const myTickets = maintenance.filter(t => t.tenantId === myTenant.id);

  // States
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [feedbackTicketId, setFeedbackTicketId] = useState<string | null>(null);

  // Form states
  const [tktSubject, setTktSubject] = useState('');
  const [tktDesc, setTktDesc] = useState('');
  const [tktCategory, setTktCategory] = useState<'Plumbing' | 'Electrical' | 'HVAC' | 'Elevator' | 'Structural' | 'Security' | 'Other'>('Plumbing');

  const [ratingStars, setRatingStars] = useState(5);
  const [feedbackComments, setFeedbackComments] = useState('');

  const handlePayInvoice = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setShowQRModal(true);
  };

  const handleConfirmQRPayment = () => {
    if (!selectedInvoice) return;

    // Settle invoice locally
    const paymentId = `pay-${Date.now()}`;
    const receiptNumber = `REC-2026-${Math.floor(100 + Math.random() * 900)}`;

    const newPayment: Payment = {
      id: paymentId,
      receiptNumber,
      invoiceId: selectedInvoice.id,
      tenantId: selectedInvoice.tenantId,
      amount: selectedInvoice.totalAmount,
      paymentDate: new Date().toISOString().split('T')[0],
      paymentMethod: 'UPI',
      transactionReference: `UPI-MTR-PAY-${Date.now()}`,
      status: 'Cleared',
      receivedBy: 'RentFlow Portal Autopay'
    };

    setPayments(prev => [newPayment, ...prev]);

    setInvoices(prev => prev.map(inv => {
      if (inv.id === selectedInvoice.id) {
        return {
          ...inv,
          status: 'Paid',
          paymentHistory: [{ paymentId, amount: inv.totalAmount, date: newPayment.paymentDate }]
        };
      }
      return inv;
    }));

    addAuditLog(
      'Tenant Portal Rent Pay',
      'Billing',
      `Tenant ${myTenant.companyName} completed UPI autopay of ₹${selectedInvoice.totalAmount} for invoice ${selectedInvoice.invoiceNumber}.`
    );

    alert('Rent invoice cleared successfully using UPI Autopay!');
    setShowQRModal(false);
    setSelectedInvoice(null);
  };

  const handleRaiseTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myLease || !tktSubject) return;

    const ticketId = `tkt-${Date.now()}`;
    const ticketNumber = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;

    const newTicket: MaintenanceTicket = {
      id: ticketId,
      ticketNumber,
      propertyId: myLease.propertyId,
      unitId: myLease.unitId,
      tenantId: myTenant.id,
      category: tktCategory,
      priority: 'Medium',
      subject: tktSubject,
      description: tktDesc,
      reportedBy: myTenant.contactPerson,
      reportedAt: new Date().toLocaleString(),
      status: 'Open',
      photos: [],
      estimatedCost: 1200
    };

    setMaintenance(prev => [newTicket, ...prev]);
    addAuditLog(
      'Tenant Raised Ticket',
      'Maintenance',
      `Tenant ${myTenant.companyName} raised maintenance request ${ticketNumber}: ${tktSubject}`
    );

    alert('Maintenance crew notified successfully! Ticket raised.');
    setShowTicketModal(false);
    setTktSubject('');
    setTktDesc('');
  };

  const handleApplyFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackTicketId) return;

    setMaintenance(prev => prev.map(t => {
      if (t.id === feedbackTicketId) {
        return {
          ...t,
          tenantFeedbackRating: ratingStars,
          tenantFeedbackComments: feedbackComments
        };
      }
      return t;
    }));

    addAuditLog(
      'Tenant Ticket Feedback',
      'Maintenance',
      `Tenant evaluated service ticket. Rating: ${ratingStars}/5. Remarks: "${feedbackComments}"`
    );

    alert('Feedback submitted! Thank you for rating.');
    setFeedbackTicketId(null);
    setFeedbackComments('');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-500 to-indigo-700 rounded-3xl p-6 text-white flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-indigo-500/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full scale-150 blur-2xl" />
        <div className="space-y-1.5 relative">
          <span className="text-[10px] font-black tracking-widest bg-white/20 px-2.5 py-1 rounded-full uppercase">Client Tenant Portal</span>
          <h2 className="text-xl font-black tracking-tight mt-1">Welcome back, {myTenant.companyName}!</h2>
          <p className="text-xs text-indigo-100 font-medium">Manage lease, pay rent, and track site repairs for unit {myUnit?.unitNumber}.</p>
        </div>
        <button
          onClick={() => setShowTicketModal(true)}
          className="px-4 py-2 bg-white hover:bg-slate-50 text-indigo-600 rounded-xl text-xs font-bold shadow-md cursor-pointer transition-all relative"
        >
          Raise Maintenance Request
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Active Lease Info Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-6">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center border-b pb-3 border-slate-100">
            <Award className="w-4 h-4 mr-1.5 text-indigo-500 animate-pulse" />
            Your Lease Deed Summary
          </h3>

          {myLease ? (
            <div className="space-y-4 text-xs font-semibold text-slate-600 dark:text-slate-400">
              <div className="p-4 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 rounded-2xl">
                <p className="text-slate-400 text-[9px] font-bold">ACTIVE LEASE NO</p>
                <p className="text-sm font-black text-indigo-500 mt-0.5">{myLease.leaseNumber}</p>
                <p className="text-[10px] text-slate-400 mt-1">Validity: {myLease.startDate} to {myLease.endDate}</p>
              </div>

              <div className="space-y-2">
                <p>Monthly Lease Rent: <span className="font-extrabold text-slate-800 dark:text-slate-200">₹{myLease.rentAmount.toLocaleString('en-IN')}/mo</span></p>
                <p>Held Security Deposit: <span className="font-extrabold text-slate-800 dark:text-slate-200">₹{myLease.securityDeposit.toLocaleString('en-IN')}</span></p>
                <p>Lock-in Period: <span className="font-bold">{myLease.lockInPeriodMonths} Months</span></p>
                <p>Escalation Rate: <span className="font-black text-indigo-500">+{myLease.escalationPercentage}% annual</span></p>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">No active commercial lease found.</p>
          )}
        </div>

        {/* Rent Payments List */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center border-b pb-3 border-slate-100">
            <Receipt className="w-4 h-4 mr-1.5 text-indigo-500" />
            Rent Invoices
          </h3>

          <div className="space-y-3">
            {myInvoices.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-4">No records found</p>
            ) : (
              myInvoices.map((inv) => (
                <div key={inv.id} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 flex items-center justify-between text-xs font-semibold">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-white">{inv.invoiceNumber}</p>
                    <p className="text-[10px] text-slate-400 font-medium">Due: {inv.dueDate}</p>
                    <p className="font-black text-indigo-500 mt-1">₹{inv.totalAmount.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    {inv.status === 'Paid' ? (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Paid</span>
                    ) : (
                      <button
                        onClick={() => handlePayInvoice(inv)}
                        className="px-3 py-1 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                      >
                        Pay Now
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Maintenance requests status & Feedback ratings */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center border-b pb-3 border-slate-100">
            <Wrench className="w-4 h-4 mr-1.5 text-indigo-500" />
            Repair Tickets Status
          </h3>

          <div className="space-y-3">
            {myTickets.length === 0 ? (
              <p className="text-xs text-slate-400 italic text-center py-4">No records found</p>
            ) : (
              myTickets.map((t) => (
                <div key={t.id} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="font-bold text-slate-800 dark:text-white">{t.ticketNumber}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      t.status === 'Resolved' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'
                    }`}>{t.status}</span>
                  </div>
                  <p className="text-slate-500">{t.subject}</p>
                  
                  {t.status === 'Resolved' && !t.tenantFeedbackRating && (
                    <button
                      onClick={() => setFeedbackTicketId(t.id)}
                      className="px-2.5 py-1 border border-amber-400 text-amber-600 hover:bg-amber-50 rounded text-[10px] font-bold flex items-center space-x-1 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      <span>Rate completion</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Pay QR Modal code mockup */}
      {showQRModal && selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-sm w-full space-y-6 border border-slate-200/60 text-center relative">
            <button onClick={() => setShowQRModal(false)} className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            
            <h4 className="font-black text-slate-900 dark:text-white text-base">Rent UPI BharatQR</h4>
            <p className="text-xs text-slate-500">Scan this secure dynamic UPI QR code to complete payment for invoice: {selectedInvoice.invoiceNumber}</p>

            {/* QR code generator wrapper */}
            <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-2xl border inline-block mx-auto relative shadow-inner">
              <QrCode className="w-32 h-32 mx-auto text-indigo-600 animate-pulse" />
              <p className="text-xs font-black text-indigo-500 mt-2">₹{selectedInvoice.totalAmount.toLocaleString('en-IN')}</p>
            </div>

            <p className="text-[10px] text-slate-400">Merchant: RentFlow Properties India Pvt Ltd.<br />Secure SSL transaction certified.</p>

            <button
              onClick={handleConfirmQRPayment}
              className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold"
            >
              I have paid. Settle Invoice.
            </button>
          </div>
        </div>
      )}

      {/* Raise Ticket Modal */}
      {showTicketModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-sm w-full space-y-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-black text-slate-900 dark:text-white text-base">Raise Repair Request</h4>
              <button onClick={() => setShowTicketModal(false)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleRaiseTicket} className="space-y-4 text-xs font-semibold">
              <div className="space-y-1">
                <label className="text-slate-500">Category</label>
                <select
                  value={tktCategory}
                  onChange={e => setTktCategory(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl dark:bg-slate-950"
                >
                  <option value="HVAC">HVAC & Air Cooling</option>
                  <option value="Plumbing">Plumbing & Sewer</option>
                  <option value="Electrical">Electrical Circuits</option>
                  <option value="Elevator">Elevator / Escalator</option>
                  <option value="Structural">Structural Wall/Glass</option>
                  <option value="Other">Other Repairs</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500">Subject Heading *</label>
                <input
                  type="text"
                  required
                  value={tktSubject}
                  onChange={e => setTktSubject(e.target.value)}
                  placeholder="e.g. Toilet sensor flush dead"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl dark:bg-slate-950"
                />
              </div>

              <div className="space-y-1">
                <label className="text-slate-500">Describe the issue</label>
                <textarea
                  value={tktDesc}
                  onChange={e => setTktDesc(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl dark:bg-slate-950 outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold"
              >
                Submit Ticket
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Completion feedback evaluation modal */}
      {feedbackTicketId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-sm w-full space-y-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-black text-slate-900 dark:text-white text-sm">Evaluate Repair Service</h4>
              <button onClick={() => setFeedbackTicketId(null)} className="p-1 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleApplyFeedback} className="space-y-4 text-xs font-semibold text-slate-600">
              <div className="space-y-1">
                <label className="text-slate-500 block">Completion Rating Stars</label>
                <div className="flex space-x-1.5 text-slate-300">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRatingStars(star)}
                      className="p-1 hover:scale-110 transition-all cursor-pointer"
                    >
                      <Star className={`w-6 h-6 ${ratingStars >= star ? 'text-amber-500 fill-amber-500' : 'text-slate-300'}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-slate-500">Your comments / remarks</label>
                <textarea
                  value={feedbackComments}
                  onChange={e => setFeedbackComments(e.target.value)}
                  placeholder="e.g. Clean work, tidy crew, resolved."
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl dark:bg-slate-950 outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold"
              >
                Submit Rating Feedback
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
