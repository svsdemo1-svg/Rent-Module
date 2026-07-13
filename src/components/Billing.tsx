/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import {
  Receipt,
  FileSpreadsheet,
  Wallet,
  DollarSign,
  PlusCircle,
  TrendingDown,
  Check,
  CheckCircle2,
  X,
  CreditCard,
  QrCode,
  Download,
  Percent,
  Clock,
  ArrowUpRight,
  Sparkles,
  Pencil,
  Trash2,
  Calendar,
  Send,
  MessageSquare,
  AlertTriangle,
  Mail,
  User,
  Building,
  Bell,
  CheckCircle,
  Play
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { Invoice, Payment, Tenant, RentableUnit, Property, PaymentMethod, DepositLedger, LeaseAgreement } from '../types';

interface BillingProps {
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  payments: Payment[];
  setPayments: React.Dispatch<React.SetStateAction<Payment[]>>;
  deposits: DepositLedger[];
  setDeposits: React.Dispatch<React.SetStateAction<DepositLedger[]>>;
  tenants: Tenant[];
  units: RentableUnit[];
  properties: Property[];
  leases: LeaseAgreement[];
  setLeases: React.Dispatch<React.SetStateAction<LeaseAgreement[]>>;
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
  currentRole: string;
  deleteRecord: (tableName: string, id: string, name: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings') => Promise<boolean>;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

export default function Billing({
  invoices,
  setInvoices,
  payments,
  setPayments,
  deposits,
  setDeposits,
  tenants,
  units,
  properties,
  leases,
  setLeases,
  addAuditLog,
  currentRole,
  deleteRecord,
  showToast
}: BillingProps) {
  // Navigation Tabs
  const [activeTab, setActiveTab] = useState<'dashboard' | 'invoices' | 'receipts' | 'ledgers' | 'reminders'>('dashboard');

  // Generic Selection state
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [selectedDeposit, setSelectedDeposit] = useState<DepositLedger | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);

  // Filter
  const [dateFilter, setDateFilter] = useState('');

  // Auto Invoice Configuration State
  const [autoBillingFreq, setAutoBillingFreq] = useState<'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual'>('Monthly');

  // Manual Generation States
  const [showManualModal, setShowManualModal] = useState(false);
  const [selLeaseId, setSelLeaseId] = useState('');
  const [manPeriodStart, setManPeriodStart] = useState('2026-07-01');
  const [manPeriodEnd, setManPeriodEnd] = useState('2026-07-31');
  const [manDueDate, setManDueDate] = useState('2026-07-15');
  const [manBaseRent, setManBaseRent] = useState(0);
  const [manMaint, setManMaint] = useState(0);
  const [manElec, setManElec] = useState(0);
  const [manWater, setManWater] = useState(0);
  const [manParking, setManParking] = useState(0);
  const [manDiscount, setManDiscount] = useState(0);
  const [manNotes, setManNotes] = useState('');

  // Payment Recording States
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Bank Transfer');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  // Refund State
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [refundAmount, setRefundAmount] = useState(0);
  const [deductReason, setDeductReason] = useState('');
  const [deductAmount, setDeductAmount] = useState(0);

  // Reminder Templates State
  const [reminderTemplates, setReminderTemplates] = useState({
    before7: 'Dear {tenant},\n\nFriendly reminder: Rent Invoice {invoice} for INR {amount} is due on {due_date}. Please settle via RTGS/UPI.',
    before3: 'Alert: Rent Invoice {invoice} for INR {amount} is due in 3 days on {due_date}. Please pay promptly.',
    onDue: 'Urgent: Rent Invoice {invoice} for INR {amount} is due TODAY. Clear immediately to avoid a late fee.',
    after3: 'Overdue Warning: Rent Invoice {invoice} for INR {amount} is 3 days overdue. Late penalties are now accumulating.',
    after7: 'Late Fee Notification: Invoice {invoice} has incurred overdue interest. Settle instantly to stop penalty growth.',
    after30: 'LEGAL DEMAND: Rent Invoice {invoice} remains unpaid after 30 days. Action is being escalated to legal counsel.'
  });
  const [reminderStatusLogs, setReminderStatusLogs] = useState<string[]>([]);

  // Ledgers Tab States
  const [ledgerTab, setLedgerTab] = useState<'rent' | 'tenant' | 'property' | 'security' | 'gst' | 'late'>('rent');
  const [selTenantId, setSelTenantId] = useState('');
  const [selPropertyId, setSelPropertyId] = useState('');

  // AI Assistant Analysis State
  const [aiInsights, setAiInsights] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Auto pre-populate base rent and parameters on Lease Selection
  useEffect(() => {
    if (selLeaseId) {
      const lease = leases.find(l => l.id === selLeaseId);
      if (lease) {
        setManBaseRent(lease.rentAmount);
        const unit = units.find(u => u.id === lease.unitId);
        setManMaint(unit?.maintenanceCharges || 0);
        setManElec(unit?.utilityChargesEstimate || 0);
      }
    }
  }, [selLeaseId, leases, units]);

  // Outstanding amount calculator
  const getInvoiceOutstanding = (inv: Invoice) => {
    const paidSum = inv.paymentHistory.reduce((s, p) => s + p.amount, 0);
    return Math.max(0, inv.totalAmount - paidSum);
  };

  // Filtered lists
  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => {
      if (!dateFilter) return true;
      return inv.dueDate === dateFilter || inv.issueDate === dateFilter;
    });
  }, [invoices, dateFilter]);

  // 1. AUTOMATIC MONTHLY INVOICE GENERATION ENGINE
  const handleRunAutoInvoicing = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonthPrefix = todayStr.substring(0, 7); // e.g. "2026-07"
    let createdCount = 0;
    const newInvoices: Invoice[] = [];

    leases.forEach(lease => {
      if (lease.status !== 'Active') return;

      // Ensure only one invoice is generated for this billing cycle period
      const hasInvoiceForCycle = invoices.some(inv => 
        inv.leaseId === lease.id && 
        inv.billingPeriodStart.startsWith(currentMonthPrefix)
      );

      if (!hasInvoiceForCycle) {
        const tenant = tenants.find(t => t.id === lease.tenantId);
        const unit = units.find(u => u.id === lease.unitId);
        const rent = lease.rentAmount;
        const maint = unit?.maintenanceCharges || 0;
        const utilities = unit?.utilityChargesEstimate || 0;
        const gst = (rent + maint) * 0.18;
        const total = rent + maint + utilities + gst;

        const invNumber = `INV-AUTO-${Date.now().toString().slice(-4)}-${lease.leaseNumber}`;
        const newInv: Invoice = {
          id: `inv-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          invoiceNumber: invNumber,
          leaseId: lease.id,
          tenantId: lease.tenantId,
          propertyId: lease.propertyId,
          unitId: lease.unitId,
          billingPeriodStart: `${currentMonthPrefix}-01`,
          billingPeriodEnd: `${currentMonthPrefix}-28`,
          issueDate: todayStr,
          dueDate: `${currentMonthPrefix}-15`,
          baseRent: rent,
          gstAmount: gst,
          maintenanceCharges: maint,
          electricityCharges: utilities,
          waterCharges: 0,
          parkingCharges: 0,
          penaltyCharges: 0,
          discountAmount: 0,
          lateFee: 0,
          totalAmount: total,
          status: 'Generated',
          paymentHistory: [],
          lateFeeRules: '18% p.a. interest after 15th of month.',
          notes: `Automated scheduled monthly billing cycle (Frequency: ${lease.billingFrequency || autoBillingFreq}).`,
          qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=UPI://pay?pa=rentflow@yesbank&am=${total}&tn=${invNumber}`,
          paymentLink: `https://pay.rentflow.com/pay/${invNumber}`,
          statusHistory: [
            { status: 'Draft', date: todayStr, updatedBy: 'Billing Service' },
            { status: 'Generated', date: todayStr, updatedBy: 'Billing Service', notes: 'Scheduled monthly auto run' }
          ]
        };
        newInvoices.push(newInv);
        createdCount++;
      }
    });

    if (createdCount > 0) {
      setInvoices(prev => [...newInvoices, ...prev]);
      addAuditLog(
        'Automatic Monthly Invoice Generation',
        'Billing',
        `Auto-generated ${createdCount} monthly invoices for Active Leases.`
      );
      showToast(`Automated generation successful. Generated ${createdCount} invoices.`, 'success');
    } else {
      showToast('All active leases are already fully invoiced for the current billing period.', 'success');
    }
  };

  // 1B. MANUAL INVOICE GENERATION HANDLER
  const handleCreateManualInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selLeaseId) {
      showToast('Please select an active lease agreement.', 'error');
      return;
    }

    const lease = leases.find(l => l.id === selLeaseId);
    if (!lease) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const gstRate = 0.18;
    const baseGstInput = (Number(manBaseRent) + Number(manMaint)) * gstRate;
    const total = Number(manBaseRent) + Number(manMaint) + Number(manElec) + Number(manWater) + Number(manParking) + baseGstInput - Number(manDiscount);
    const invNumber = `INV-MANUAL-${Math.floor(1000 + Math.random() * 9000)}`;

    const newInvoice: Invoice = {
      id: `inv-man-${Date.now()}`,
      invoiceNumber: invNumber,
      leaseId: lease.id,
      tenantId: lease.tenantId,
      propertyId: lease.propertyId,
      unitId: lease.unitId,
      billingPeriodStart: manPeriodStart,
      billingPeriodEnd: manPeriodEnd,
      issueDate: todayStr,
      dueDate: manDueDate,
      baseRent: Number(manBaseRent),
      gstAmount: baseGstInput,
      maintenanceCharges: Number(manMaint),
      electricityCharges: Number(manElec),
      waterCharges: Number(manWater),
      parkingCharges: Number(manParking),
      penaltyCharges: 0,
      discountAmount: Number(manDiscount),
      lateFee: 0,
      totalAmount: total,
      status: 'Draft',
      paymentHistory: [],
      lateFeeRules: '1.5% interest accrues monthly post due date.',
      notes: manNotes || 'Manual commercial tenant billing clearance.',
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=UPI://pay?pa=rentflow@yesbank&am=${total}&tn=${invNumber}`,
      paymentLink: `https://pay.rentflow.com/pay/${invNumber}`,
      statusHistory: [
        { status: 'Draft', date: todayStr, updatedBy: currentRole, notes: 'Manually drafted by property manager' }
      ]
    };

    setInvoices(prev => [newInvoice, ...prev]);
    addAuditLog('Create Manual Invoice', 'Billing', `Manually drafted invoice ${invNumber} for rent, utility and parking.`);
    showToast(`Invoice ${invNumber} successfully drafted!`, 'success');
    setShowManualModal(false);
  };

  // 2. INVOICE WORKFLOW STATUS TRANSITIONS
  const handleTransitionStatus = (invoiceId: string, nextStatus: Invoice['status'], notes?: string) => {
    setInvoices(prev => prev.map(inv => {
      if (inv.id === invoiceId) {
        const hist = inv.statusHistory || [];
        const updatedHistory = [
          ...hist,
          {
            status: nextStatus,
            date: new Date().toISOString().split('T')[0],
            updatedBy: currentRole,
            notes: notes || `State transition to ${nextStatus}`
          }
        ];
        const updated = {
          ...inv,
          status: nextStatus,
          statusHistory: updatedHistory
        };
        if (selectedInvoice?.id === invoiceId) {
          setSelectedInvoice(updated);
        }
        return updated;
      }
      return inv;
    }));
    showToast(`Invoice status updated to ${nextStatus}`, 'success');
  };

  // 3. PAYMENT COLLECTION & SECURITY DEPOSIT ADJUSTMENT
  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const paymentId = `pay-${Date.now()}`;
    const receiptNo = `REC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const todayStr = new Date().toISOString().split('T')[0];

    const newPayment: Payment = {
      id: paymentId,
      receiptNumber: receiptNo,
      invoiceId: selectedInvoice.id,
      tenantId: selectedInvoice.tenantId,
      amount: Number(payAmount),
      paymentDate: todayStr,
      paymentMethod: payMethod,
      transactionReference: payRef || 'N/A',
      status: 'Cleared',
      receivedBy: 'Megha Singhal (Finance Manager)',
      notes: payNotes || 'Clearing rent liabilities.'
    };

    setPayments(prev => [newPayment, ...prev]);

    setInvoices(prev => prev.map(inv => {
      if (inv.id === selectedInvoice.id) {
        const hist = [...inv.paymentHistory, { paymentId, amount: Number(payAmount), date: todayStr }];
        const totalPaid = hist.reduce((s, h) => s + h.amount, 0);
        let updatedStatus: Invoice['status'] = 'Unpaid';

        if (totalPaid >= inv.totalAmount) {
          updatedStatus = 'Paid';
        } else if (totalPaid > 0) {
          updatedStatus = 'Partially Paid';
        }

        const stateHist = inv.statusHistory || [];
        const updated = {
          ...inv,
          paymentHistory: hist,
          status: updatedStatus,
          statusHistory: [
            ...stateHist,
            { status: updatedStatus, date: todayStr, updatedBy: currentRole, notes: `Cleared ₹${payAmount} via ${payMethod}` }
          ]
        };
        setSelectedInvoice(updated);
        return updated;
      }
      return inv;
    }));

    // If Payment Method was "Security Deposit Adjustment", reflect in deposits ledger too!
    if (payMethod === 'Bank Transfer' && payNotes.toLowerCase().includes('deposit')) {
      const tenantDep = deposits.find(d => d.tenantId === selectedInvoice.tenantId && d.status === 'Held');
      if (tenantDep) {
        setDeposits(prev => prev.map(d => {
          if (d.id === tenantDep.id) {
            return {
              ...d,
              status: 'Adjusted',
              notes: `Adjusted ₹${payAmount} against outstanding rent invoice ${selectedInvoice.invoiceNumber}`
            };
          }
          return d;
        }));
      }
    }

    addAuditLog('Record Payment Receipt', 'Billing', `Recorded payment of ₹${payAmount} for invoice ${selectedInvoice.invoiceNumber} via ${payMethod}`);
    showToast(`Payment registered and receipt ${receiptNo} issued!`, 'success');
    setShowPayModal(false);
    setPayRef('');
    setPayNotes('');
  };

  // 4. AUTOMATIC PAYMENT RECEIPTS PDF EXPORT
  const handleDownloadReceiptPdf = (pmt: Payment) => {
    try {
      const inv = invoices.find(i => i.id === pmt.invoiceId);
      const tenant = tenants.find(t => t.id === pmt.tenantId);
      const doc = new jsPDF({ format: 'a5', unit: 'mm' });

      // Clean Minimalist Indian Receipts styling
      doc.setFillColor(243, 244, 246);
      doc.rect(0, 0, 148, 210, 'F');

      doc.setFillColor(79, 70, 229); // indigo
      doc.rect(0, 0, 148, 15, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(12);
      doc.text('RENTFLOW COMMERCIAL PROPERTY SYSTEMS', 74, 9, { align: 'center' });

      doc.setTextColor(31, 41, 55);
      doc.setFontSize(14);
      doc.text('OFFICIAL PAYMENT RECEIPT', 74, 28, { align: 'center' });

      doc.setDrawColor(199, 210, 254);
      doc.line(10, 32, 138, 32);

      doc.setFontSize(9);
      doc.setFont('Helvetica', 'normal');
      doc.text(`Receipt Number: ${pmt.receiptNumber}`, 15, 42);
      doc.text(`Payment Date: ${pmt.paymentDate}`, 15, 47);
      doc.text(`Transaction Ref: ${pmt.transactionReference}`, 15, 52);
      doc.text(`Settlement Status: VERIFIED & SECURED`, 15, 57);

      doc.text(`Tenant Company: ${tenant?.companyName || 'N/A'}`, 80, 42);
      doc.text(`Billing demand: ${inv?.invoiceNumber || 'N/A'}`, 80, 47);
      doc.text(`Recorded By: ${pmt.receivedBy}`, 80, 52);

      // Total block
      doc.setFillColor(224, 231, 255);
      doc.rect(10, 65, 128, 20, 'F');
      doc.setTextColor(67, 56, 202);
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('Cleared Transaction Amount:', 15, 74);
      doc.setFontSize(13);
      doc.text(`INR ${pmt.amount.toLocaleString('en-IN')}.00`, 15, 80);

      // Sign / Stamp
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(8);
      doc.setFont('Helvetica', 'italic');
      doc.text('Digitally Authorized Signatory: SYSTEM TRUSTED SEAL', 74, 105, { align: 'center' });
      doc.text('GST ID: 09AAACR0912D1ZX  |  RentFlow Financial Cloud', 74, 110, { align: 'center' });

      doc.save(`Receipt_${pmt.receiptNumber}.pdf`);
      showToast('Payment receipt generated successfully!', 'success');
    } catch (err: any) {
      showToast(`Error creating receipt PDF: ${err.message}`, 'error');
    }
  };

  // 4B. SHARE EMAIL/WHATSAPP GENERATOR MOCK
  const handleShareReceipt = (pmt: Payment, channel: 'email' | 'whatsapp') => {
    const tenantName = tenants.find(t => t.id === pmt.tenantId)?.companyName || 'Valued Partner';
    const message = `Hello ${tenantName}, your rent payment of INR ${pmt.amount.toLocaleString('en-IN')} has been cleared. Receipt Number: ${pmt.receiptNumber}. Download copy here: https://receipts.rentflow.com/${pmt.receiptNumber}`;
    
    if (channel === 'email') {
      window.open(`mailto:tenant@rentflow.com?subject=Payment Clearance Receipt ${pmt.receiptNumber}&body=${encodeURIComponent(message)}`);
    } else {
      window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`, '_blank');
    }
    showToast(`Shared via ${channel}!`, 'success');
  };

  // 5. LEDGERS CALCULATION ENGINE WITH RUNNING BALANCES
  const ledgerRows = useMemo(() => {
    const rows: { date: string; particulars: string; debit: number; credit: number; balance: number }[] = [];
    let bal = 0;

    if (ledgerTab === 'rent') {
      // Charges (Debits) vs Collections (Credits)
      const list: any[] = [];
      invoices.forEach(inv => {
        if (inv.status !== 'Cancelled') {
          list.push({ date: inv.issueDate, type: 'debit', amount: inv.totalAmount, label: `Rent Invoice Charge (${inv.invoiceNumber})` });
        }
      });
      payments.forEach(p => {
        if (p.status === 'Cleared') {
          list.push({ date: p.paymentDate, type: 'credit', amount: p.amount, label: `Cleared Rent Deposit (${p.receiptNumber})` });
        }
      });
      list.sort((a, b) => a.date.localeCompare(b.date));
      list.forEach(item => {
        if (item.type === 'debit') bal += item.amount;
        else bal -= item.amount;
        rows.push({ date: item.date, particulars: item.label, debit: item.type === 'debit' ? item.amount : 0, credit: item.type === 'credit' ? item.amount : 0, balance: bal });
      });
    } 
    else if (ledgerTab === 'tenant' && selTenantId) {
      // Filtered Tenant Account Ledger
      const list: any[] = [];
      invoices.filter(i => i.tenantId === selTenantId && i.status !== 'Cancelled').forEach(inv => {
        list.push({ date: inv.issueDate, type: 'debit', amount: inv.totalAmount, label: `Invoice Charge (${inv.invoiceNumber})` });
      });
      payments.filter(p => p.tenantId === selTenantId && p.status === 'Cleared').forEach(p => {
        list.push({ date: p.paymentDate, type: 'credit', amount: p.amount, label: `Rent Payment Recd (${p.receiptNumber})` });
      });
      list.sort((a, b) => a.date.localeCompare(b.date));
      list.forEach(item => {
        if (item.type === 'debit') bal += item.amount;
        else bal -= item.amount;
        rows.push({ date: item.date, particulars: item.label, debit: item.type === 'debit' ? item.amount : 0, credit: item.type === 'credit' ? item.amount : 0, balance: bal });
      });
    }
    else if (ledgerTab === 'property' && selPropertyId) {
      // Property Profitability Ledger
      const list: any[] = [];
      invoices.filter(i => i.propertyId === selPropertyId && i.status !== 'Cancelled').forEach(inv => {
        list.push({ date: inv.issueDate, type: 'debit', amount: inv.totalAmount, label: `Billed Rent Asset (${inv.invoiceNumber})` });
      });
      payments.filter(p => {
        const inv = invoices.find(i => i.id === p.invoiceId);
        return inv?.propertyId === selPropertyId && p.status === 'Cleared';
      }).forEach(p => {
        list.push({ date: p.paymentDate, type: 'credit', amount: p.amount, label: `Verified Bank Settlement (${p.receiptNumber})` });
      });
      list.sort((a, b) => a.date.localeCompare(b.date));
      list.forEach(item => {
        if (item.type === 'debit') bal += item.amount;
        else bal -= item.amount;
        rows.push({ date: item.date, particulars: item.label, debit: item.type === 'debit' ? item.amount : 0, credit: item.type === 'credit' ? item.amount : 0, balance: bal });
      });
    }
    else if (ledgerTab === 'security') {
      // Security Collateral accounts
      deposits.forEach(dep => {
        bal += dep.amountCollected;
        rows.push({
          date: dep.collectedDate,
          particulars: `Deposit Collateral Collected (${tenants.find(t => t.id === dep.tenantId)?.companyName || 'Tenant'})`,
          debit: 0,
          credit: dep.amountCollected,
          balance: bal
        });
        if (dep.refundedAmount) {
          bal -= dep.refundedAmount;
          rows.push({
            date: dep.refundedDate || dep.collectedDate,
            particulars: `Refund Returned (${tenants.find(t => t.id === dep.tenantId)?.companyName || 'Tenant'})`,
            debit: dep.refundedAmount,
            credit: 0,
            balance: bal
          });
        }
        dep.deductions.forEach(ded => {
          bal -= ded.amount;
          rows.push({
            date: ded.date,
            particulars: `Damage Deduct: ${ded.reason}`,
            debit: ded.amount,
            credit: 0,
            balance: bal
          });
        });
      });
    }
    else if (ledgerTab === 'gst') {
      // GST Ledger entries (18% Rent taxes)
      invoices.filter(i => i.status !== 'Cancelled').forEach(inv => {
        bal += inv.gstAmount;
        rows.push({
          date: inv.issueDate,
          particulars: `GST CGST+SGST Liability (${inv.invoiceNumber})`,
          debit: inv.gstAmount,
          credit: 0,
          balance: bal
        });
      });
    }
    else if (ledgerTab === 'late') {
      // Late Fee accounting
      invoices.filter(i => i.lateFee > 0 && i.status !== 'Cancelled').forEach(inv => {
        bal += inv.lateFee;
        rows.push({
          date: inv.issueDate,
          particulars: `Penalty Charges Overdue (${inv.invoiceNumber})`,
          debit: inv.lateFee,
          credit: 0,
          balance: bal
        });
      });
    }

    return rows;
  }, [ledgerTab, invoices, payments, deposits, selTenantId, selPropertyId, tenants]);

  // 6. PAYMENT DUE / OVERDUE AUTOMATED REMINDERS SIMULATOR
  const handleTriggerReminders = () => {
    const today = new Date('2026-07-12');
    let alertsSent = 0;
    const newLogs: string[] = [];

    invoices.forEach(inv => {
      if (inv.status === 'Paid' || inv.status === 'Cancelled') return;

      const dueDate = new Date(inv.dueDate);
      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // negative is overdue
      const tenant = tenants.find(t => t.id === inv.tenantId);
      if (!tenant) return;

      let ruleMatched = '';
      let msg = '';

      if (diffDays === 7) {
        ruleMatched = '7 Days Before';
        msg = reminderTemplates.before7;
      } else if (diffDays === 3) {
        ruleMatched = '3 Days Before';
        msg = reminderTemplates.before3;
      } else if (diffDays === 0) {
        ruleMatched = 'On Due Date';
        msg = reminderTemplates.onDue;
      } else if (diffDays === -3) {
        ruleMatched = '3 Days Overdue';
        msg = reminderTemplates.after3;
      } else if (diffDays === -7) {
        ruleMatched = '7 Days Overdue';
        msg = reminderTemplates.after7;
      } else if (diffDays === -30) {
        ruleMatched = '30 Days Overdue';
        msg = reminderTemplates.after30;
      }

      if (ruleMatched) {
        const formattedMsg = msg
          .replace(/{tenant}/g, tenant.companyName)
          .replace(/{invoice}/g, inv.invoiceNumber)
          .replace(/{amount}/g, inv.totalAmount.toLocaleString('en-IN'))
          .replace(/{due_date}/g, inv.dueDate);

        newLogs.push(`[${ruleMatched}] Issued dynamic alert to ${tenant.companyName} for Invoice ${inv.invoiceNumber}: "${formattedMsg.substring(0, 50)}..."`);
        alertsSent++;
      }
    });

    if (alertsSent > 0) {
      setReminderStatusLogs(prev => [...newLogs, ...prev]);
      addAuditLog('Automated Payment Reminders Engine', 'Billing', `Scanned ledger and dispatched ${alertsSent} reminders via SMS, WhatsApp, and Email.`);
      showToast(`Dispatched ${alertsSent} reminders to overdue tenant profiles!`, 'success');
    } else {
      showToast('All invoices are reviewed; no outstanding matching reminder date parameters found today.', 'success');
    }
  };

  // 7. BILLING DASHBOARD METRICS
  const dashboardStats = useMemo(() => {
    const todayStr = '2026-07-12';
    const activeDeposits = deposits.filter(d => d.status === 'Held');
    
    const todayCollections = payments
      .filter(p => p.paymentDate === todayStr && p.status === 'Cleared')
      .reduce((s, p) => s + p.amount, 0);

    const monthlyRevenue = invoices
      .filter(i => i.status !== 'Cancelled' && i.issueDate.startsWith('2026-07'))
      .reduce((s, i) => s + i.totalAmount, 0);

    const outstanding = invoices
      .filter(i => i.status !== 'Cancelled')
      .reduce((s, i) => s + getInvoiceOutstanding(i), 0);

    const overdue = invoices
      .filter(i => i.status === 'Overdue')
      .reduce((s, i) => s + i.totalAmount, 0);

    const pendingCount = invoices.filter(i => i.status === 'Unpaid' || i.status === 'Partially Paid').length;
    const paidCount = invoices.filter(i => i.status === 'Paid').length;
    const collectionRate = invoices.length > 0 ? (paidCount / invoices.length) * 100 : 100;

    const occupancyRevenue = leases
      .filter(l => l.status === 'Active')
      .reduce((s, l) => s + l.rentAmount, 0);

    const securityDepositsHeld = activeDeposits.reduce((s, d) => s + d.amountCollected, 0);
    const gstCollected = invoices.filter(i => i.status !== 'Cancelled').reduce((s, i) => s + i.gstAmount, 0);
    const lateFeesApplied = invoices.filter(i => i.status !== 'Cancelled').reduce((s, i) => s + i.lateFee, 0);

    return {
      todayCollections,
      monthlyRevenue,
      outstanding,
      overdue,
      pendingCount,
      paidCount,
      collectionRate,
      occupancyRevenue,
      securityDepositsHeld,
      gstCollected,
      lateFeesApplied
    };
  }, [invoices, payments, deposits, leases]);

  // Chart data generators
  const monthlyChartData = useMemo(() => {
    // Generate simple data for collections of recent months
    return [
      { month: 'Jan', Collections: 450000, Revenue: 500000 },
      { month: 'Feb', Collections: 480000, Revenue: 500000 },
      { month: 'Mar', Collections: 520000, Revenue: 550000 },
      { month: 'Apr', Collections: 490000, Revenue: 550000 },
      { month: 'May', Collections: 580000, Revenue: 600000 },
      { month: 'Jun', Collections: 610000, Revenue: 650000 },
      { month: 'Jul', Collections: dashboardStats.monthlyRevenue > 0 ? dashboardStats.monthlyRevenue * 0.9 : 450000, Revenue: dashboardStats.monthlyRevenue || 650000 }
    ];
  }, [dashboardStats]);

  // AI Insights Generation via server API proxy
  const handleGenerateFinancialInsights = async () => {
    if (!selectedInvoice) return;
    setIsAiLoading(true);
    setAiInsights('');
    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType: 'rent-insights',
          details: {
            invoice: selectedInvoice,
            tenant: tenants.find(t => t.id === selectedInvoice.tenantId),
            payments: payments.filter(p => p.invoiceId === selectedInvoice.id)
          }
        })
      });
      const data = await response.json();
      if (data.success) {
        setAiInsights(data.text);
      } else {
        setAiInsights(data.text || 'Error rendering financial projection. Ensure API key is configured.');
      }
    } catch (err: any) {
      setAiInsights(`Failed to reach Gemini engine: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Module Title / Top Bar */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/60 dark:border-slate-800 shadow-sm">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800 dark:text-white flex items-center gap-2">
            <Receipt className="w-6 h-6 text-indigo-500" />
            Enterprise Billing & Finance Engine
          </h2>
          <p className="text-[11px] text-slate-500">
            Automated commercial invoicing, payment receipts, Running GST/Late-fee ledgers and real-time bank settlements.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleRunAutoInvoicing}
            className="px-3.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Trigger Monthly Invoicing
          </button>
          <button
            onClick={() => setShowManualModal(true)}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            Generate manual Invoice
          </button>
        </div>
      </div>

      {/* Main Tab Navigation */}
      <div className="flex space-x-1.5 border-b border-slate-200 dark:border-slate-800 pb-px">
        {(['dashboard', 'invoices', 'receipts', 'ledgers', 'reminders'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-xs font-black capitalize border-b-2 transition-all cursor-pointer ${
              activeTab === tab
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 font-extrabold'
                : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* TAB CONTENTS */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {/* Top Metric Cards Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Today's Collections</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-white block mt-1">₹{dashboardStats.todayCollections.toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Monthly Revenue</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-white block mt-1">₹{dashboardStats.monthlyRevenue.toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 shadow-sm col-span-1">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Outstanding Balance</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-white block mt-1">₹{dashboardStats.outstanding.toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest block">Overdue Amount</span>
              <span className="text-sm font-extrabold text-rose-600 block mt-1">₹{dashboardStats.overdue.toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">GST Collected</span>
              <span className="text-sm font-extrabold text-slate-800 dark:text-white block mt-1">₹{dashboardStats.gstCollected.toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/60 dark:border-slate-800 shadow-sm">
              <span className="text-[10px] font-black text-amber-500 uppercase tracking-widest block">Late Fees Applied</span>
              <span className="text-sm font-extrabold text-amber-600 block mt-1">₹{dashboardStats.lateFeesApplied.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Secondary stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-indigo-50/50 dark:bg-indigo-950/20 p-4 rounded-2xl border border-indigo-100/40 dark:border-indigo-900/40 text-xs">
              <span className="font-bold text-indigo-600 uppercase tracking-wider block text-[10px]">Occupancy Monthly Run-rate</span>
              <span className="text-base font-extrabold text-indigo-800 dark:text-indigo-400 block mt-1">₹{dashboardStats.occupancyRevenue.toLocaleString('en-IN')} /mo</span>
            </div>
            <div className="bg-slate-50/50 dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 text-xs">
              <span className="font-bold text-slate-500 uppercase tracking-wider block text-[10px]">Security Deposits Held</span>
              <span className="text-base font-extrabold text-slate-800 dark:text-slate-200 block mt-1">₹{dashboardStats.securityDepositsHeld.toLocaleString('en-IN')}</span>
            </div>
            <div className="bg-emerald-50/50 dark:bg-emerald-950/20 p-4 rounded-2xl border border-emerald-100/40 dark:border-emerald-900/40 text-xs">
              <span className="font-bold text-emerald-600 uppercase tracking-wider block text-[10px]">Collection Settle Rate</span>
              <span className="text-base font-extrabold text-emerald-700 block mt-1">{dashboardStats.collectionRate.toFixed(1)}%</span>
            </div>
          </div>

          {/* Graphical Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm">
              <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest mb-4">Monthly collections (Clearing volume)</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" fontSize={10} tickLine={false} />
                    <YAxis fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Bar dataKey="Collections" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm">
              <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest mb-4">Revenue Demands Trend</h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyChartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" fontSize={10} tickLine={false} />
                    <YAxis fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="Revenue" stroke="#10b981" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Invoice Table list */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-black text-xs uppercase tracking-widest text-slate-400">Invoice Registry Ledger</h3>
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <input
                  type="date"
                  value={dateFilter}
                  onChange={e => setDateFilter(e.target.value)}
                  className="px-2 py-1 text-[11px] border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-500"
                />
                {dateFilter && (
                  <button onClick={() => setDateFilter('')} className="text-[10px] text-indigo-500 font-bold hover:underline cursor-pointer">Clear</button>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold">
                    <th className="pb-3">Invoice Number</th>
                    <th className="pb-3">Tenant Name</th>
                    <th className="pb-3">Due Date</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-bold">No matching invoice demands found.</td>
                    </tr>
                  ) : (
                    filteredInvoices.map(inv => {
                      const tenant = tenants.find(t => t.id === inv.tenantId);
                      return (
                        <tr
                          key={inv.id}
                          onClick={() => setSelectedInvoice(inv)}
                          className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 cursor-pointer transition-colors ${
                            selectedInvoice?.id === inv.id ? 'bg-indigo-50/30 dark:bg-indigo-950/20 font-bold' : ''
                          }`}
                        >
                          <td className="py-3 font-semibold text-slate-900 dark:text-white">{inv.invoiceNumber}</td>
                          <td className="py-3 text-slate-700 dark:text-slate-300">{tenant?.companyName || 'N/A'}</td>
                          <td className="py-3 text-slate-500">{inv.dueDate}</td>
                          <td className="py-3">
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                              inv.status === 'Paid' ? 'bg-emerald-500 text-white' :
                              inv.status === 'Overdue' ? 'bg-rose-500 text-white' :
                              inv.status === 'Partially Paid' ? 'bg-amber-500 text-white' :
                              inv.status === 'Draft' ? 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300' :
                              inv.status === 'Cancelled' ? 'bg-rose-100 text-rose-700' :
                              'bg-indigo-500 text-white'
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-3 text-right font-black text-slate-900 dark:text-white">₹{inv.totalAmount.toLocaleString('en-IN')}</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Invoice Inspection Details Pane */}
          <div className="space-y-6">
            {selectedInvoice ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-md space-y-6">
                <div className="flex justify-between items-start border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h4 className="font-extrabold text-slate-900 dark:text-white text-sm">Commercial Tax Invoice</h4>
                    <span className="text-[10px] font-mono text-slate-400 block mt-0.5">{selectedInvoice.invoiceNumber}</span>
                  </div>
                  <button onClick={() => setSelectedInvoice(null)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
                </div>

                {/* Workflow Status Timeline representation */}
                <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="font-black text-slate-400 uppercase tracking-widest">Workflow Timeline</span>
                    <span className="font-bold text-indigo-500">Current: {selectedInvoice.status}</span>
                  </div>
                  
                  {/* Status History Audit Log */}
                  <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                    {(selectedInvoice.statusHistory || []).map((sh, idx) => (
                      <div key={idx} className="flex gap-2 text-[10px] leading-relaxed border-l-2 border-indigo-500 pl-2">
                        <div>
                          <p className="font-bold text-slate-700 dark:text-slate-300">{sh.status} <span className="text-slate-400 text-[9px] font-normal">by {sh.updatedBy} ({sh.date})</span></p>
                          {sh.notes && <p className="text-slate-500 text-[9px] font-mono">{sh.notes}</p>}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Transition Control Buttons */}
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-150">
                    {selectedInvoice.status === 'Draft' && (
                      <button
                        onClick={() => handleTransitionStatus(selectedInvoice.id, 'Generated', 'Invoiced auto-pushed to system')}
                        className="px-2 py-1 bg-indigo-500 text-white rounded text-[9px] font-bold cursor-pointer"
                      >
                        Publish (Generated)
                      </button>
                    )}
                    {selectedInvoice.status === 'Generated' && (
                      <button
                        onClick={() => handleTransitionStatus(selectedInvoice.id, 'Approved', 'Approved by Senior Account Auditor')}
                        className="px-2 py-1 bg-emerald-500 text-white rounded text-[9px] font-bold cursor-pointer"
                      >
                        Approve Invoicing
                      </button>
                    )}
                    {selectedInvoice.status === 'Approved' && (
                      <button
                        onClick={() => handleTransitionStatus(selectedInvoice.id, 'Sent', 'Invoiced dispatched via Mail & SMS templates')}
                        className="px-2 py-1 bg-slate-800 text-white rounded text-[9px] font-bold cursor-pointer"
                      >
                        Mark as Dispatched (Sent)
                      </button>
                    )}
                    {(selectedInvoice.status === 'Sent' || selectedInvoice.status === 'Unpaid') && (
                      <button
                        onClick={() => handleTransitionStatus(selectedInvoice.id, 'Overdue', 'Due date elapsed without payment receipt')}
                        className="px-2 py-1 bg-rose-500 text-white rounded text-[9px] font-bold cursor-pointer"
                      >
                        Mark as Overdue
                      </button>
                    )}
                    {selectedInvoice.status !== 'Cancelled' && selectedInvoice.status !== 'Paid' && (
                      <button
                        onClick={() => handleTransitionStatus(selectedInvoice.id, 'Cancelled', 'Discharge demands cancelled due to contract revision')}
                        className="px-2 py-1 bg-slate-200 text-slate-700 rounded text-[9px] font-bold cursor-pointer"
                      >
                        Cancel Demand
                      </button>
                    )}
                  </div>
                </div>

                {/* Particulars */}
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-slate-400">Base Rental Rate:</span>
                    <span className="font-semibold">₹{selectedInvoice.baseRent.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-slate-400">GST collected (18%):</span>
                    <span className="font-semibold">₹{selectedInvoice.gstAmount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-slate-400">Facility Maintenance:</span>
                    <span className="font-semibold">₹{selectedInvoice.maintenanceCharges.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1">
                    <span className="text-slate-400">Sub-meter Electricity:</span>
                    <span className="font-semibold">₹{selectedInvoice.electricityCharges.toLocaleString('en-IN')}</span>
                  </div>
                  {selectedInvoice.discountAmount > 0 && (
                    <div className="flex justify-between border-b pb-1 text-emerald-600 font-bold">
                      <span>Rent Discount:</span>
                      <span>- ₹{selectedInvoice.discountAmount.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-extrabold text-indigo-600 dark:text-indigo-400 pt-1">
                    <span>Total Bill:</span>
                    <span>₹{selectedInvoice.totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                {/* Cleared Payment Receipt log */}
                {selectedInvoice.paymentHistory.length > 0 && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/20 p-3 rounded-xl text-[10px] space-y-1">
                    <span className="font-black text-emerald-600 block uppercase">Incoming Wire Audit Log:</span>
                    {selectedInvoice.paymentHistory.map((ph, i) => (
                      <div key={i} className="flex justify-between text-slate-600 dark:text-slate-400">
                        <span>Paid on {ph.date}:</span>
                        <span className="font-bold">₹{ph.amount.toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* AI Advisor Panel */}
                <div className="border-t pt-4 space-y-2">
                  <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Gemini Tax & Penalty Auditor
                  </span>
                  {aiInsights ? (
                    <p className="text-[10px] p-3 bg-indigo-500/5 text-slate-600 dark:text-slate-400 rounded-xl whitespace-pre-line leading-relaxed">{aiInsights}</p>
                  ) : (
                    <button
                      onClick={handleGenerateFinancialInsights}
                      disabled={isAiLoading}
                      className="w-full py-1.5 bg-gradient-to-r from-indigo-500 to-indigo-600 text-white font-bold text-[10px] uppercase rounded-lg hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center gap-1"
                    >
                      {isAiLoading ? 'Analyzing...' : 'Run GST Tax & Overdue Analysis'}
                    </button>
                  )}
                </div>

                {/* Record payment actions */}
                {selectedInvoice.status !== 'Paid' && selectedInvoice.status !== 'Cancelled' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setPayAmount(getInvoiceOutstanding(selectedInvoice));
                        setShowPayModal(true);
                      }}
                      className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl cursor-pointer"
                    >
                      Record Wire Cash
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/60 dark:border-slate-800 shadow-sm text-center">
                <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-xs text-slate-400 font-bold">Select any invoice row to run tax audit analyses or change state workflows.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'receipts' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Receipts list */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm">
            <h3 className="font-black text-xs uppercase tracking-widest text-slate-400 mb-4">Clearing Deposit receipts</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-slate-400 font-bold">
                    <th className="pb-2">Receipt No</th>
                    <th className="pb-2">Payment Date</th>
                    <th className="pb-2">Method</th>
                    <th className="pb-2">UTR/Reference</th>
                    <th className="pb-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-bold">No receipt transactions generated.</td>
                    </tr>
                  ) : (
                    payments.map(pmt => (
                      <tr
                        key={pmt.id}
                        onClick={() => setSelectedPayment(pmt)}
                        className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 cursor-pointer transition-colors ${
                          selectedPayment?.id === pmt.id ? 'bg-indigo-50/30 dark:bg-indigo-950/20 font-bold' : ''
                        }`}
                      >
                        <td className="py-3 font-semibold">{pmt.receiptNumber}</td>
                        <td className="py-3 text-slate-500">{pmt.paymentDate}</td>
                        <td className="py-3 text-slate-600">{pmt.paymentMethod}</td>
                        <td className="py-3 text-slate-400 font-mono">{pmt.transactionReference}</td>
                        <td className="py-3 text-right font-black text-slate-900 dark:text-white">₹{pmt.amount.toLocaleString('en-IN')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Receipt Exporter Panel */}
          <div>
            {selectedPayment ? (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-md text-xs space-y-4 text-slate-700 dark:text-slate-300">
                <div className="border-b pb-2">
                  <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">Receipt Delivery Panel</h4>
                  <span className="text-[10px] text-slate-400 font-mono">{selectedPayment.receiptNumber}</span>
                </div>

                <div className="space-y-1.5 text-slate-600 dark:text-slate-400">
                  <p>Amount Cleared: <span className="font-extrabold text-indigo-600">₹{selectedPayment.amount.toLocaleString('en-IN')}</span></p>
                  <p>Settlement Date: <span>{selectedPayment.paymentDate}</span></p>
                  <p>Receiver Agent: <span className="font-medium">{selectedPayment.receivedBy}</span></p>
                </div>

                {/* Security and QR badge */}
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border flex items-center gap-3">
                  <QrCode className="w-10 h-10 text-indigo-600" />
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Receipt Authenticity</span>
                    <span className="text-[9px] text-emerald-600 font-black flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Secured e-Stamp Verify
                    </span>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <button
                    onClick={() => handleDownloadReceiptPdf(selectedPayment)}
                    className="w-full py-2 bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer flex items-center justify-center gap-1"
                  >
                    <Download className="w-4 h-4" /> Download PDF Receipt
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleShareReceipt(selectedPayment, 'email')}
                      className="flex-1 py-1.5 border border-slate-200 hover:bg-slate-50 font-semibold rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1"
                    >
                      <Mail className="w-3.5 h-3.5" /> Share Email
                    </button>
                    <button
                      onClick={() => handleShareReceipt(selectedPayment, 'whatsapp')}
                      className="flex-1 py-1.5 border border-slate-200 hover:bg-slate-50 font-semibold rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200/60 dark:border-slate-800 shadow-sm text-center">
                <CheckCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-xs text-slate-400 font-bold">Select any transaction receipt to export, share on WhatsApp, or compile PDF invoices.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'ledgers' && (
        <div className="space-y-6">
          {/* Ledger Type selector */}
          <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200/60 dark:border-slate-800">
            {(['rent', 'tenant', 'property', 'security', 'gst', 'late'] as const).map(lt => (
              <button
                key={lt}
                onClick={() => setLedgerTab(lt)}
                className={`px-3 py-1.5 text-xs font-black capitalize rounded-xl transition-all cursor-pointer ${
                  ledgerTab === lt
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-sm font-extrabold'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {lt === 'rent' ? 'Rent Ledger' :
                 lt === 'tenant' ? 'Tenant Ledger' :
                 lt === 'property' ? 'Property Ledger' :
                 lt === 'security' ? 'Security Deposit Ledger' :
                 lt === 'gst' ? 'GST Ledger' : 'Late Fee Ledger'}
              </button>
            ))}
          </div>

          {/* Dropdown Filters for specific ledgers */}
          {ledgerTab === 'tenant' && (
            <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Select Tenant Profile:</span>
              <select
                value={selTenantId}
                onChange={e => setSelTenantId(e.target.value)}
                className="px-3 py-1.5 border rounded-xl bg-slate-50 dark:bg-slate-950 text-xs outline-none focus:border-indigo-500"
              >
                <option value="">-- Choose Tenant Company --</option>
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.companyName} ({t.contactPerson})</option>
                ))}
              </select>
            </div>
          )}

          {ledgerTab === 'property' && (
            <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Select Real-Estate Asset:</span>
              <select
                value={selPropertyId}
                onChange={e => setSelPropertyId(e.target.value)}
                className="px-3 py-1.5 border rounded-xl bg-slate-50 dark:bg-slate-950 text-xs outline-none focus:border-indigo-500"
              >
                <option value="">-- Choose Property --</option>
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.location})</option>
                ))}
              </select>
            </div>
          )}

          {/* Running Balance Ledger Display Table */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm">
            <div className="flex justify-between items-center mb-4 border-b pb-3">
              <h4 className="font-extrabold text-xs uppercase text-slate-400 tracking-widest">Running Ledger Account Log</h4>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded">Automatically Reconciled</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-slate-400 font-bold">
                    <th className="pb-2">Posting Date</th>
                    <th className="pb-2">Account Particulars</th>
                    <th className="pb-2 text-right">Debit (Charge)</th>
                    <th className="pb-2 text-right">Credit (Cleared)</th>
                    <th className="pb-2 text-right">Running Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {ledgerRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400 font-bold">No registered entries posted in this ledger account.</td>
                    </tr>
                  ) : (
                    ledgerRows.map((row, index) => (
                      <tr key={index} className="text-slate-700 dark:text-slate-300">
                        <td className="py-3 font-mono text-[11px]">{row.date}</td>
                        <td className="py-3 font-semibold">{row.particulars}</td>
                        <td className="py-3 text-right text-rose-500 font-semibold">{row.debit > 0 ? `₹${row.debit.toLocaleString('en-IN')}` : '-'}</td>
                        <td className="py-3 text-right text-emerald-500 font-semibold">{row.credit > 0 ? `₹${row.credit.toLocaleString('en-IN')}` : '-'}</td>
                        <td className={`py-3 text-right font-black ${row.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                          ₹{row.balance.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reminders' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Reminders setup configurations */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b pb-3">
                <h3 className="font-extrabold text-xs text-slate-400 uppercase tracking-widest flex items-center gap-1">
                  <Bell className="w-4 h-4 text-indigo-500" />
                  Customized Dunning Notification Templates
                </h3>
                <button
                  onClick={handleTriggerReminders}
                  className="px-3 py-1 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-700 cursor-pointer flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" /> Trigger Scan Engine
                </button>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Configure customizable templates below. Use placeholders <code className="font-mono text-indigo-500 font-bold">{'{tenant}'}</code>, <code className="font-mono text-indigo-500 font-bold">{'{invoice}'}</code>, <code className="font-mono text-indigo-500 font-bold">{'{amount}'}</code>, and <code className="font-mono text-indigo-500 font-bold">{'{due_date}'}</code> for real-time customer data hydration.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-black text-slate-700 dark:text-slate-300">7 Days Before Due Date</label>
                  <textarea
                    value={reminderTemplates.before7}
                    onChange={e => setReminderTemplates(prev => ({ ...prev, before7: e.target.value }))}
                    className="w-full h-16 p-2 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-indigo-500 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 text-[11px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-black text-slate-700 dark:text-slate-300">3 Days Before Due Date</label>
                  <textarea
                    value={reminderTemplates.before3}
                    onChange={e => setReminderTemplates(prev => ({ ...prev, before3: e.target.value }))}
                    className="w-full h-16 p-2 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-indigo-500 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 text-[11px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-black text-slate-700 dark:text-slate-300">On Due Date Demand</label>
                  <textarea
                    value={reminderTemplates.onDue}
                    onChange={e => setReminderTemplates(prev => ({ ...prev, onDue: e.target.value }))}
                    className="w-full h-16 p-2 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-indigo-500 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 text-[11px]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="font-black text-slate-700 dark:text-slate-300">3 Days Overdue Reminder</label>
                  <textarea
                    value={reminderTemplates.after3}
                    onChange={e => setReminderTemplates(prev => ({ ...prev, after3: e.target.value }))}
                    className="w-full h-16 p-2 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-indigo-500 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 text-[11px]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Trigger Dispatch log */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 shadow-sm space-y-3">
            <h4 className="font-black text-xs text-slate-400 uppercase tracking-widest border-b pb-2">Reminder Outbox logs</h4>
            <div className="space-y-2 max-h-[300px] overflow-y-auto text-[11px] font-mono leading-relaxed pr-1 text-slate-600 dark:text-slate-400">
              {reminderStatusLogs.length === 0 ? (
                <p className="text-center text-slate-400 py-12">No recently triggered outbox dispatches.</p>
              ) : (
                reminderStatusLogs.map((log, i) => (
                  <p key={i} className="p-2 border bg-slate-50 dark:bg-slate-950 rounded-lg border-slate-100">{log}</p>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODALS & PORTALS */}

      {/* Manual invoice generation popup drawer */}
      {showManualModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 text-xs">
            <div className="flex justify-between items-center border-b pb-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Draft Manual Rent Demands</h3>
              <button onClick={() => setShowManualModal(false)} className="p-1 hover:bg-slate-150 rounded"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleCreateManualInvoice} className="space-y-4">
              <div className="space-y-1">
                <label className="font-bold text-slate-600">Select Active Tenant Lease *</label>
                <select
                  required
                  value={selLeaseId}
                  onChange={e => setSelLeaseId(e.target.value)}
                  className="w-full p-2 border border-slate-200 dark:border-slate-800 rounded-xl bg-transparent outline-none focus:border-indigo-500"
                >
                  <option value="">-- Choose lease --</option>
                  {leases.filter(l => l.status === 'Active').map(l => (
                    <option key={l.id} value={l.id}>
                      {tenants.find(t => t.id === l.tenantId)?.companyName} ({l.leaseNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Billing Period Start</label>
                  <input type="date" value={manPeriodStart} onChange={e => setManPeriodStart(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Billing Period End</label>
                  <input type="date" value={manPeriodEnd} onChange={e => setManPeriodEnd(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600">Due Date *</label>
                <input type="date" required value={manDueDate} onChange={e => setManDueDate(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Base Rent *</label>
                  <input type="number" required value={manBaseRent} onChange={e => setManBaseRent(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Maintenance</label>
                  <input type="number" value={manMaint} onChange={e => setManMaint(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Electricity Est</label>
                  <input type="number" value={manElec} onChange={e => setManElec(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Water Utility</label>
                  <input type="number" value={manWater} onChange={e => setManWater(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Parking charges</label>
                  <input type="number" value={manParking} onChange={e => setManParking(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Special Discount</label>
                  <input type="number" value={manDiscount} onChange={e => setManDiscount(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg text-emerald-600" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600">Demand Remarks</label>
                <textarea value={manNotes} onChange={e => setManNotes(e.target.value)} placeholder="e.g. Utility subcomponents included." className="w-full h-16 p-2 border border-slate-200 rounded-lg" />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Draft Rent Tax Invoice
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Record payment wire modal */}
      {showPayModal && selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-sm w-full space-y-6 border border-slate-200">
            <div className="flex justify-between items-center border-b pb-3">
              <h4 className="font-black text-slate-900 dark:text-white text-base">Record Bank Settlement</h4>
              <button onClick={() => setShowPayModal(false)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-600">Paying Amount (INR) *</label>
                <input
                  type="number"
                  required
                  value={payAmount}
                  onChange={e => setPayAmount(Number(e.target.value))}
                  className="w-full p-2 border rounded-lg outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600">Deposit Wire Method</label>
                <select
                  value={payMethod}
                  onChange={e => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full p-2 border rounded-lg outline-none"
                >
                  <option value="UPI">UPI Transfer</option>
                  <option value="Bank Transfer">Direct Bank Transfer</option>
                  <option value="NEFT">NEFT / RTGS Wire</option>
                  <option value="Cheque">Corporate Cheque</option>
                  <option value="Cash">Cash Receipt</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600">UTR / Cheque transaction No *</label>
                <input
                  type="text"
                  required
                  value={payRef}
                  onChange={e => setPayRef(e.target.value)}
                  placeholder="e.g. YESB-001248-UTR"
                  className="w-full p-2 border rounded-lg outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600">Verification remarks</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={e => setPayNotes(e.target.value)}
                  placeholder="e.g. Settle partial balance"
                  className="w-full p-2 border rounded-lg outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Settle & Record Clearing Receipt
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
