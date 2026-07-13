/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Wrench,
  AlertTriangle,
  User,
  Building,
  Phone,
  Paperclip,
  Check,
  X,
  Plus,
  Clock,
  Star,
  Settings,
  ShieldCheck,
  Search,
  Filter,
  Sparkles,
  Pencil,
  Trash2
} from 'lucide-react';
import { MaintenanceTicket, Vendor, RentableUnit, Tenant, Property } from '../types';

interface MaintenanceProps {
  maintenance: MaintenanceTicket[];
  setMaintenance: React.Dispatch<React.SetStateAction<MaintenanceTicket[]>>;
  vendors: Vendor[];
  properties: Property[];
  units: RentableUnit[];
  tenants: Tenant[];
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
  currentRole: string;
  deleteRecord: (tableName: string, id: string, name: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings') => Promise<boolean>;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

export default function Maintenance({
  maintenance,
  setMaintenance,
  vendors,
  properties,
  units,
  tenants,
  addAuditLog,
  currentRole,
  deleteRecord,
  showToast
}: MaintenanceProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<MaintenanceTicket | null>(null);
  const [editingTicket, setEditingTicket] = useState<MaintenanceTicket | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  // Tenant feedback and completion photo state variables
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackComments, setFeedbackComments] = useState<string>('');
  const [completionPhotoUrl, setCompletionPhotoUrl] = useState<string>('');

  // Gemini AI Analysis State
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Clear analysis when ticket changes
  React.useEffect(() => {
    setAiAnalysis('');
  }, [selectedTicket]);

  const handleAnalyzeTicket = async () => {
    if (!selectedTicket) return;
    setIsAiLoading(true);
    setAiAnalysis('');
    try {
      const response = await fetch('/api/gemini/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType: 'maintenance-priority',
          details: selectedTicket
        })
      });
      const data = await response.json();
      if (data.success) {
        setAiAnalysis(data.text);
        addAuditLog(
          'AI Maintenance Analysis',
          'Maintenance',
          `Ran AI prioritization and dispatch recommendation for work order ${selectedTicket.ticketNumber}`
        );
      } else {
        setAiAnalysis(data.text || 'Failed to complete AI analysis. Check backend credentials.');
      }
    } catch (err: any) {
      setAiAnalysis(`Error connecting to Gemini engine: ${err.message}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  // Filter criteria
  const [selectedPriority, setSelectedPriority] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // New Ticket Form State
  const [newTicket, setNewTicket] = useState<Partial<MaintenanceTicket>>({
    propertyId: '',
    unitId: '',
    category: 'Plumbing',
    priority: 'Medium',
    subject: '',
    description: '',
    reportedBy: 'Staff Admin',
    photos: ['https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=400&q=80'],
    estimatedCost: 1500,
    status: 'Open'
  });

  // Ticket Updates Form State
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [technicianName, setTechnicianName] = useState('');
  const [costValue, setCostValue] = useState(0);

  // Filtered lists
  const filteredTickets = maintenance.filter(t => {
    const matchPriority = selectedPriority === 'all' || t.priority === selectedPriority;
    const matchStatus = selectedStatus === 'all' || t.status === selectedStatus;
    return matchPriority && matchStatus;
  });

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTicket.propertyId || !newTicket.unitId || !newTicket.subject) return;

    const ticketId = `tkt-${Date.now()}`;
    const ticketNumber = `TKT-${Math.floor(1000 + Math.random() * 9000)}`;

    const ticketToCreate: MaintenanceTicket = {
      ...(newTicket as MaintenanceTicket),
      id: ticketId,
      ticketNumber,
      reportedAt: new Date().toLocaleString(),
      photos: newTicket.photos || []
    };

    setMaintenance(prev => [ticketToCreate, ...prev]);
    addAuditLog(
      'Create Maintenance Ticket',
      'Maintenance',
      `Raised complaint ticket ${ticketNumber}: ${ticketToCreate.subject} under unit: ${units.find(u => u.id === ticketToCreate.unitId)?.unitNumber}`
    );

    // Reset Form
    setNewTicket({
      propertyId: '',
      unitId: '',
      category: 'Plumbing',
      priority: 'Medium',
      subject: '',
      description: '',
      reportedBy: 'Staff Admin',
      photos: ['https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=400&q=80'],
      estimatedCost: 1500,
      status: 'Open'
    });
    setShowAddForm(false);
  };

  const handleUpdateTicketStatus = (ticketId: string, status: any) => {
    setMaintenance(prev => prev.map(t => {
      if (t.id === ticketId) {
        return {
          ...t,
          status,
          completionDate: status === 'Resolved' || status === 'Closed' ? new Date().toLocaleString() : undefined,
          actualCost: status === 'Resolved' || status === 'Closed' ? (costValue > 0 ? costValue : t.estimatedCost) : t.actualCost
        };
      }
      return t;
    }));

    addAuditLog(
      'Update Ticket Status',
      'Maintenance',
      `Modified work order ${selectedTicket?.ticketNumber} status to ${status}`
    );

    setSelectedTicket(prev => prev ? {
      ...prev,
      status,
      completionDate: status === 'Resolved' || status === 'Closed' ? new Date().toLocaleString() : undefined,
      actualCost: status === 'Resolved' || status === 'Closed' ? (costValue > 0 ? costValue : prev.estimatedCost) : prev.actualCost
    } : null);
  };

  const handleAssignVendor = (ticketId: string) => {
    if (!selectedVendorId) return;
    const vendor = vendors.find(v => v.id === selectedVendorId);
    if (!vendor) return;

    setMaintenance(prev => prev.map(t => {
      if (t.id === ticketId) {
        return {
          ...t,
          vendorName: vendor.name,
          vendorPhone: vendor.phone,
          status: 'In Progress',
          assignedStaffName: technicianName || vendor.contactPerson
        };
      }
      return t;
    }));

    addAuditLog(
      'Assign Maintenance Vendor',
      'Maintenance',
      `Linked certified vendor ${vendor.name} to ticket: ${selectedTicket?.ticketNumber}`
    );

    setSelectedTicket(prev => prev ? {
      ...prev,
      vendorName: vendor.name,
      vendorPhone: vendor.phone,
      status: 'In Progress',
      assignedStaffName: technicianName || vendor.contactPerson
    } : null);

    setSelectedVendorId('');
    setTechnicianName('');
  };

  const handleAddFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    setMaintenance(prev => prev.map(t => {
      if (t.id === selectedTicket.id) {
        return {
          ...t,
          tenantFeedbackRating: feedbackRating,
          tenantFeedbackComments: feedbackComments,
          status: 'Closed'
        };
      }
      return t;
    }));
    addAuditLog(
      'Submit Tenant Feedback',
      'Maintenance',
      `Received tenant feedback rating of ${feedbackRating} for work order ${selectedTicket.ticketNumber}`
    );
    setSelectedTicket(prev => prev ? {
      ...prev,
      tenantFeedbackRating: feedbackRating,
      tenantFeedbackComments: feedbackComments,
      status: 'Closed'
    } : null);
    setFeedbackComments('');
  };

  const handleUploadCompletionPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !completionPhotoUrl) return;
    setMaintenance(prev => prev.map(t => {
      if (t.id === selectedTicket.id) {
        return {
          ...t,
          photos: [completionPhotoUrl, ...t.photos],
          status: 'Tenant Feedback'
        };
      }
      return t;
    }));
    addAuditLog(
      'Upload Completion Photo',
      'Maintenance',
      `Uploaded repair completion proof photo for work order ${selectedTicket.ticketNumber}`
    );
    setSelectedTicket(prev => prev ? {
      ...prev,
      photos: [completionPhotoUrl, ...prev.photos],
      status: 'Tenant Feedback'
    } : null);
    setCompletionPhotoUrl('');
  };

  const handleDeleteTicket = (id: string, name: string) => {
    if (currentRole !== 'Super Admin') {
      showToast('Unauthorized: Only Super Admin can delete records.', 'error');
      return;
    }
    setDeleteConfirm({ id, name });
  };

  const handleEditTicketSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTicket || !editingTicket.subject) return;

    setMaintenance(prev => prev.map(t => t.id === editingTicket.id ? editingTicket : t));
    addAuditLog(
      'Update Maintenance',
      'Maintenance',
      `Updated maintenance ticket: ${editingTicket.ticketNumber} (${editingTicket.subject})`,
      maintenance.find(t => t.id === editingTicket.id)?.subject || '',
      editingTicket.subject
    );
    showToast(`Successfully updated ticket ${editingTicket.ticketNumber}`, 'success');
    if (selectedTicket?.id === editingTicket.id) {
      setSelectedTicket(editingTicket);
    }
    setEditingTicket(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Maintenance Tickets</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Dispatch repair crews, allocate budget repair costs, and review tenant feedback rating matrices.</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-md shadow-indigo-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Raise Complaint Ticket</span>
        </button>
      </div>

      {/* Filter and stats banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex flex-wrap gap-4 items-center">
        <div className="flex items-center space-x-2 text-xs font-bold text-slate-400">
          <Filter className="w-4 h-4 text-indigo-500" />
          <span>Filter Workorders:</span>
        </div>

        <select
          value={selectedPriority}
          onChange={e => setSelectedPriority(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none"
        >
          <option value="all">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Critical">Critical</option>
        </select>

        <select
          value={selectedStatus}
          onChange={e => setSelectedStatus(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="On Hold">On Hold</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Ticket List Grid */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTickets.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm text-center">
              <Wrench className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No records found</p>
              <p className="text-xs text-slate-400 mt-1">Please log a maintenance complaint or adjust your filters.</p>
            </div>
          ) : (
            filteredTickets.map((t) => {
              const unit = units.find(u => u.id === t.unitId);
              return (
              <div
                key={t.id}
                onClick={() => setSelectedTicket(t)}
                className={`p-5 bg-white dark:bg-slate-900 rounded-3xl border cursor-pointer transition-all space-y-3.5 ${
                  selectedTicket?.id === t.id
                    ? 'border-indigo-500 ring-2 ring-indigo-500/10 shadow-md'
                    : 'border-slate-200/60 dark:border-slate-800/80 shadow-sm hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-indigo-500 font-mono tracking-wider">{t.ticketNumber}</span>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase ${
                    t.priority === 'Critical' ? 'bg-rose-500 text-white animate-pulse' :
                    t.priority === 'High' ? 'bg-amber-500 text-white' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {t.priority}
                  </span>
                </div>

                <div className="space-y-1 text-xs">
                  <h3 className="font-extrabold text-slate-900 dark:text-white truncate">{t.subject}</h3>
                  <p className="text-slate-500 dark:text-slate-400 font-medium">Unit: <span className="font-bold">{unit?.unitNumber}</span> ({t.category})</p>
                  <p className="text-slate-400 text-[10px]">Reported: {t.reportedAt}</p>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${
                    t.status === 'Resolved' || t.status === 'Closed' ? 'bg-emerald-50 text-emerald-600' :
                    t.status === 'In Progress' ? 'bg-indigo-50 text-indigo-600' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {t.status}
                  </span>
                  <span className="text-slate-400 font-mono font-bold">₹{t.estimatedCost.toLocaleString('en-IN')} Est.</span>
                </div>
              </div>
            );
          })
        )}
        </div>

        {/* Workorder Dispatch details board */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-6">
          {selectedTicket ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] font-black text-indigo-500 font-mono tracking-wider">{selectedTicket.ticketNumber}</span>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight mt-0.5">{selectedTicket.subject}</h3>
                </div>
                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => setEditingTicket(selectedTicket)}
                    className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
                    title="Edit Ticket"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => handleDeleteTicket(selectedTicket.id, selectedTicket.ticketNumber)}
                    className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 rounded-lg cursor-pointer"
                    title="Delete Ticket"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => setSelectedTicket(null)}
                    className="p-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 rounded-lg cursor-pointer"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Photos inspection display */}
              {selectedTicket.photos && selectedTicket.photos.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Site Inspection Attachment</p>
                  <img
                    src={selectedTicket.photos[0]}
                    alt="Inspection damage"
                    className="w-full h-36 rounded-2xl object-cover border border-slate-100"
                  />
                </div>
              )}

              {/* Status workflow dispatcher */}
              <div className="space-y-3">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Complaint lifecycle status</p>
                
                {/* Visual Step Tracker */}
                <div className="flex items-center justify-between px-2 py-3 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800">
                  {['Open', 'Assigned', 'Work Started', 'Completed', 'Tenant Feedback', 'Closed'].map((st, index, arr) => {
                    const isCurrent = selectedTicket.status === st;
                    const isPassed = arr.indexOf(selectedTicket.status as any) >= index;
                    
                    return (
                      <React.Fragment key={st}>
                        {index > 0 && (
                          <div className={`h-[2px] flex-1 mx-1 ${isPassed ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-800'}`} />
                        )}
                        <button
                          onClick={() => handleUpdateTicketStatus(selectedTicket.id, st as any)}
                          title={`Transition to ${st}`}
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[9px] font-bold transition-all shrink-0 cursor-pointer ${
                            isCurrent
                              ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/25 scale-110'
                              : isPassed
                              ? 'bg-indigo-500 text-white'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-500 hover:bg-slate-300'
                          }`}
                        >
                          {index + 1}
                        </button>
                      </React.Fragment>
                    );
                  })}
                </div>
                
                {/* Active Phase Label */}
                <div className="text-center bg-indigo-50 dark:bg-indigo-950/20 py-1.5 px-3 rounded-xl border border-indigo-100/50">
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Active Phase</p>
                  <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">{selectedTicket.status}</p>
                </div>

                {/* Sub-workflows depending on current stage */}
                {selectedTicket.status === 'Completed' && (
                  <form onSubmit={handleUploadCompletionPhoto} className="p-3 bg-indigo-500/5 rounded-2xl border border-indigo-100/40 space-y-2 text-xs">
                    <p className="font-extrabold text-[10px] text-indigo-500 uppercase tracking-wider">1. Upload Repair Proof (Completion Photo)</p>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Paste repair photo URL..."
                        value={completionPhotoUrl}
                        onChange={e => setCompletionPhotoUrl(e.target.value)}
                        className="flex-1 px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg text-xs"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg font-bold"
                      >
                        Submit
                      </button>
                    </div>
                    <p className="text-[9px] text-slate-400">Provide image URL to confirm task completion and trigger Tenant Feedback.</p>
                  </form>
                )}

                {selectedTicket.status === 'Tenant Feedback' && (
                  <form onSubmit={handleAddFeedback} className="p-4 bg-amber-500/5 rounded-2xl border border-amber-500/20 space-y-3 text-xs">
                    <p className="font-extrabold text-[10px] text-amber-600 uppercase tracking-wider">2. Tenant Feedback Evaluation Survey</p>
                    
                    <div className="space-y-1">
                      <label className="font-bold text-slate-600">Satisfaction Rating *</label>
                      <div className="flex items-center space-x-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackRating(star)}
                            className="p-0.5 hover:scale-110 transition-transform cursor-pointer"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                star <= feedbackRating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="font-bold text-slate-700 dark:text-slate-300">({feedbackRating}/5 stars)</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-600">Review Comments</label>
                      <textarea
                        rows={2}
                        placeholder="Tenant comments regarding the technician's repair quality..."
                        value={feedbackComments}
                        onChange={e => setFeedbackComments(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 rounded-lg text-xs"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg cursor-pointer"
                    >
                      Submit Feedback Survey & Close Complaint
                    </button>
                  </form>
                )}
              </div>

              {/* Vendor Management assignment box */}
              {!selectedTicket.vendorName ? (
                <div className="p-4 bg-indigo-500/5 dark:bg-indigo-950/20 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 space-y-3">
                  <p className="font-bold text-[10px] text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">Link Dispatch Crew / Vendor</p>
                  
                  <div className="space-y-2 text-xs">
                    <select
                      value={selectedVendorId}
                      onChange={e => setSelectedVendorId(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                    >
                      <option value="">Select Crew Service...</option>
                      {vendors.map(v => (
                        <option key={v.id} value={v.id}>{v.name} ({v.category})</option>
                      ))}
                    </select>

                    <input
                      type="text"
                      placeholder="Specific Wireman Name"
                      value={technicianName}
                      onChange={e => setTechnicianName(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                    />

                    <button
                      type="button"
                      onClick={() => handleAssignVendor(selectedTicket.id)}
                      className="w-full py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg cursor-pointer"
                    >
                      Assign and Notify
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 space-y-2 text-xs">
                  <p className="font-bold text-[10px] text-slate-400 uppercase tracking-wide">Assigned Vendor Details</p>
                  <p className="font-extrabold text-slate-800 dark:text-slate-200">{selectedTicket.vendorName}</p>
                  <p className="text-slate-500">Contact Dispatcher: <span className="font-bold">{selectedTicket.vendorPhone}</span></p>
                  <p className="text-slate-500">Assigned Technician: {selectedTicket.assignedStaffName}</p>
                </div>
              )}

              {/* Cost Logging */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-100">
                  <p className="text-slate-400 text-[10px] uppercase font-bold">Budget Estimate</p>
                  <p className="font-black text-slate-800 dark:text-slate-200">₹{selectedTicket.estimatedCost.toLocaleString('en-IN')}</p>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-xl border border-slate-100">
                  <p className="text-slate-400 text-[10px] uppercase font-bold">Actual Cost</p>
                  {selectedTicket.status === 'Resolved' || selectedTicket.status === 'Closed' ? (
                    <p className="font-black text-rose-500">₹{(selectedTicket.actualCost || selectedTicket.estimatedCost).toLocaleString('en-IN')}</p>
                  ) : (
                    <div className="mt-1 flex items-center space-x-1">
                      <span className="text-slate-400">₹</span>
                      <input
                        type="number"
                        placeholder="Log Cost"
                        value={costValue}
                        onChange={e => setCostValue(Number(e.target.value))}
                        className="w-16 px-1.5 py-0.5 border border-slate-200 rounded text-xs bg-white text-slate-800"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Gemini AI Maintenance Prioritization & Remediation Planner */}
              <div className="p-4 bg-indigo-500/5 dark:bg-indigo-950/10 rounded-2xl border border-indigo-100/50 dark:border-indigo-900/40 space-y-3">
                <div className="flex items-center justify-between">
                  <h5 className="text-[10px] font-black uppercase text-indigo-500 tracking-wider flex items-center">
                    <Sparkles className="w-3.5 h-3.5 mr-1 text-indigo-500 animate-pulse" />
                    Gemini Dispatch Assessment
                  </h5>
                  {aiAnalysis && (
                    <button
                      onClick={() => setAiAnalysis('')}
                      className="text-[10px] text-slate-400 hover:text-indigo-600 font-bold"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {isAiLoading ? (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-3 bg-indigo-200/50 dark:bg-indigo-900/40 rounded w-3/4" />
                    <div className="h-3 bg-indigo-200/50 dark:bg-indigo-900/40 rounded w-5/6" />
                    <div className="h-3 bg-indigo-200/50 dark:bg-indigo-900/40 rounded w-2/3" />
                  </div>
                ) : aiAnalysis ? (
                  <div className="text-slate-700 dark:text-slate-300 rounded-xl text-[11px] leading-relaxed whitespace-pre-line font-sans">
                    {aiAnalysis}
                  </div>
                ) : (
                  <button
                    onClick={handleAnalyzeTicket}
                    className="w-full py-2.5 bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white rounded-xl text-[11px] font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-indigo-500/10 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Prioritize & Plan with Gemini AI</span>
                  </button>
                )}
              </div>

              {/* Tenant Feedback matrix rating star view */}
              {selectedTicket.tenantFeedbackRating && (
                <div className="p-4 bg-amber-500/5 rounded-2xl border border-amber-500/20 space-y-1.5 text-xs">
                  <p className="font-bold text-amber-700 uppercase text-[9px]">Tenant Completion Evaluation</p>
                  <div className="flex items-center space-x-1.5">
                    <div className="flex space-x-0.5 text-amber-500">
                      {Array.from({ length: selectedTicket.tenantFeedbackRating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-500" />
                      ))}
                    </div>
                    <span className="font-black text-slate-800 dark:text-slate-200">({selectedTicket.tenantFeedbackRating}/5)</span>
                  </div>
                  <p className="text-slate-500 italic">"{selectedTicket.tenantFeedbackComments}"</p>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm text-center py-16 space-y-3">
              <Wrench className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 animate-pulse" />
              <p className="text-xs text-slate-400">Select a maintenance complaint ticket to update progress, assign local mechanical/hvac crews, log costs, and view tenant survey responses.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Ticket overlay Modal */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">Raise Maintenance Ticket</h3>
              <button onClick={() => setShowAddForm(false)} className="p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreateTicket} className="space-y-5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Target Commercial Property *</label>
                <select
                  required
                  value={newTicket.propertyId}
                  onChange={e => setNewTicket(prev => ({ ...prev, propertyId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                >
                  <option value="">Select Property...</option>
                  {properties.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Target Rentable Unit *</label>
                <select
                  required
                  value={newTicket.unitId}
                  onChange={e => setNewTicket(prev => ({ ...prev, unitId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                >
                  <option value="">Select Unit...</option>
                  {units.filter(u => u.propertyId === newTicket.propertyId).map(u => (
                    <option key={u.id} value={u.id}>{u.unitNumber} ({u.type})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Category</label>
                  <select
                    value={newTicket.category}
                    onChange={e => setNewTicket(prev => ({ ...prev, category: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="HVAC">HVAC & Cooling</option>
                    <option value="Plumbing">Plumbing & Sewer</option>
                    <option value="Electrical">Electrical Circuits</option>
                    <option value="Elevator">Elevator Shafts</option>
                    <option value="Structural">Structural & Masonry</option>
                    <option value="Security">Security Guards / CCTV</option>
                    <option value="Other">Other Repairs</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Priority Level</label>
                  <select
                    value={newTicket.priority}
                    onChange={e => setNewTicket(prev => ({ ...prev, priority: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical Emergency</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Subject / Heading *</label>
                <input
                  type="text"
                  required
                  value={newTicket.subject}
                  onChange={e => setNewTicket(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder="e.g. Broken wall sprinkler receiver near fire exit"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Issue Description</label>
                <textarea
                  value={newTicket.description}
                  onChange={e => setNewTicket(prev => ({ ...prev, description: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Reported By</label>
                  <input
                    type="text"
                    value={newTicket.reportedBy}
                    onChange={e => setNewTicket(prev => ({ ...prev, reportedBy: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Budget Estimate (₹)</label>
                  <input
                    type="number"
                    value={newTicket.estimatedCost}
                    onChange={e => setNewTicket(prev => ({ ...prev, estimatedCost: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              {/* Photo uploader */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 border-dashed rounded-2xl text-center cursor-pointer">
                <Paperclip className="w-5 h-5 mx-auto text-slate-400" />
                <span className="text-[10px] text-slate-500 block mt-1">Upload Site Photo Attachment (Drag & Drop)</span>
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
                  Dispatched Workorder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Ticket Drawer Modal overlay */}
      {editingTicket && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in text-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Edit Maintenance Ticket</h3>
              <button
                onClick={() => setEditingTicket(null)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditTicketSubmit} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Ticket Number *</label>
                  <input
                    type="text"
                    required
                    value={editingTicket.ticketNumber}
                    onChange={e => setEditingTicket(prev => prev ? ({ ...prev, ticketNumber: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Subject *</label>
                  <input
                    type="text"
                    required
                    value={editingTicket.subject}
                    onChange={e => setEditingTicket(prev => prev ? ({ ...prev, subject: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Category *</label>
                  <select
                    value={editingTicket.category}
                    onChange={e => setEditingTicket(prev => prev ? ({ ...prev, category: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="HVAC">HVAC</option>
                    <option value="Electrical">Electrical</option>
                    <option value="Plumbing">Plumbing</option>
                    <option value="Structure">Structure</option>
                    <option value="Janitorial">Janitorial</option>
                    <option value="Security">Security</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Priority *</label>
                  <select
                    value={editingTicket.priority}
                    onChange={e => setEditingTicket(prev => prev ? ({ ...prev, priority: e.target.value as any }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Status *</label>
                  <select
                    value={editingTicket.status}
                    onChange={e => setEditingTicket(prev => prev ? ({ ...prev, status: e.target.value as any }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Open">Open</option>
                    <option value="Assigned">Assigned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Tenant Feedback">Tenant Feedback</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Budget Estimate (₹) *</label>
                  <input
                    type="number"
                    required
                    value={editingTicket.estimatedCost}
                    onChange={e => setEditingTicket(prev => prev ? ({ ...prev, estimatedCost: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Reported By *</label>
                  <input
                    type="text"
                    required
                    value={editingTicket.reportedBy}
                    onChange={e => setEditingTicket(prev => prev ? ({ ...prev, reportedBy: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Issue Description</label>
                <textarea
                  value={editingTicket.description}
                  onChange={e => setEditingTicket(prev => prev ? ({ ...prev, description: e.target.value }) : null)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200 outline-none"
                  rows={4}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingTicket(null)}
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
              Are you sure you want to permanently delete Maintenance Ticket <span className="font-bold text-slate-800 dark:text-white">{deleteConfirm.name}</span>? This action is irreversible and will permanently delete the record from the Supabase <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-rose-500">maintenance_tickets</code> table.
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
                  const success = await deleteRecord('maintenance_tickets', deleteConfirm.id, deleteConfirm.name, 'Maintenance');
                  if (success) {
                    setSelectedTicket(null);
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

    </div>
  );
}
