/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  FileText,
  User,
  Building,
  Calendar,
  ShieldAlert,
  Percent,
  TrendingUp,
  X,
  Plus,
  PenTool,
  CheckCircle,
  Download,
  Activity,
  Award,
  Sparkles,
  Pencil,
  Trash2,
  PlusCircle
} from 'lucide-react';
import { LeaseAgreement, Property, Building as BuildingType, RentableUnit, Tenant, Invoice } from '../types';

interface LeasesProps {
  leases: LeaseAgreement[];
  setLeases: React.Dispatch<React.SetStateAction<LeaseAgreement[]>>;
  properties: Property[];
  buildings: BuildingType[];
  units: RentableUnit[];
  setUnits: React.Dispatch<React.SetStateAction<RentableUnit[]>>;
  tenants: Tenant[];
  invoices: Invoice[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
  currentRole: string;
  deleteRecord: (tableName: string, id: string, name: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings') => Promise<boolean>;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

export default function Leases({
  leases,
  setLeases,
  properties,
  buildings,
  units,
  setUnits,
  tenants,
  invoices,
  setInvoices,
  addAuditLog,
  currentRole,
  deleteRecord,
  showToast
}: LeasesProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedLease, setSelectedLease] = useState<LeaseAgreement | null>(null);
  const [editingLease, setEditingLease] = useState<LeaseAgreement | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  // Date Filter State
  const [dateFilter, setDateFilter] = useState('');

  // Quick Invoice modal state
  const [showQuickInvoiceModal, setShowQuickInvoiceModal] = useState(false);
  const [quickPeriodStart, setQuickPeriodStart] = useState('2026-07-01');
  const [quickPeriodEnd, setQuickPeriodEnd] = useState('2026-07-31');
  const [quickDueDate, setQuickDueDate] = useState('2026-07-15');
  const [quickRent, setQuickRent] = useState(0);
  const [quickMaint, setQuickMaint] = useState(0);
  const [quickElec, setQuickElec] = useState(0);
  const [quickDiscount, setQuickDiscount] = useState(0);

  // Pre-populate quick states when selectedLease changes
  React.useEffect(() => {
    if (selectedLease) {
      setQuickRent(selectedLease.rentAmount);
      const unit = units.find(u => u.id === selectedLease.unitId);
      setQuickMaint(unit?.maintenanceCharges || 0);
      setQuickElec(unit?.utilityChargesEstimate || 0);
    }
  }, [selectedLease, units]);

  const handleCreateQuickInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLease) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const gstAmount = (Number(quickRent) + Number(quickMaint)) * 0.18;
    const total = Number(quickRent) + Number(quickMaint) + Number(quickElec) + gstAmount - Number(quickDiscount);
    const invNumber = `INV-QUICK-${Math.floor(1000 + Math.random() * 9000)}`;

    const newInvoice: Invoice = {
      id: `inv-quick-${Date.now()}`,
      invoiceNumber: invNumber,
      leaseId: selectedLease.id,
      tenantId: selectedLease.tenantId,
      propertyId: selectedLease.propertyId,
      unitId: selectedLease.unitId,
      billingPeriodStart: quickPeriodStart,
      billingPeriodEnd: quickPeriodEnd,
      issueDate: todayStr,
      dueDate: quickDueDate,
      baseRent: Number(quickRent),
      gstAmount,
      maintenanceCharges: Number(quickMaint),
      electricityCharges: Number(quickElec),
      waterCharges: 0,
      parkingCharges: 0,
      penaltyCharges: 0,
      discountAmount: Number(quickDiscount),
      lateFee: 0,
      totalAmount: total,
      status: 'Draft',
      paymentHistory: [],
      lateFeeRules: '18% p.a. interest post due date.',
      notes: 'Quick invoice generated directly from active lease deed agreement view.',
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=UPI://pay?pa=rentflow@yesbank&am=${total}&tn=${invNumber}`,
      paymentLink: `https://pay.rentflow.com/pay/${invNumber}`,
      statusHistory: [
        { status: 'Draft', date: todayStr, updatedBy: currentRole, notes: 'Direct lease invoice demand drafted' }
      ]
    };

    setInvoices(prev => [newInvoice, ...prev]);
    addAuditLog('Create Quick Invoice', 'Billing', `Quick-drafted invoice ${invNumber} for active lease ${selectedLease.leaseNumber}`);
    showToast(`Invoice ${invNumber} generated! Open Billing tab to review or approve.`, 'success');
    setShowQuickInvoiceModal(false);
  };

  const handleDownloadPdf = () => {
    if (!selectedLease) return;
    const tenant = tenants.find(t => t.id === selectedLease.tenantId);
    const unit = units.find(u => u.id === selectedLease.unitId);
    const property = properties.find(p => p.id === selectedLease.propertyId);

    try {
      // Initialize PDF
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Background accent
      doc.setFillColor(248, 250, 252); // light background (slate 50)
      doc.rect(0, 0, 210, 297, 'F');

      // Decorative Amber Top Bar (Government/Stamp duty feel)
      doc.setFillColor(180, 83, 9); // Amber 700
      doc.rect(0, 0, 210, 5, 'F');

      // Stamp Duty Box (high contrast stamp duty header)
      doc.setDrawColor(217, 119, 6); // Amber 600
      doc.setLineDashPattern([2, 2], 0);
      doc.setFillColor(254, 243, 199); // Amber 100/50
      doc.rect(15, 12, 180, 28, 'FD');
      doc.setLineDashPattern([], 0); // Reset dash style

      doc.setTextColor(180, 83, 9); // Amber 700
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(10);
      doc.text('GOVERNMENT OF UTTAR PRADESH e-STAMP CERTIFICATE', 105, 18, { align: 'center' });
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(120, 53, 4);
      doc.text('e-Stamp Duty Receipt ID: STAMP-UP-2026-991048  |  Stamp Duty Paid: INR 500  |  Status: SECURE & VERIFIED', 105, 23, { align: 'center' });
      doc.setFont('Helvetica', 'bold');
      doc.text('DEED CERTIFICATE OF HIGH-SECURITY DIGITAL REGISTRATION', 105, 28, { align: 'center' });

      // Document Title
      doc.setTextColor(30, 41, 59); // Slate 800
      doc.setFontSize(15);
      doc.setFont('Helvetica', 'bold');
      doc.text('COMMERCIAL LEASE DEED AGREEMENT', 105, 48, { align: 'center' });
      
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.setFont('Helvetica', 'normal');
      doc.text(`Agreement Reference Number: ${selectedLease.leaseNumber}`, 105, 54, { align: 'center' });

      // Thin separator line
      doc.setDrawColor(203, 213, 225); // Slate 300
      doc.line(15, 58, 195, 58);

      // Section: Preamble
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(9);
      doc.setFont('Helvetica', 'normal');
      const preambleText = `This LEASE AGREEMENT is entered on ${selectedLease.startDate} by and between RentFlow Commercial Properties (hereinafter referred to as the "Lessor"), and ${tenant?.companyName || 'N/A'} (hereinafter referred to as the "Lessee").`;
      const preambleLines = doc.splitTextToSize(preambleText, 180);
      doc.text(preambleLines, 15, 65);

      // Section: Premises Details Table
      doc.setFillColor(255, 255, 255);
      doc.rect(15, 75, 180, 24, 'F');
      doc.setDrawColor(226, 232, 240); // Slate 200
      doc.rect(15, 75, 180, 24, 'D');

      doc.setFont('Helvetica', 'bold');
      doc.text('PREMISES DETAILS', 18, 80);
      doc.setFont('Helvetica', 'normal');
      doc.text(`Property Name: ${property?.name || 'RentFlow Complex'}`, 18, 85);
      doc.text(`Unit Number: Unit ${unit?.unitNumber || 'N/A'} (Floor ${unit?.floor || '0'})`, 18, 90);
      doc.text(`Area / Size: ${unit?.areaSqFt || 0} Sq. Ft.`, 18, 95);

      doc.text(`Lessor contact: ${property?.ownerContact || 'N/A'}`, 110, 85);
      doc.text(`Premises Type: ${unit?.type || 'Commercial Space'}`, 110, 90);
      doc.text(`Location: ${property?.location || 'N/A'}`, 110, 95);

      // Section: Lease Covenants (Lock-in, notice, rent)
      doc.setFillColor(255, 255, 255);
      doc.rect(15, 104, 180, 34, 'F');
      doc.rect(15, 104, 180, 34, 'D');

      doc.setFont('Helvetica', 'bold');
      doc.text('CORE COVENANTS & FINANCIAL TERMS', 18, 109);
      doc.setFont('Helvetica', 'normal');
      doc.text(`Monthly Rent: INR ${selectedLease.rentAmount.toLocaleString('en-IN')}/mo`, 18, 114);
      doc.text(`Security Deposit: INR ${selectedLease.securityDeposit.toLocaleString('en-IN')}`, 18, 119);
      doc.text(`Notice Exit Period: ${selectedLease.noticePeriodMonths} Months`, 18, 124);
      doc.text(`Lock-in Period: ${selectedLease.lockInPeriodMonths} Months`, 18, 129);

      doc.text(`Escalation: ${selectedLease.escalationPercentage}% per ${selectedLease.escalationIntervalYears} year(s)`, 110, 114);
      doc.text(`Start Date: ${selectedLease.startDate}`, 110, 119);
      doc.text(`End Date: ${selectedLease.endDate}`, 110, 124);
      doc.text(`Status: ${selectedLease.status}`, 110, 129);

      // Section: Rent Escalation Schedule Table
      doc.setFont('Helvetica', 'bold');
      doc.text('RENT ESCALATION SCHEDULE TIMELINE', 15, 145);
      doc.line(15, 147, 195, 147);

      let currentY = 152;
      doc.setFont('Helvetica', 'bold');
      doc.text('Year Milestone', 18, currentY);
      doc.text('Effective From Date', 70, currentY);
      doc.text('Monthly Rent (INR)', 130, currentY);
      doc.line(15, currentY + 2, 195, currentY + 2);
      
      currentY += 7;
      doc.setFont('Helvetica', 'normal');
      
      // First year base
      doc.text('Year 1 (Base Year)', 18, currentY);
      doc.text(selectedLease.startDate, 70, currentY);
      doc.text(`INR ${selectedLease.rentAmount.toLocaleString('en-IN')}/mo`, 130, currentY);
      currentY += 6;

      // Remaining revision schedules
      if (selectedLease.rentRevisionSchedule && Array.isArray(selectedLease.rentRevisionSchedule)) {
        selectedLease.rentRevisionSchedule.forEach((rev, idx) => {
          doc.text(`Year ${idx + 2} (${selectedLease.escalationPercentage}% Escalation)`, 18, currentY);
          doc.text(rev.date || '', 70, currentY);
          doc.text(`INR ${rev.amount.toLocaleString('en-IN')}/mo`, 130, currentY);
          currentY += 6;
        });
      }

      // Section: Move-in checklist
      currentY += 4;
      doc.setFont('Helvetica', 'bold');
      doc.text('ASSET HANDOVER VERIFICATION CHECKLIST', 15, currentY);
      doc.line(15, currentY + 2, 195, currentY + 2);
      
      currentY += 7;
      doc.setFont('Helvetica', 'normal');
      if (selectedLease.moveInChecklist && Array.isArray(selectedLease.moveInChecklist)) {
        selectedLease.moveInChecklist.forEach((t) => {
          const checkSymbol = t.completed ? '[X]' : '[  ]';
          doc.text(`${checkSymbol}  ${t.task}`, 18, currentY);
          currentY += 5;
        });
      }

      // Section: Legal Clauses text
      currentY += 4;
      doc.setFont('Helvetica', 'bold');
      doc.text('RENEWAL TERMS & GENERAL DISCLOSURES', 15, currentY);
      doc.line(15, currentY + 2, 195, currentY + 2);
      currentY += 7;
      doc.setFont('Helvetica', 'italic');
      const renewalLines = doc.splitTextToSize(selectedLease.renewalTerms || 'Market rent valuation at expiration, standard right of first refusal to tenant.', 180);
      doc.text(renewalLines, 15, currentY);

      // Section: Digital Signatures Block
      doc.setFont('Helvetica', 'bold');
      doc.text('DIGITAL SIGNATURE AUDIT LOG', 15, 245);
      doc.line(15, 247, 195, 247);

      doc.setFont('Helvetica', 'normal');
      doc.text('LESSOR AUTHORIZED SIGNATORY:', 15, 253);
      doc.setFont('Helvetica', 'bold');
      doc.text('RentFlow Commercial Holdings', 15, 258);
      doc.setFont('Helvetica', 'italic');
      doc.setTextColor(79, 70, 229); // indigo 600
      doc.text('Digitally Verified (System Admin)', 15, 263);
      doc.setTextColor(30, 41, 59);

      doc.setFont('Helvetica', 'normal');
      doc.text('LESSEE AUTHORIZED SIGNATORY:', 110, 253);
      doc.setFont('Helvetica', 'bold');
      doc.text(tenant?.companyName || 'Corporate Partner', 110, 258);
      doc.setFont('Helvetica', 'italic');
      if (selectedLease.signatureSvg) {
        doc.setTextColor(16, 185, 129); // Emerald 500
        doc.text(`Digitally Signed by: ${selectedLease.signatureSvg}`, 110, 263);
        doc.setFont('Helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(`IP: 192.168.12.180  |  Date: ${selectedLease.signatureDate}`, 110, 267);
      } else {
        doc.setTextColor(239, 68, 68); // Red
        doc.text('PENDING DIGITAL SIGNATURE', 110, 263);
      }

      // Save/Download PDF
      doc.save(`Lease_Deed_${selectedLease.leaseNumber}.pdf`);
      
      showToast(`PDF Lease ${selectedLease.leaseNumber} downloaded successfully!`, 'success');
      addAuditLog(
        'Download Lease PDF',
        'Leases',
        `Downloaded formal PDF Lease Deed for agreement ${selectedLease.leaseNumber}`
      );
    } catch (err: any) {
      showToast(`Failed to generate PDF: ${err.message}`, 'error');
    }
  };

  // Filter leases based on date filter
  const filteredLeases = leases.filter(l => {
    if (!dateFilter) return true;
    return l.startDate === dateFilter || l.endDate === dateFilter;
  });

  // Gemini AI Legal Assistant State
  const [aiSummary, setAiSummary] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Clear summary when selected lease changes
  React.useEffect(() => {
    setAiSummary('');
  }, [selectedLease]);

  const handleGenerateSummary = async () => {
    if (!selectedLease) return;
    setIsAiLoading(true);
    setAiSummary('');
    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType: 'lease-summary',
          details: selectedLease,
          context: tenants.find(t => t.id === selectedLease.tenantId)
        })
      });
      const data = await response.json();
      if (data.success) {
        setAiSummary(data.text);
        addAuditLog(
          'AI Lease Summary',
          'Leases',
          `Generated legal AI lease summary for agreement ${selectedLease.leaseNumber}`
        );
      } else {
        setAiSummary(data.text || 'Failed to generate AI Summary. Please check your backend connection.');
      }
    } catch (err: any) {
      setAiSummary(`Error connecting to Gemini engine: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Digital Signature State
  const [isSigning, setIsSigning] = useState(false);
  const [sigText, setSigText] = useState('');

  // New Lease Form State
  const [newLease, setNewLease] = useState<Partial<LeaseAgreement>>({
    leaseNumber: '',
    propertyId: '',
    buildingId: '',
    unitId: '',
    tenantId: '',
    startDate: '',
    endDate: '',
    rentAmount: 0,
    securityDeposit: 0,
    escalationPercentage: 10,
    escalationIntervalYears: 1,
    lockInPeriodMonths: 12,
    noticePeriodMonths: 3,
    renewalTerms: 'Market rent valuation at expiration, standard right of first refusal to tenant.',
    status: 'Draft',
    moveInChecklist: [
      { task: 'Structural Handover inspection signed', completed: false },
      { task: 'Electricity Meter active & reading recorded', completed: false },
      { task: 'Water Meter connection active', completed: false },
      { task: 'Building entry badges issued to staff', completed: false }
    ],
    moveOutChecklist: [
      { task: 'Paint restoration verification', completed: false },
      { task: 'Deductions checklist matching assets', completed: false },
      { task: 'Final utility bills matching readings', completed: false }
    ]
  });

  const handleSelectProperty = (propId: string) => {
    // Auto-select building and set rent details based on Unit
    setNewLease(prev => ({
      ...prev,
      propertyId: propId,
      buildingId: '',
      unitId: ''
    }));
  };

  const handleSelectUnit = (unitId: string) => {
    const unit = units.find(u => u.id === unitId);
    if (!unit) return;

    setNewLease(prev => ({
      ...prev,
      unitId,
      propertyId: unit.propertyId,
      buildingId: unit.buildingId,
      rentAmount: unit.baseRent,
      securityDeposit: unit.securityDeposit
    }));
  };

  const handleCreateLease = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLease.propertyId || !newLease.unitId || !newLease.tenantId) return;

    const leaseId = `lease-${Date.now()}`;
    const leaseNumber = `LSE-2026-${Math.floor(100 + Math.random() * 900)}`;

    // Generate revision schedule
    const startYear = new Date(newLease.startDate || '').getFullYear();
    const endYear = new Date(newLease.endDate || '').getFullYear();
    const interval = Number(newLease.escalationIntervalYears || 1);
    const revisionSchedule: { date: string; amount: number }[] = [];

    let currentRent = Number(newLease.rentAmount || 0);
    for (let yr = startYear + interval; yr < endYear; yr += interval) {
      currentRent = Math.round(currentRent * (1 + Number(newLease.escalationPercentage || 10) / 100));
      revisionSchedule.push({
        date: `${yr}-01-01`,
        amount: currentRent
      });
    }

    const leaseToCreate: LeaseAgreement = {
      ...(newLease as LeaseAgreement),
      id: leaseId,
      leaseNumber,
      rentRevisionSchedule: revisionSchedule,
      status: 'Pending Signature'
    };

    setLeases(prev => [leaseToCreate, ...prev]);
    setSelectedLease(leaseToCreate);

    // Update Unit availability state to Reserved
    setUnits(prev => prev.map(u => {
      if (u.id === leaseToCreate.unitId) {
        return { ...u, availabilityStatus: 'Reserved' };
      }
      return u;
    }));

    addAuditLog(
      'Create Lease',
      'Leases',
      `Drafted lease agreement ${leaseNumber} for tenant ${tenants.find(t => t.id === newLease.tenantId)?.companyName}`,
      '',
      leaseNumber
    );

    showToast(`Successfully drafted lease agreement ${leaseNumber}`, 'success');

    // Reset Form
    setNewLease({
      leaseNumber: '',
      propertyId: '',
      buildingId: '',
      unitId: '',
      tenantId: '',
      startDate: '',
      endDate: '',
      rentAmount: 0,
      securityDeposit: 0,
      escalationPercentage: 10,
      escalationIntervalYears: 1,
      lockInPeriodMonths: 12,
      noticePeriodMonths: 3,
      renewalTerms: 'Market rent valuation at expiration, standard right of first refusal to tenant.',
      status: 'Draft',
      moveInChecklist: [
        { task: 'Structural Handover inspection signed', completed: false },
        { task: 'Electricity Meter active & reading recorded', completed: false },
        { task: 'Water Meter connection active', completed: false },
        { task: 'Building entry badges issued to staff', completed: false }
      ],
      moveOutChecklist: []
    });
    setShowAddForm(false);
  };

  const handleApplySignature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLease || !sigText) return;

    // Apply simulated digital signature
    setLeases(prev => prev.map(l => {
      if (l.id === selectedLease.id) {
        return {
          ...l,
          status: 'Active',
          signatureDate: new Date().toISOString().split('T')[0],
          signatureSvg: sigText
        };
      }
      return l;
    }));

    // Update Unit to Occupied
    setUnits(prev => prev.map(u => {
      if (u.id === selectedLease.unitId) {
        return { ...u, availabilityStatus: 'Occupied' };
      }
      return u;
    }));

    addAuditLog(
      'Digital E-Signature Lease',
      'Leases',
      `Signed and activated lease agreement ${selectedLease.leaseNumber}. Tenant authorized: ${sigText}`
    );

    setSelectedLease(prev => prev ? {
      ...prev,
      status: 'Active',
      signatureDate: new Date().toISOString().split('T')[0],
      signatureSvg: sigText
    } : null);

    setIsSigning(false);
    setSigText('');
  };

  const handleToggleChecklistTask = (leaseId: string, taskIndex: number, listType: 'moveIn' | 'moveOut') => {
    setLeases(prev => prev.map(l => {
      if (l.id === leaseId) {
        const updated = { ...l };
        if (listType === 'moveIn') {
          updated.moveInChecklist = updated.moveInChecklist.map((task, idx) =>
            idx === taskIndex ? { ...task, completed: !task.completed } : task
          );
        } else {
          updated.moveOutChecklist = updated.moveOutChecklist.map((task, idx) =>
            idx === taskIndex ? { ...task, completed: !task.completed } : task
          );
        }
        return updated;
      }
      return l;
    }));

    // Local update for details panel
    setSelectedLease(prev => {
      if (!prev || prev.id !== leaseId) return prev;
      const updated = { ...prev };
      if (listType === 'moveIn') {
        updated.moveInChecklist = updated.moveInChecklist.map((task, idx) =>
          idx === taskIndex ? { ...task, completed: !task.completed } : task
        );
      } else {
        updated.moveOutChecklist = updated.moveOutChecklist.map((task, idx) =>
          idx === taskIndex ? { ...task, completed: !task.completed } : task
        );
      }
      return updated;
    });
  };

  const handleDeleteLease = (id: string, name: string) => {
    if (currentRole !== 'Super Admin') {
      showToast('Unauthorized: Only Super Admin can delete records.', 'error');
      return;
    }
    setDeleteConfirm({ id, name });
  };

  const handleEditLeaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLease || !editingLease.leaseNumber) return;

    setLeases(prev => prev.map(l => l.id === editingLease.id ? editingLease : l));
    addAuditLog(
      'Update Lease',
      'Leases',
      `Updated lease deed agreement: ${editingLease.leaseNumber}`,
      leases.find(l => l.id === editingLease.id)?.leaseNumber || '',
      editingLease.leaseNumber
    );
    showToast(`Successfully updated lease agreement ${editingLease.leaseNumber}`, 'success');
    if (selectedLease?.id === editingLease.id) {
      setSelectedLease(editingLease);
    }
    setEditingLease(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Lease Agreements</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Generate e-signature digital agreements, schedule escalation terms, and audit asset checklists.</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-md shadow-indigo-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Draft Lease Agreement</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Leases Directory */}
        <div className="lg:col-span-2 space-y-4">
          {/* Calendar-select Date Filter for columns */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 rounded-xl">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 dark:text-white text-xs">Filter by Lease Date</h4>
                <p className="text-[10px] text-slate-400">Select any date via calendar table to filter by start/end dates</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="date"
                value={dateFilter}
                onChange={e => setDateFilter(e.target.value)}
                className="px-3 py-1.5 border border-slate-200 dark:border-slate-800 rounded-xl dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-500 text-xs cursor-pointer"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-bold text-xs"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredLeases.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm text-center">
                <Calendar className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No records found</p>
                <p className="text-xs text-slate-400 mt-1">Please adjust your date filter or draft a new lease agreement to start.</p>
              </div>
            ) : (
              filteredLeases.map((l) => {
                const tenant = tenants.find(t => t.id === l.tenantId);
                const prop = properties.find(p => p.id === l.propertyId);
                const unit = units.find(u => u.id === l.unitId);

                return (
                <div
                  key={l.id}
                  onClick={() => setSelectedLease(l)}
                  className={`p-5 bg-white dark:bg-slate-900 rounded-3xl border cursor-pointer transition-all ${
                    selectedLease?.id === l.id
                      ? 'border-indigo-500 ring-2 ring-indigo-500/10 shadow-md'
                      : 'border-slate-200/60 dark:border-slate-800/80 shadow-sm hover:shadow-md'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] font-black text-indigo-500 font-mono tracking-wider">{l.leaseNumber}</span>
                    <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                      l.status === 'Active' ? 'bg-emerald-500 text-white' :
                      l.status === 'Pending Signature' ? 'bg-amber-500 text-white' :
                      'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                    }`}>
                      {l.status}
                    </span>
                  </div>

                  <div className="space-y-1.5 mb-4 text-xs">
                    <h3 className="font-extrabold text-slate-900 dark:text-white truncate">{tenant?.companyName || 'Draft Partner'}</h3>
                    <p className="text-slate-500 dark:text-slate-400 font-medium">Property: {prop?.code} - Unit {unit?.unitNumber}</p>
                    <p className="text-slate-400 flex items-center font-medium">
                      <Calendar className="w-3.5 h-3.5 mr-1 text-slate-400" />
                      {l.startDate} to {l.endDate}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                    <div>
                      <p className="text-slate-400 font-bold uppercase text-[9px]">Base Rent</p>
                      <p className="font-black text-slate-800 dark:text-slate-200">₹{l.rentAmount.toLocaleString('en-IN')}/mo</p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-400 font-bold uppercase text-[9px]">Escalation</p>
                      <p className="font-black text-indigo-500">{l.escalationPercentage}% per {l.escalationIntervalYears}yr</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          </div>
        </div>

        {/* Selected Lease Document Inspector / PDF Viewer Mockup */}
        <div className="space-y-6">
          {selectedLease ? (
            <>
              {/* PDF Preview container representing formal Indian Stamp Act Deed */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-md space-y-6 relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600" />

                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mt-1 text-xs">
                  <span className="text-[10px] font-black font-mono text-indigo-500 uppercase tracking-widest">{selectedLease.leaseNumber}</span>
                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => setEditingLease(selectedLease)}
                      className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
                      title="Edit Lease"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteLease(selectedLease.id, selectedLease.leaseNumber)}
                      className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 rounded-lg cursor-pointer"
                      title="Delete Lease"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Stamp Duty Seal Layout */}
                <div className="border-2 border-dashed border-amber-500/30 p-4 rounded-2xl text-center space-y-1 relative bg-amber-500/5">
                  <span className="absolute top-2 right-2 text-[8px] border border-amber-400 text-amber-500 font-bold px-1.5 py-0.5 rounded font-mono uppercase">Deed Certificate</span>
                  <Award className="w-8 h-8 text-amber-500 mx-auto animate-pulse" />
                  <h4 className="font-serif font-bold text-amber-800 dark:text-amber-300 text-sm tracking-wider uppercase">Government of Uttar Pradesh</h4>
                  <p className="text-[10px] text-amber-600/80 font-mono">e-Stamp Duty Receipt ID: STAMP-UP-2026-991048</p>
                  <p className="text-xs font-black text-slate-800 dark:text-slate-200 mt-1">₹500 / Stamp Duty Paid</p>
                </div>

                {/* Lease Details */}
                <div className="space-y-4 text-xs font-serif leading-relaxed text-slate-700 dark:text-slate-300">
                  <div className="text-center font-bold text-slate-800 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 font-serif uppercase tracking-wide">
                    Commercial Lease Deed Agreement
                  </div>

                  <p className="">
                    This LEASE AGREEMENT is entered on <span className="font-bold underline">{selectedLease.startDate}</span> by and between <span className="font-bold font-sans">RentFlow Commercial Properties</span> (the "Lessor"), and <span className="font-bold font-sans">{tenants.find(t => t.id === selectedLease.tenantId)?.companyName}</span> (the "Lessee").
                  </p>

                  <p className="">
                    WHEREAS the Lessor is the absolute owner of <span className="font-semibold underline">Unit {units.find(u => u.id === selectedLease.unitId)?.unitNumber}</span>, and agrees to grant leasehold rights for a period of <span className="font-semibold">36 Months</span>.
                  </p>

                  {/* Lease Covenants Box */}
                  <div className="p-4 bg-slate-50 dark:bg-slate-950 font-sans text-[11px] rounded-2xl space-y-2 border border-slate-100 dark:border-slate-800">
                    <p className="font-black text-[10px] uppercase text-indigo-500 tracking-wider">Covenants & Escalation Schedules</p>
                    <div className="grid grid-cols-2 gap-2 text-slate-600 dark:text-slate-400">
                      <p>Monthly Lease Rent: <span className="font-bold text-slate-800 dark:text-slate-200">₹{selectedLease.rentAmount.toLocaleString('en-IN')}</span></p>
                      <p>Interest-free Security Deposit: <span className="font-bold text-slate-800 dark:text-slate-200">₹{selectedLease.securityDeposit.toLocaleString('en-IN')}</span></p>
                      <p>Lock-in Period: <span className="font-bold text-slate-800 dark:text-slate-200">{selectedLease.lockInPeriodMonths} Months</span></p>
                      <p>Notice Exit Period: <span className="font-bold text-slate-800 dark:text-slate-200">{selectedLease.noticePeriodMonths} Months</span></p>
                    </div>

                    {/* Rent escalation timeline */}
                    <div className="mt-3 pt-2 border-t border-slate-200/50 dark:border-slate-800/50">
                      <p className="font-bold text-[10px] text-indigo-500 uppercase flex items-center">
                        <TrendingUp className="w-3.5 h-3.5 mr-1" />
                        Escalation Timeline ({selectedLease.escalationPercentage}%)
                      </p>
                      <div className="space-y-1 mt-1 text-[10px] text-slate-500">
                        {selectedLease.rentRevisionSchedule.map((rev, idx) => (
                          <div key={idx} className="flex justify-between font-mono">
                            <span>Escalation Year {idx + 1} ({rev.date}):</span>
                            <span className="font-bold text-slate-700 dark:text-slate-300">₹{rev.amount.toLocaleString('en-IN')}/mo</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Signatures Panel */}
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex justify-between items-end">
                    <div className="text-center w-1/2">
                      <p className="text-[10px] text-slate-400">Lessor Authorized Signatory</p>
                      <div className="h-10 border-b border-slate-200 mx-4 flex items-center justify-center font-serif italic text-indigo-500">
                        RentFlow Admin
                      </div>
                    </div>
                    <div className="text-center w-1/2">
                      <p className="text-[10px] text-slate-400">Lessee Authorized Signatory</p>
                      <div className="h-10 border-b border-slate-200 mx-4 flex items-center justify-center font-serif italic text-emerald-500 font-semibold">
                        {selectedLease.signatureSvg ? (
                          <span className="font-sans underline">{selectedLease.signatureSvg}</span>
                        ) : (
                          <button
                            onClick={() => setIsSigning(true)}
                            className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded text-[10px] font-sans font-bold flex items-center space-x-1 cursor-pointer mx-auto"
                          >
                            <PenTool className="w-3.5 h-3.5" />
                            <span>Sign digitally</span>
                          </button>
                        )}
                      </div>
                      {selectedLease.signatureDate && (
                        <p className="text-[9px] text-slate-400 mt-1">Signed: {selectedLease.signatureDate}</p>
                      )}
                    </div>
                  </div>

                  {/* Gemini Legal AI Assistant */}
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="text-[10px] font-black uppercase text-indigo-500 tracking-wider flex items-center">
                        <Sparkles className="w-3.5 h-3.5 mr-1 text-indigo-500 animate-pulse" />
                        Gemini AI Legal Summarizer
                      </h5>
                      {aiSummary && (
                        <button
                          onClick={() => setAiSummary('')}
                          className="text-[10px] text-slate-400 hover:text-indigo-600 font-bold"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {isAiLoading ? (
                      <div className="space-y-2 p-3 bg-indigo-500/5 rounded-2xl animate-pulse border border-indigo-100/50">
                        <div className="h-3 bg-indigo-200/50 dark:bg-indigo-900/40 rounded w-3/4" />
                        <div className="h-3 bg-indigo-200/50 dark:bg-indigo-900/40 rounded w-5/6" />
                        <div className="h-3 bg-indigo-200/50 dark:bg-indigo-900/40 rounded w-2/3" />
                      </div>
                    ) : aiSummary ? (
                      <div className="p-4 bg-indigo-500/5 text-slate-700 dark:text-slate-300 rounded-2xl text-[11px] leading-relaxed border border-indigo-150/30 whitespace-pre-line font-sans">
                        {aiSummary}
                      </div>
                    ) : (
                      <button
                        onClick={handleGenerateSummary}
                        className="w-full py-2 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-indigo-500/10 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Summarize Lease with Gemini AI</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Exporter triggers */}
                <div className="flex space-x-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={handleDownloadPdf}
                    className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-750 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download PDF Lease</span>
                  </button>

                  {selectedLease.status === 'Active' && (
                    <button
                      onClick={() => setShowQuickInvoiceModal(true)}
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1 cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4 text-white" />
                      <span>Generate Invoice</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Move-in / Move-out checklists */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center">
                  <Activity className="w-4 h-4 mr-1.5 text-indigo-500" />
                  Asset Handover Checklist
                </h4>

                <div className="space-y-4 text-xs">
                  {/* Move-in checklist */}
                  <div>
                    <h5 className="font-bold text-slate-700 dark:text-slate-300 border-b border-slate-100 pb-1 mb-2">Move-in Verification Checklist</h5>
                    <div className="space-y-2">
                      {selectedLease.moveInChecklist.map((task, idx) => (
                        <label key={idx} className="flex items-center space-x-2.5 text-slate-600 dark:text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => handleToggleChecklistTask(selectedLease.id, idx, 'moveIn')}
                            className="w-4 h-4 rounded text-indigo-500"
                          />
                          <span className={task.completed ? 'line-through text-slate-400' : ''}>{task.task}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Move-out checklist */}
                  {selectedLease.moveOutChecklist && selectedLease.moveOutChecklist.length > 0 && (
                    <div>
                      <h5 className="font-bold text-slate-700 dark:text-slate-300 border-b border-slate-100 pb-1 mb-2">Move-out Clearance Checklist</h5>
                      <div className="space-y-2">
                        {selectedLease.moveOutChecklist.map((task, idx) => (
                          <label key={idx} className="flex items-center space-x-2.5 text-slate-600 dark:text-slate-400 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={task.completed}
                              onChange={() => handleToggleChecklistTask(selectedLease.id, idx, 'moveOut')}
                              className="w-4 h-4 rounded text-indigo-500"
                            />
                            <span className={task.completed ? 'line-through text-slate-400' : ''}>{task.task}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm text-center py-16 space-y-3">
              <FileText className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 animate-pulse" />
              <p className="text-xs text-slate-400">Select a lease record to view government e-stamp deeds, monthly escalation tables, digital signature logs, and move-in checklists.</p>
            </div>
          )}
        </div>
      </div>

      {/* Digital E-Signature Input Modal overlay */}
      {isSigning && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-sm w-full space-y-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base">E-Signature Verification</h4>
              <button onClick={() => setIsSigning(false)} className="p-1 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleApplySignature} className="space-y-4 text-xs">
              <p className="text-slate-500">By typing your full legal name below, you authorize a digital binding signature for e-Stamp records.</p>
              
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Authorized Legal Name *</label>
                <input
                  type="text"
                  required
                  value={sigText}
                  onChange={e => setSigText(e.target.value)}
                  placeholder="e.g. Megha Singhal, Director"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 font-serif text-sm italic outline-none focus:border-indigo-500"
                />
              </div>

              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-center text-indigo-500 font-serif italic text-base font-bold">
                {sigText || 'Digital Script Preview'}
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold"
              >
                Sign & Execute Lease
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Draft Lease Agreement overlay Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">Draft Lease Agreement</h3>
              <button onClick={() => setShowAddForm(false)} className="p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreateLease} className="space-y-5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Corporate Tenant *</label>
                <select
                  required
                  value={newLease.tenantId}
                  onChange={e => setNewLease(prev => ({ ...prev, tenantId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                >
                  <option value="">Select Tenant...</option>
                  {tenants.map(t => (
                    <option key={t.id} value={t.id}>{t.companyName}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Target Rentable Unit *</label>
                <select
                  required
                  value={newLease.unitId}
                  onChange={e => {
                    handleSelectUnit(e.target.value);
                  }}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                >
                  <option value="">Select Vacant/Reserved Unit...</option>
                  {units.filter(u => u.availabilityStatus === 'Vacant' || u.availabilityStatus === 'Reserved').map(u => (
                    <option key={u.id} value={u.id}>{u.unitNumber} ({u.type} - {properties.find(p => p.id === u.propertyId)?.code})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={newLease.startDate}
                    onChange={e => setNewLease(prev => ({ ...prev, startDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">End Date *</label>
                  <input
                    type="date"
                    required
                    value={newLease.endDate}
                    onChange={e => setNewLease(prev => ({ ...prev, endDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Monthly Rent Amount (₹ INR)</label>
                  <input
                    type="number"
                    value={newLease.rentAmount}
                    onChange={e => setNewLease(prev => ({ ...prev, rentAmount: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Security Deposit Amount (₹ INR)</label>
                  <input
                    type="number"
                    value={newLease.securityDeposit}
                    onChange={e => setNewLease(prev => ({ ...prev, securityDeposit: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Escalation Percentage (%)</label>
                  <input
                    type="number"
                    value={newLease.escalationPercentage}
                    onChange={e => setNewLease(prev => ({ ...prev, escalationPercentage: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Escalation Interval (Years)</label>
                  <input
                    type="number"
                    value={newLease.escalationIntervalYears}
                    onChange={e => setNewLease(prev => ({ ...prev, escalationIntervalYears: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Lock-in Period (Months)</label>
                  <input
                    type="number"
                    value={newLease.lockInPeriodMonths}
                    onChange={e => setNewLease(prev => ({ ...prev, lockInPeriodMonths: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Notice Period (Months)</label>
                  <input
                    type="number"
                    value={newLease.noticePeriodMonths}
                    onChange={e => setNewLease(prev => ({ ...prev, noticePeriodMonths: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Renewal Specific Terms</label>
                <textarea
                  value={newLease.renewalTerms}
                  onChange={e => setNewLease(prev => ({ ...prev, renewalTerms: e.target.value }))}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Draft Deed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Lease Drawer Modal overlay */}
      {editingLease && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Edit Lease Agreement</h3>
              <button
                onClick={() => setEditingLease(null)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditLeaseSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Lease Number *</label>
                  <input
                    type="text"
                    required
                    value={editingLease.leaseNumber}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, leaseNumber: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Lease Status</label>
                  <select
                    value={editingLease.status}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, status: e.target.value as any }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Pending Signature">Pending Signature</option>
                    <option value="Active">Active</option>
                    <option value="Terminated">Terminated</option>
                    <option value="Expired">Expired</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={editingLease.startDate}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, startDate: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">End Date *</label>
                  <input
                    type="date"
                    required
                    value={editingLease.endDate}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, endDate: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Monthly Rent (₹) *</label>
                  <input
                    type="number"
                    required
                    value={editingLease.rentAmount}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, rentAmount: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Escalation (%) *</label>
                  <input
                    type="number"
                    required
                    value={editingLease.escalationPercentage}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, escalationPercentage: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Interval (Years) *</label>
                  <input
                    type="number"
                    required
                    value={editingLease.escalationIntervalYears}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, escalationIntervalYears: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Lock-in Period (Months)</label>
                  <input
                    type="number"
                    value={editingLease.lockInPeriodMonths}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, lockInPeriodMonths: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Notice Period (Months)</label>
                  <input
                    type="number"
                    value={editingLease.noticePeriodMonths}
                    onChange={e => setEditingLease(prev => prev ? ({ ...prev, noticePeriodMonths: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Renewal / Legal Specific Terms</label>
                <textarea
                  value={editingLease.renewalTerms}
                  onChange={e => setEditingLease(prev => prev ? ({ ...prev, renewalTerms: e.target.value }) : null)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                  rows={3}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingLease(null)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-500 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 max-w-md w-full shadow-2xl space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Confirm Permanent Deletion</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Are you sure you want to permanently delete Lease Agreement <span className="font-bold text-slate-800 dark:text-white">{deleteConfirm.name}</span>? This action is irreversible and will permanently delete the record from the Supabase <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-rose-500">leases</code> table.
            </p>
            <div className="flex justify-end space-x-2 text-xs font-bold pt-2">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const success = await deleteRecord('leases', deleteConfirm.id, deleteConfirm.name, 'Leases');
                  if (success) {
                    setSelectedLease(null);
                  }
                  setDeleteConfirm(null);
                }}
                className="px-3 py-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl cursor-pointer"
              >
                Delete permanently
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Invoice Modal */}
      {showQuickInvoiceModal && selectedLease && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 text-slate-800 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 max-w-sm w-full shadow-2xl space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">Quick Lease Invoice Demand</h3>
              <button onClick={() => setShowQuickInvoiceModal(false)} className="p-1 hover:bg-slate-150 rounded"><X className="w-4 h-4" /></button>
            </div>

            <form onSubmit={handleCreateQuickInvoice} className="space-y-3">
              <div>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Drafting Rent Invoice for:</p>
                <p className="font-bold text-slate-800 dark:text-slate-200 text-xs mt-0.5">{tenants.find(t => t.id === selectedLease.tenantId)?.companyName}</p>
                <p className="text-[10px] text-slate-400 font-mono">Lease Deed Ref: {selectedLease.leaseNumber}</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Period Start</label>
                  <input type="date" value={quickPeriodStart} onChange={e => setQuickPeriodStart(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Period End</label>
                  <input type="date" value={quickPeriodEnd} onChange={e => setQuickPeriodEnd(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-600">Due Date *</label>
                <input type="date" required value={quickDueDate} onChange={e => setQuickDueDate(e.target.value)} className="w-full p-2 border border-slate-200 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Base Rent</label>
                  <input type="number" required value={quickRent} onChange={e => setQuickRent(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Maintenance</label>
                  <input type="number" required value={quickMaint} onChange={e => setQuickMaint(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Electricity Est</label>
                  <input type="number" required value={quickElec} onChange={e => setQuickElec(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-600">Special Discount</label>
                  <input type="number" required value={quickDiscount} onChange={e => setQuickDiscount(Number(e.target.value))} className="w-full p-2 border border-slate-200 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200" />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                Draft Rent Invoice Demand
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
