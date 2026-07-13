/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Users,
  Building,
  Mail,
  Phone,
  ShieldCheck,
  Check,
  X,
  Plus,
  Trash2,
  FileText,
  User,
  HeartHandshake,
  AlertCircle,
  Pencil
} from 'lucide-react';
import { Tenant } from '../types';

interface TenantsProps {
  tenants: Tenant[];
  setTenants: React.Dispatch<React.SetStateAction<Tenant[]>>;
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
  currentRole: string;
  deleteRecord: (tableName: string, id: string, name: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings') => Promise<boolean>;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

export default function Tenants({
  tenants,
  setTenants,
  addAuditLog,
  currentRole,
  deleteRecord,
  showToast
}: TenantsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  // New Tenant Form State
  const [newTenant, setNewTenant] = useState<Partial<Tenant>>({
    companyName: '',
    businessName: '',
    contactPerson: '',
    email: '',
    phone: '',
    pan: '',
    gstin: '',
    aadhar: '',
    passport: '',
    address: '',
    emergencyContactName: '',
    emergencyContactPhone: '',
    nomineeName: '',
    nomineeRelationship: '',
    kycStatus: 'Pending',
    policeVerificationStatus: 'Pending',
    additionalContacts: [],
    previousRentalHistory: '',
    photoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80'
  });

  const [addContactName, setAddContactName] = useState('');
  const [addContactRole, setAddContactRole] = useState('');
  const [addContactPhone, setAddContactPhone] = useState('');
  const [addContactEmail, setAddContactEmail] = useState('');

  const filteredTenants = tenants.filter(t => {
    const q = searchQuery.toLowerCase();
    return (
      t.companyName.toLowerCase().includes(q) ||
      t.contactPerson.toLowerCase().includes(q) ||
      t.email.toLowerCase().includes(q) ||
      t.phone.includes(q)
    );
  });

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTenant.companyName || !newTenant.contactPerson || !newTenant.email) return;

    const tenantId = `tenant-${Date.now()}`;
    const tenantToCreate: Tenant = {
      ...(newTenant as Tenant),
      id: tenantId,
      additionalContacts: newTenant.additionalContacts || []
    };

    setTenants(prev => [tenantToCreate, ...prev]);
    addAuditLog(
      'Create Tenant',
      'Tenants',
      `Registered corporate tenant: ${tenantToCreate.companyName} [${tenantToCreate.contactPerson}]`,
      '',
      tenantToCreate.companyName
    );

    setNewTenant({
      companyName: '',
      businessName: '',
      contactPerson: '',
      email: '',
      phone: '',
      pan: '',
      gstin: '',
      aadhar: '',
      passport: '',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      nomineeName: '',
      nomineeRelationship: '',
      kycStatus: 'Pending',
      policeVerificationStatus: 'Pending',
      additionalContacts: [],
      previousRentalHistory: '',
      photoUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80'
    });
    setShowAddForm(false);
  };

  const updateKycStatus = (tenantId: string, status: 'Verified' | 'Rejected') => {
    setTenants(prev => prev.map(t => {
      if (t.id === tenantId) {
        return { ...t, kycStatus: status };
      }
      return t;
    }));

    const name = tenants.find(t => t.id === tenantId)?.companyName;
    addAuditLog(
      'Update Tenant KYC',
      'Tenants',
      `Updated KYC status for ${name} to ${status}`
    );

    if (selectedTenant?.id === tenantId) {
      setSelectedTenant(prev => prev ? { ...prev, kycStatus: status } : null);
    }
  };

  const updatePoliceVerification = (tenantId: string, status: 'Completed' | 'Pending' | 'Not Required') => {
    setTenants(prev => prev.map(t => {
      if (t.id === tenantId) {
        return { ...t, policeVerificationStatus: status };
      }
      return t;
    }));

    const name = tenants.find(t => t.id === tenantId)?.companyName;
    addAuditLog(
      'Update Police Verification',
      'Tenants',
      `Updated Police Verification status for ${name} to ${status}`
    );

    if (selectedTenant?.id === tenantId) {
      setSelectedTenant(prev => prev ? { ...prev, policeVerificationStatus: status } : null);
    }
  };

  const handleDeleteTenant = (id: string, name: string) => {
    if (currentRole !== 'Super Admin') {
      showToast('Unauthorized: Only Super Admin can delete records.', 'error');
      return;
    }
    setDeleteConfirm({ id, name });
  };

  const handleEditTenantSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant || !editingTenant.companyName) return;

    setTenants(prev => prev.map(t => t.id === editingTenant.id ? editingTenant : t));
    addAuditLog(
      'Update Tenant',
      'Tenants',
      `Updated corporate tenant details: ${editingTenant.companyName}`,
      tenants.find(t => t.id === editingTenant.id)?.companyName || '',
      editingTenant.companyName
    );
    showToast(`Successfully updated tenant ${editingTenant.companyName}`, 'success');
    if (selectedTenant?.id === editingTenant.id) {
      setSelectedTenant(editingTenant);
    }
    setEditingTenant(null);
  };

  const handlePushContact = () => {
    if (!addContactName || !addContactRole) return;
    const item = {
      name: addContactName,
      role: addContactRole,
      phone: addContactPhone,
      email: addContactEmail
    };

    setNewTenant(prev => ({
      ...prev,
      additionalContacts: [...(prev.additionalContacts || []), item]
    }));

    setAddContactName('');
    setAddContactRole('');
    setAddContactPhone('');
    setAddContactEmail('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Tenants Directory</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Review corporate KYC files, digital registration certificates, emergency contacts, and compliance verifications.</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-md shadow-indigo-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Register Corporate Tenant</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Tenants List Grid */}
        <div className="lg:col-span-2 space-y-4">
          {/* Search bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search by Company, Contact Person, Phone, Email..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs outline-none focus:border-indigo-500 text-slate-800 dark:text-slate-200"
            />
            <span className="absolute left-3.5 top-3.5 text-slate-400">
              <Users className="w-4 h-4" />
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTenants.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm text-center">
                <Users className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No records found</p>
                <p className="text-xs text-slate-400 mt-1">Please add a tenant or adjust your search.</p>
              </div>
            ) : (
              filteredTenants.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedTenant(t)}
                className={`p-5 bg-white dark:bg-slate-900 rounded-3xl border cursor-pointer transition-all flex items-start space-x-4 ${
                  selectedTenant?.id === t.id
                    ? 'border-indigo-500 ring-2 ring-indigo-500/10 shadow-md'
                    : 'border-slate-200/60 dark:border-slate-800/80 shadow-sm hover:shadow-md'
                }`}
              >
                <img
                  src={t.photoUrl || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&q=80"}
                  alt={t.contactPerson}
                  className="w-12 h-12 rounded-2xl object-cover ring-2 ring-slate-100"
                />
                <div className="space-y-1.5 flex-1 truncate">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">{t.companyName}</h3>
                    <p className="text-[11px] text-slate-400 font-medium truncate">{t.businessName || 'Corporate Retail'}</p>
                  </div>
                  <div className="space-y-0.5 text-slate-500 dark:text-slate-400 text-[11px]">
                    <p className="flex items-center font-semibold text-slate-700 dark:text-slate-300">
                      <User className="w-3 h-3 mr-1 text-slate-400" /> {t.contactPerson}
                    </p>
                    <p className="flex items-center">
                      <Mail className="w-3 h-3 mr-1 text-slate-400" /> {t.email}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 pt-1">
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      t.kycStatus === 'Verified' ? 'bg-emerald-500/10 text-emerald-600' :
                      t.kycStatus === 'Pending' ? 'bg-amber-500/10 text-amber-600' : 'bg-rose-500/10 text-rose-600'
                    }`}>
                      KYC: {t.kycStatus}
                    </span>
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                      t.policeVerificationStatus === 'Completed' ? 'bg-indigo-500/10 text-indigo-600' :
                      t.policeVerificationStatus === 'Pending' ? 'bg-amber-500/10 text-amber-600' : 'bg-slate-100 text-slate-500'
                    }`}>
                      Police: {t.policeVerificationStatus}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
          </div>
        </div>

        {/* Selected Tenant File Inspector */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-6">
          {selectedTenant ? (
            <>
               <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div className="flex items-start space-x-4">
                  <img
                    src={selectedTenant.photoUrl || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&q=80"}
                    alt={selectedTenant.contactPerson}
                    className="w-14 h-14 rounded-2xl object-cover ring-2 ring-indigo-500/10"
                  />
                  <div className="truncate max-w-[150px]">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">{selectedTenant.companyName}</h3>
                    <p className="text-xs text-slate-400 font-semibold truncate">{selectedTenant.contactPerson}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">{selectedTenant.phone}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    onClick={() => setEditingTenant(selectedTenant)}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
                    title="Edit Tenant"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteTenant(selectedTenant.id, selectedTenant.companyName)}
                    className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 rounded-lg cursor-pointer"
                    title="Delete Tenant"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* KYC Trigger Button Actions */}
              <div className="space-y-2 text-xs">
                <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Verification Actions</h4>
                <div className="flex space-x-2">
                  {selectedTenant.kycStatus !== 'Verified' && (
                    <button
                      onClick={() => updateKycStatus(selectedTenant.id, 'Verified')}
                      className="flex-1 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-lg flex items-center justify-center space-x-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve KYC</span>
                    </button>
                  )}
                  {selectedTenant.kycStatus !== 'Rejected' && (
                    <button
                      onClick={() => updateKycStatus(selectedTenant.id, 'Rejected')}
                      className="flex-1 py-1.5 border border-rose-200 text-rose-500 hover:bg-rose-50 rounded-lg flex items-center justify-center space-x-1 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Reject KYC</span>
                    </button>
                  )}
                </div>

                {/* Police verification switcher buttons */}
                <div className="pt-2">
                  <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px] mb-1.5">Police Registration Status</p>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/50">
                    {['Completed', 'Pending', 'Not Required'].map((st) => (
                      <button
                        key={st}
                        onClick={() => updatePoliceVerification(selectedTenant.id, st as any)}
                        className={`py-1 text-[10px] font-bold rounded-lg cursor-pointer ${
                          selectedTenant.policeVerificationStatus === st
                            ? 'bg-indigo-500 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === 'Not Required' ? 'Skip' : st}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Corporate Identity Numbers */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[10px] flex items-center">
                  <Building className="w-4 h-4 mr-1.5 text-indigo-500" /> Commercial IDs
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-slate-400 text-[10px] font-bold">PAN CARD</p>
                    <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">{selectedTenant.pan || 'N/A'}</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-slate-400 text-[10px] font-bold">GSTIN</p>
                    <p className="font-extrabold text-slate-800 dark:text-slate-200 mt-0.5">{selectedTenant.gstin || 'N/A'}</p>
                  </div>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">Registered Address:</span> {selectedTenant.address}
                </div>
              </div>

              {/* Emergency Contact & Nominee Specification */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[10px] flex items-center">
                  <HeartHandshake className="w-4 h-4 mr-1.5 text-indigo-500" /> Emergency & Nominee
                </h4>
                <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/50 dark:border-indigo-900/30 rounded-xl text-xs space-y-1">
                  <p className="font-bold text-slate-800 dark:text-slate-200">
                    <span className="text-slate-400 font-semibold">Contact:</span> {selectedTenant.emergencyContactName} ({selectedTenant.emergencyContactPhone})
                  </p>
                  {selectedTenant.nomineeName && (
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                      <span className="text-slate-400 font-semibold">Nominee:</span> {selectedTenant.nomineeName} ({selectedTenant.nomineeRelationship})
                    </p>
                  )}
                </div>
              </div>

              {/* Additional secondary contacts */}
              <div className="space-y-2">
                <h4 className="font-bold text-slate-400 uppercase tracking-widest text-[10px]">Additional Representatives</h4>
                {selectedTenant.additionalContacts.length === 0 ? (
                  <p className="text-[10px] text-slate-400 italic">No secondary contacts provided.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedTenant.additionalContacts.map((c, idx) => (
                      <div key={idx} className="p-2.5 bg-slate-50 dark:bg-slate-800/30 rounded-lg border border-slate-100 dark:border-slate-800 text-[11px]">
                        <p className="font-bold text-slate-800 dark:text-white">{c.name} - <span className="text-indigo-500 text-[10px] font-semibold">{c.role}</span></p>
                        <p className="text-slate-500 dark:text-slate-400 text-[10px]">{c.phone} | {c.email}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Previous History */}
              {selectedTenant.previousRentalHistory && (
                <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-bold text-[10px] uppercase text-amber-600 tracking-wide block mb-1">Previous History Check</span>
                  "{selectedTenant.previousRentalHistory}"
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16 space-y-3">
              <Users className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 animate-pulse" />
              <p className="text-xs text-slate-400">Select a tenant company card from the list to inspect KYC files, police verifications, additional contacts, and nominees.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Tenant Form Overlay Drawer */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">Register Corporate Tenant</h3>
              <button onClick={() => setShowAddForm(false)} className="p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreateTenant} className="space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Registered Company Name *</label>
                  <input
                    type="text"
                    required
                    value={newTenant.companyName}
                    onChange={e => setNewTenant(prev => ({ ...prev, companyName: e.target.value }))}
                    placeholder="e.g. Vertex Tech Solutions"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Business Brand Name</label>
                  <input
                    type="text"
                    value={newTenant.businessName}
                    onChange={e => setNewTenant(prev => ({ ...prev, businessName: e.target.value }))}
                    placeholder="e.g. Vertex"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Contact Person Name *</label>
                  <input
                    type="text"
                    required
                    value={newTenant.contactPerson}
                    onChange={e => setNewTenant(prev => ({ ...prev, contactPerson: e.target.value }))}
                    placeholder="Megha Singhal"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={newTenant.email}
                    onChange={e => setNewTenant(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="megha@vertex.com"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={newTenant.phone}
                    onChange={e => setNewTenant(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="+91 99110..."
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">PAN Card Number *</label>
                  <input
                    type="text"
                    required
                    value={newTenant.pan}
                    onChange={e => setNewTenant(prev => ({ ...prev, pan: e.target.value.toUpperCase() }))}
                    placeholder="e.g. AAACV1298L"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">GSTIN Number *</label>
                  <input
                    type="text"
                    required
                    value={newTenant.gstin}
                    onChange={e => setNewTenant(prev => ({ ...prev, gstin: e.target.value.toUpperCase() }))}
                    placeholder="e.g. 09AAACV1298L1ZS"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Aadhaar Card (Optional)</label>
                  <input
                    type="text"
                    value={newTenant.aadhar}
                    onChange={e => setNewTenant(prev => ({ ...prev, aadhar: e.target.value }))}
                    placeholder="4512 8901 2341"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Passport Number (Optional)</label>
                  <input
                    type="text"
                    value={newTenant.passport}
                    onChange={e => setNewTenant(prev => ({ ...prev, passport: e.target.value }))}
                    placeholder="Z123456"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Corporate Address</label>
                <input
                  type="text"
                  value={newTenant.address}
                  onChange={e => setNewTenant(prev => ({ ...prev, address: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Emergency Contact Name</label>
                  <input
                    type="text"
                    value={newTenant.emergencyContactName}
                    onChange={e => setNewTenant(prev => ({ ...prev, emergencyContactName: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Emergency Contact Phone</label>
                  <input
                    type="text"
                    value={newTenant.emergencyContactPhone}
                    onChange={e => setNewTenant(prev => ({ ...prev, emergencyContactPhone: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Nominee Name</label>
                  <input
                    type="text"
                    value={newTenant.nomineeName}
                    onChange={e => setNewTenant(prev => ({ ...prev, nomineeName: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Nominee Relationship</label>
                  <input
                    type="text"
                    value={newTenant.nomineeRelationship}
                    onChange={e => setNewTenant(prev => ({ ...prev, nomineeRelationship: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              {/* Subform: Additional Contacts */}
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-3">
                <h4 className="font-bold text-slate-800 dark:text-white">Add Secondary Representatives</h4>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    placeholder="Contact Name"
                    value={addContactName}
                    onChange={e => setAddContactName(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Role (e.g. Admin Lead)"
                    value={addContactRole}
                    onChange={e => setAddContactRole(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Phone"
                    value={addContactPhone}
                    onChange={e => setAddContactPhone(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={addContactEmail}
                    onChange={e => setAddContactEmail(e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={handlePushContact}
                  className="px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded text-[11px] font-bold hover:bg-indigo-100"
                >
                  + Append Representative
                </button>

                {/* Listing added contacts */}
                {newTenant.additionalContacts && newTenant.additionalContacts.length > 0 && (
                  <div className="space-y-1 text-[10px] text-slate-500">
                    {newTenant.additionalContacts.map((c, i) => (
                      <div key={i}>
                        - {c.name} ({c.role}): {c.phone} | {c.email}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Previous Rental History Reference</label>
                <textarea
                  value={newTenant.previousRentalHistory}
                  onChange={e => setNewTenant(prev => ({ ...prev, previousRentalHistory: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 outline-none"
                  rows={2}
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
                  Save Corporate Tenant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Tenant Drawer Modal overlay */}
      {editingTenant && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Edit Corporate Tenant</h3>
              <button
                onClick={() => setEditingTenant(null)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditTenantSubmit} className="space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={editingTenant.companyName}
                    onChange={e => setEditingTenant(prev => prev ? ({ ...prev, companyName: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Business Sector</label>
                  <input
                    type="text"
                    value={editingTenant.businessName}
                    onChange={e => setEditingTenant(prev => prev ? ({ ...prev, businessName: e.target.value }) : null)}
                    placeholder="e.g. Retail, Tech Lab, Logistics"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Contact Person *</label>
                  <input
                    type="text"
                    required
                    value={editingTenant.contactPerson}
                    onChange={e => setEditingTenant(prev => prev ? ({ ...prev, contactPerson: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={editingTenant.email}
                    onChange={e => setEditingTenant(prev => prev ? ({ ...prev, email: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Phone Number *</label>
                  <input
                    type="text"
                    required
                    value={editingTenant.phone}
                    onChange={e => setEditingTenant(prev => prev ? ({ ...prev, phone: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">PAN Card Number</label>
                  <input
                    type="text"
                    value={editingTenant.pan}
                    onChange={e => setEditingTenant(prev => prev ? ({ ...prev, pan: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">GSTIN Registration</label>
                  <input
                    type="text"
                    value={editingTenant.gstin}
                    onChange={e => setEditingTenant(prev => prev ? ({ ...prev, gstin: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Aadhar Number (Signatory)</label>
                  <input
                    type="text"
                    value={editingTenant.aadhar}
                    onChange={e => setEditingTenant(prev => prev ? ({ ...prev, aadhar: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Profile / Logo Photo URL</label>
                <input
                  type="url"
                  value={editingTenant.photoUrl}
                  onChange={e => setEditingTenant(prev => prev ? ({ ...prev, photoUrl: e.target.value }) : null)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Registered Office Address</label>
                <textarea
                  value={editingTenant.address}
                  onChange={e => setEditingTenant(prev => prev ? ({ ...prev, address: e.target.value }) : null)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  rows={2}
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingTenant(null)}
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
              Are you sure you want to permanently delete Corporate Tenant <span className="font-bold text-slate-800 dark:text-white">{deleteConfirm.name}</span>? This action is irreversible and will permanently delete the record from the Supabase <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-rose-500">tenants</code> table.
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
                  const success = await deleteRecord('tenants', deleteConfirm.id, deleteConfirm.name, 'Tenants');
                  if (success) {
                    setSelectedTenant(null);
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
