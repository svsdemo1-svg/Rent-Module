/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Building2,
  MapPin,
  FileText,
  User,
  Shield,
  Coins,
  Compass,
  Layers,
  Plus,
  Trash2,
  X,
  Eye,
  Check,
  Globe,
  Pencil
} from 'lucide-react';
import { Property, Building, PropertyType } from '../types';

interface PropertiesProps {
  properties: Property[];
  setProperties: React.Dispatch<React.SetStateAction<Property[]>>;
  buildings: Building[];
  setBuildings: React.Dispatch<React.SetStateAction<Building[]>>;
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
  currentRole: string;
  deleteRecord: (tableName: string, id: string, name: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings') => Promise<boolean>;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

export default function Properties({
  properties,
  setProperties,
  buildings,
  setBuildings,
  addAuditLog,
  currentRole,
  deleteRecord,
  showToast
}: PropertiesProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  // New Property Form State
  const [newProp, setNewProp] = useState<Partial<Property>>({
    name: '',
    code: '',
    type: 'Commercial Complex',
    location: '',
    googleMapsUrl: '',
    address: '',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
    ownerName: '',
    ownerContact: '',
    status: 'Active',
    propertyValue: 10000000,
    insurancePolicyNumber: '',
    insuranceValue: 8000000,
    insuranceExpiry: '',
    taxNumber: '',
    annualTax: 50000,
    utilities: [],
    amenities: [],
    parkingSpaces: 50,
    securityAgency: '',
    managerName: '',
    notes: ''
  });

  const [newBldName, setNewBldName] = useState('');
  const [newBldCode, setNewBldCode] = useState('');
  const [newBldFloors, setNewBldFloors] = useState(5);
  const [newBldWings, setNewBldWings] = useState('');
  const [newBldBlocks, setNewBldBlocks] = useState('');

  const propertyTypes: PropertyType[] = ['Commercial Complex', 'IT Park', 'Logistics Hub', 'Shopping Mall', 'Mixed Use'];

  const handleAddProperty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProp.name || !newProp.code) return;

    const propertyId = `prop-${Date.now()}`;
    const propertyToCreate: Property = {
      ...(newProp as Property),
      id: propertyId,
      documents: []
    };

    setProperties(prev => [propertyToCreate, ...prev]);
    addAuditLog(
      'Create Property',
      'Properties',
      `Created property: ${propertyToCreate.name} [${propertyToCreate.code}]`,
      '',
      propertyToCreate.name
    );

    // If building details specified, create building automatically
    if (newBldName && newBldCode) {
      const buildingId = `bld-${Date.now()}`;
      const buildingToCreate: Building = {
        id: buildingId,
        propertyId: propertyId,
        name: newBldName,
        code: newBldCode,
        floorsCount: Number(newBldFloors),
        wings: newBldWings ? newBldWings.split(',').map(s => s.trim()) : [],
        blocks: newBldBlocks ? newBldBlocks.split(',').map(s => s.trim()) : []
      };
      setBuildings(prev => [...prev, buildingToCreate]);
    }

    // Reset Form
    setNewProp({
      name: '',
      code: '',
      type: 'Commercial Complex',
      location: '',
      googleMapsUrl: '',
      address: '',
      image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80',
      ownerName: '',
      ownerContact: '',
      status: 'Active',
      propertyValue: 10000000,
      insurancePolicyNumber: '',
      insuranceValue: 8000000,
      insuranceExpiry: '',
      taxNumber: '',
      annualTax: 50000,
      utilities: [],
      amenities: [],
      parkingSpaces: 50,
      securityAgency: '',
      managerName: '',
      notes: ''
    });
    setNewBldName('');
    setNewBldCode('');
    setNewBldFloors(5);
    setNewBldWings('');
    setNewBldBlocks('');
    setShowAddForm(false);
  };

  const handleDeleteProperty = (id: string, name: string) => {
    if (currentRole !== 'Super Admin') {
      showToast('Unauthorized: Only Super Admin can delete records.', 'error');
      return;
    }
    setDeleteConfirm({ id, name });
  };

  const handleEditPropertySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProperty || !editingProperty.name) return;

    setProperties(prev => prev.map(p => p.id === editingProperty.id ? editingProperty : p));
    addAuditLog(
      'Update Property',
      'Properties',
      `Updated property: ${editingProperty.name} [${editingProperty.code}]`,
      properties.find(p => p.id === editingProperty.id)?.name || '',
      editingProperty.name
    );
    showToast(`Successfully updated property ${editingProperty.name}`, 'success');
    if (selectedProperty?.id === editingProperty.id) {
      setSelectedProperty(editingProperty);
    }
    setEditingProperty(null);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Commercial Properties</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Manage real estate holdings, associate multi-floor building Wings, and tax declarations.</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-md shadow-indigo-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Property</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Properties Grid */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          {properties.length === 0 ? (
            <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm text-center">
              <Building2 className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No records found</p>
              <p className="text-xs text-slate-400 mt-1">Please add a new property or check your Supabase connection.</p>
            </div>
          ) : (
            properties.map((p) => {
              const propBuildings = buildings.filter(b => b.propertyId === p.id);
              return (
                <div
                  key={p.id}
                  className={`bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border transition-all ${
                    selectedProperty?.id === p.id
                      ? 'border-indigo-500 ring-2 ring-indigo-500/10 shadow-lg'
                      : 'border-slate-200/60 dark:border-slate-800/80 shadow-sm hover:shadow-md'
                  }`}
                >
                  <div className="relative h-48 bg-slate-100">
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-4 left-4 bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                      {p.type}
                    </span>
                    <span className="absolute top-4 right-4 bg-emerald-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase">
                      {p.status}
                    </span>
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider">{p.code}</span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">{p.name}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center mt-1">
                        <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                        {p.location}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 border-t border-b border-slate-100 dark:border-slate-800 py-3 text-xs">
                      <div>
                        <p className="text-slate-400 font-medium text-[10px] uppercase">Property Value</p>
                        <p className="font-extrabold text-slate-700 dark:text-slate-200">₹{(p.propertyValue / 10000000).toFixed(2)} Cr</p>
                      </div>
                      <div>
                        <p className="text-slate-400 font-medium text-[10px] uppercase">Buildings</p>
                        <p className="font-extrabold text-slate-700 dark:text-slate-200">{propBuildings.length} Units Associated</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <button
                        onClick={() => setSelectedProperty(p)}
                        className="text-xs font-bold text-indigo-500 hover:text-indigo-600 flex items-center space-x-1 cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                        <span>Inspect Details</span>
                      </button>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => setEditingProperty(p)}
                          className="p-2 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-all cursor-pointer"
                          title="Edit Property"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProperty(p.id, p.name)}
                          className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-all cursor-pointer"
                          title="Delete Property"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Selected Property Details Panel (Glassmorphism Sidebar Detailer) */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-6">
          {selectedProperty ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-[10px] font-bold text-indigo-500 uppercase">{selectedProperty.code}</span>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white leading-tight">{selectedProperty.name}</h3>
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => setEditingProperty(selectedProperty)}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
                    title="Edit Property"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteProperty(selectedProperty.id, selectedProperty.name)}
                    className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 rounded-lg cursor-pointer"
                    title="Delete Property"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setSelectedProperty(null)}
                    className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Multi-building Structure Association list */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center">
                  <Layers className="w-4 h-4 mr-1.5 text-indigo-500" />
                  Building Infrastructure
                </h4>
                {buildings.filter(b => b.propertyId === selectedProperty.id).length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No building structures declared yet.</p>
                ) : (
                  <div className="space-y-2">
                    {buildings.filter(b => b.propertyId === selectedProperty.id).map((b) => (
                      <div key={b.id} className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
                        <div className="flex items-center justify-between font-bold text-slate-800 dark:text-slate-200">
                          <span>{b.name} ({b.code})</span>
                          <span className="text-indigo-500">{b.floorsCount} Floors</span>
                        </div>
                        {b.wings.length > 0 && (
                          <p className="text-[10px] text-slate-500 mt-1">
                            <span className="font-semibold text-slate-400">Wings:</span> {b.wings.join(', ')}
                          </p>
                        )}
                        {b.blocks.length > 0 && (
                          <p className="text-[10px] text-slate-500">
                            <span className="font-semibold text-slate-400">Blocks:</span> {b.blocks.join(', ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Owner details */}
              <div className="space-y-2 text-xs">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center">
                  <User className="w-4 h-4 mr-1.5 text-indigo-500" />
                  Owner Information
                </h4>
                <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/20 rounded-xl border border-indigo-100/50 dark:border-indigo-900/30">
                  <p className="font-bold text-slate-900 dark:text-white">{selectedProperty.ownerName}</p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">Contact: {selectedProperty.ownerContact}</p>
                  <p className="text-slate-500 dark:text-slate-400">Assigned Manager: {selectedProperty.managerName}</p>
                </div>
              </div>

              {/* Insurance and Tax details */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center">
                  <Shield className="w-4 h-4 mr-1.5 text-indigo-500" />
                  Legal & Financials
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-slate-400 text-[10px] uppercase font-bold">Annual Tax</p>
                    <p className="font-extrabold text-slate-800 dark:text-slate-200">₹{selectedProperty.annualTax.toLocaleString('en-IN')}</p>
                    <p className="text-[9px] text-slate-500 truncate">{selectedProperty.taxNumber}</p>
                  </div>
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800">
                    <p className="text-slate-400 text-[10px] uppercase font-bold">Insurance Value</p>
                    <p className="font-extrabold text-slate-800 dark:text-slate-200">₹{(selectedProperty.insuranceValue / 10000000).toFixed(1)} Cr</p>
                    <p className="text-[9px] text-slate-500 truncate">Policy: {selectedProperty.insurancePolicyNumber}</p>
                  </div>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-semibold">Insurance Expiry Date:</span> {selectedProperty.insuranceExpiry}
                </div>
              </div>

              {/* Amenities list */}
              <div className="space-y-2 text-xs">
                <p className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">Included Amenities</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProperty.amenities.map(item => (
                    <span key={item} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded text-[10px] font-medium">
                      {item}
                    </span>
                  ))}
                </div>
              </div>

              {/* Notes */}
              {selectedProperty.notes && (
                <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-slate-600 dark:text-slate-300 italic">
                  "{selectedProperty.notes}"
                </div>
              )}

              {/* Google maps link */}
              {selectedProperty.googleMapsUrl && (
                <a
                  href={selectedProperty.googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 bg-slate-800 hover:bg-slate-750 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1"
                >
                  <Globe className="w-4 h-4" />
                  <span>Open Google Maps Location</span>
                </a>
              )}
            </>
          ) : (
            <div className="text-center py-12 space-y-3">
              <Building2 className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-700 animate-pulse" />
              <p className="text-xs text-slate-400">Select a property card to view complete building wings, insurance, tax details, and Google Maps parameters.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Property Drawer Modal overlay */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Register Commercial Property</h3>
              <button
                onClick={() => setShowAddForm(false)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddProperty} className="space-y-5 text-xs">
              {/* Core Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Name *</label>
                  <input
                    type="text"
                    required
                    value={newProp.name}
                    onChange={e => setNewProp(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                    placeholder="e.g. Apex Biotech Park"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Unique Property Code *</label>
                  <input
                    type="text"
                    required
                    value={newProp.code}
                    onChange={e => setNewProp(prev => ({ ...prev, code: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200 uppercase"
                    placeholder="e.g. ABP"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Type</label>
                  <select
                    value={newProp.type}
                    onChange={e => setNewProp(prev => ({ ...prev, type: e.target.value as PropertyType }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  >
                    {propertyTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Google Maps URL</label>
                  <input
                    type="text"
                    value={newProp.googleMapsUrl}
                    onChange={e => setNewProp(prev => ({ ...prev, googleMapsUrl: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                    placeholder="https://maps.google.com/..."
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Address Details</label>
                <input
                  type="text"
                  value={newProp.address}
                  onChange={e => setNewProp(prev => ({ ...prev, address: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  placeholder="Street and Postal area info"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Location (Region) *</label>
                  <input
                    type="text"
                    required
                    value={newProp.location}
                    onChange={e => setNewProp(prev => ({ ...prev, location: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                    placeholder="e.g. Sector 62, Noida"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Valuation (₹ INR)</label>
                  <input
                    type="number"
                    value={newProp.propertyValue}
                    onChange={e => setNewProp(prev => ({ ...prev, propertyValue: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              {/* Building Infrastructure Sub-schema creation */}
              <div className="p-4 bg-indigo-500/5 dark:bg-indigo-950/20 rounded-2xl border border-indigo-100 dark:border-indigo-900/40 space-y-3">
                <h4 className="font-bold text-indigo-600 dark:text-indigo-400">Initialize Associated Building Structure</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Building Name</label>
                    <input
                      type="text"
                      value={newBldName}
                      onChange={e => setNewBldName(e.target.value)}
                      placeholder="Tower 1"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Building Code</label>
                    <input
                      type="text"
                      value={newBldCode}
                      onChange={e => setNewBldCode(e.target.value)}
                      placeholder="T-1"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Floors Count</label>
                    <input
                      type="number"
                      value={newBldFloors}
                      onChange={e => setNewBldFloors(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-[10px]">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500">Wings (comma separated list)</label>
                    <input
                      type="text"
                      value={newBldWings}
                      onChange={e => setNewBldWings(e.target.value)}
                      placeholder="e.g. West Wing, East Wing"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-slate-500">Blocks (comma separated list)</label>
                    <input
                      type="text"
                      value={newBldBlocks}
                      onChange={e => setNewBldBlocks(e.target.value)}
                      placeholder="e.g. Block A, Block B"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Owner details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Owner Name</label>
                  <input
                    type="text"
                    value={newProp.ownerName}
                    onChange={e => setNewProp(prev => ({ ...prev, ownerName: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                    placeholder="SaaS Holding Trust Ltd"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Owner Contact</label>
                  <input
                    type="text"
                    value={newProp.ownerContact}
                    onChange={e => setNewProp(prev => ({ ...prev, ownerContact: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                    placeholder="+91 99100..."
                  />
                </div>
              </div>

              {/* Insurance and tax declarations */}
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Insurance Policy No</label>
                  <input
                    type="text"
                    value={newProp.insurancePolicyNumber}
                    onChange={e => setNewProp(prev => ({ ...prev, insurancePolicyNumber: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                    placeholder="INS-8822"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Insurance Expiry Date</label>
                  <input
                    type="date"
                    value={newProp.insuranceExpiry}
                    onChange={e => setNewProp(prev => ({ ...prev, insuranceExpiry: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Municipal Tax Code</label>
                  <input
                    type="text"
                    value={newProp.taxNumber}
                    onChange={e => setNewProp(prev => ({ ...prev, taxNumber: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                    placeholder="MUNI-NOI-12"
                  />
                </div>
              </div>

              {/* Amenities list tag inputs */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Property Amenities (comma separated)</label>
                <input
                  type="text"
                  placeholder="e.g. Central AC, Cafeteria, High Speed Elevators, STP Plant"
                  onChange={e => setNewProp(prev => ({ ...prev, amenities: e.target.value.split(',').map(s => s.trim()) }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                />
              </div>

              {/* Property Manager Name */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Assigned Facility Manager Name</label>
                  <input
                    type="text"
                    value={newProp.managerName}
                    onChange={e => setNewProp(prev => ({ ...prev, managerName: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                    placeholder="Arvind Sharma"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Status</label>
                  <select
                    value={newProp.status}
                    onChange={e => setNewProp(prev => ({ ...prev, status: e.target.value as any }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  >
                    <option value="Active">Active</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              {/* Form Buttons */}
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
                  Register Property
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Property Drawer Modal overlay */}
      {editingProperty && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Edit Commercial Property</h3>
              <button
                onClick={() => setEditingProperty(null)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditPropertySubmit} className="space-y-5 text-xs">
              {/* Core Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Name *</label>
                  <input
                    type="text"
                    required
                    value={editingProperty.name}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Code (unique identifier) *</label>
                  <input
                    type="text"
                    required
                    value={editingProperty.code}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, code: e.target.value.toUpperCase() }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Type</label>
                  <select
                    value={editingProperty.type}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, type: e.target.value as PropertyType }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  >
                    <option value="Commercial Complex">Commercial Complex</option>
                    <option value="IT Biotech Park">IT Biotech Park</option>
                    <option value="Shopping Mall">Shopping Mall</option>
                    <option value="Industrial Warehouse">Industrial Warehouse</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Image URL</label>
                  <input
                    type="url"
                    value={editingProperty.image}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, image: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Location (City, State) *</label>
                  <input
                    type="text"
                    required
                    value={editingProperty.location}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, location: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Google Maps URL</label>
                  <input
                    type="url"
                    value={editingProperty.googleMapsUrl || ''}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, googleMapsUrl: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Complete Address</label>
                <textarea
                  value={editingProperty.address}
                  onChange={e => setEditingProperty(prev => prev ? ({ ...prev, address: e.target.value }) : null)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200 h-16 resize-none"
                />
              </div>

              {/* Owner details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Owner Name</label>
                  <input
                    type="text"
                    value={editingProperty.ownerName}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, ownerName: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Owner Contact</label>
                  <input
                    type="text"
                    value={editingProperty.ownerContact}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, ownerContact: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              {/* Financials & Insurance parameters */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Property Evaluation Value (INR) *</label>
                  <input
                    type="number"
                    required
                    value={editingProperty.propertyValue}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, propertyValue: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Annual Municipal Property Tax (INR)</label>
                  <input
                    type="number"
                    value={editingProperty.annualTax}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, annualTax: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1 col-span-2">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Insurance Carrier & Policy Number</label>
                  <input
                    type="text"
                    value={editingProperty.insurancePolicyNumber}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, insurancePolicyNumber: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Insurance Value (INR)</label>
                  <input
                    type="number"
                    value={editingProperty.insuranceValue}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, insuranceValue: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Insurance Expiry Date</label>
                  <input
                    type="date"
                    value={editingProperty.insuranceExpiry}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, insuranceExpiry: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Municipal Tax Code</label>
                  <input
                    type="text"
                    value={editingProperty.taxNumber}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, taxNumber: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              {/* Amenities list tag inputs */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Property Amenities (comma separated)</label>
                <input
                  type="text"
                  value={editingProperty.amenities.join(', ')}
                  onChange={e => setEditingProperty(prev => prev ? ({ ...prev, amenities: e.target.value.split(',').map(s => s.trim()) }) : null)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                />
              </div>

              {/* Property Manager Name */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Assigned Facility Manager Name</label>
                  <input
                    type="text"
                    value={editingProperty.managerName}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, managerName: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Status</label>
                  <select
                    value={editingProperty.status}
                    onChange={e => setEditingProperty(prev => prev ? ({ ...prev, status: e.target.value as any }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none text-slate-800 dark:text-slate-200"
                  >
                    <option value="Active">Active</option>
                    <option value="Under Review">Under Review</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingProperty(null)}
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
              Are you sure you want to permanently delete <span className="font-bold text-slate-800 dark:text-white">{deleteConfirm.name}</span>? This action is irreversible and will permanently delete the record from the Supabase <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-rose-500">properties</code> table.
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
                  const success = await deleteRecord('properties', deleteConfirm.id, deleteConfirm.name, 'Properties');
                  if (success) {
                    if (selectedProperty?.id === deleteConfirm.id) {
                      setSelectedProperty(null);
                    }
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
