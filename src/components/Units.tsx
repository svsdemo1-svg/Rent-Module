/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Grid,
  MapPin,
  Maximize2,
  Tag,
  Zap,
  Droplet,
  QrCode,
  ClipboardCheck,
  Plus,
  X,
  Filter,
  Check,
  CheckCircle,
  HelpCircle,
  AlertCircle,
  Pencil,
  Trash2
} from 'lucide-react';
import { RentableUnit, Property, Building, UnitType } from '../types';

interface UnitsProps {
  units: RentableUnit[];
  setUnits: React.Dispatch<React.SetStateAction<RentableUnit[]>>;
  properties: Property[];
  buildings: Building[];
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
  currentRole: string;
  deleteRecord: (tableName: string, id: string, name: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings') => Promise<boolean>;
  showToast: (message: string, type?: 'success' | 'error') => void;
}

export default function Units({
  units,
  setUnits,
  properties,
  buildings,
  addAuditLog,
  currentRole,
  deleteRecord,
  showToast
}: UnitsProps) {
  const [selectedPropId, setSelectedPropId] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showInspectionModal, setShowInspectionModal] = useState<RentableUnit | null>(null);
  const [showQrModal, setShowQrModal] = useState<RentableUnit | null>(null);
  const [editingUnit, setEditingUnit] = useState<RentableUnit | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  // Meter Reading State
  const [readingUnitId, setReadingUnitId] = useState<string | null>(null);
  const [newElecReading, setNewElecReading] = useState<string>('');
  const [newWaterReading, setNewWaterReading] = useState<string>('');

  // Inspection Form State
  const [inspectionPassed, setInspectionPassed] = useState<boolean>(true);
  const [inspectionChecks, setInspectionChecks] = useState({
    electricalOk: true,
    hvacOk: true,
    paintOk: true,
    plumbingOk: true,
    fireOk: true,
    structuralOk: true
  });
  const [inspectorNotes, setInspectorNotes] = useState('');

  // Add Unit Form State
  const [newUnit, setNewUnit] = useState<Partial<RentableUnit>>({
    propertyId: '',
    buildingId: '',
    unitNumber: '',
    floor: 1,
    wing: '',
    block: '',
    type: 'Office Space',
    areaSqFt: 1000,
    baseRent: 50000,
    securityDeposit: 150000,
    gstRate: 18,
    maintenanceCharges: 5000,
    utilityChargesEstimate: 2000,
    availabilityStatus: 'Vacant',
    photo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
    amenities: ['Power Backup', 'Air Conditioning'],
    electricityMeterNumber: '',
    waterMeterNumber: '',
    electricityReading: 0,
    waterReading: 0
  });

  const unitTypes: UnitType[] = [
    'Shop',
    'Office Space',
    'Commercial Unit',
    'Warehouse',
    'Godown',
    'Conference Hall',
    'Open Space',
    'Parking Slot',
    'Storage Unit'
  ];

  // Filters
  const filteredUnits = units.filter(u => {
    const matchProp = selectedPropId === 'all' || u.propertyId === selectedPropId;
    const matchStatus = selectedStatus === 'all' || u.availabilityStatus === selectedStatus;
    const matchType = selectedType === 'all' || u.type === selectedType;
    return matchProp && matchStatus && matchType;
  });

  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUnit.propertyId || !newUnit.unitNumber) return;

    const unitId = `unit-${Date.now()}`;
    const generatedQr = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${newUnit.unitNumber}`;

    const unitToCreate: RentableUnit = {
      ...(newUnit as RentableUnit),
      id: unitId,
      qrCodeUrl: generatedQr
    };

    setUnits(prev => [unitToCreate, ...prev]);
    addAuditLog(
      'Create Rentable Unit',
      'Units',
      `Registered rentable unit: ${unitToCreate.unitNumber} under property code: ${unitToCreate.propertyId}`,
      '',
      unitToCreate.unitNumber
    );

    setNewUnit({
      propertyId: '',
      buildingId: '',
      unitNumber: '',
      floor: 1,
      wing: '',
      block: '',
      type: 'Office Space',
      areaSqFt: 1000,
      baseRent: 50000,
      securityDeposit: 150000,
      gstRate: 18,
      maintenanceCharges: 5000,
      utilityChargesEstimate: 2000,
      availabilityStatus: 'Vacant',
      photo: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
      amenities: ['Power Backup', 'Air Conditioning'],
      electricityMeterNumber: '',
      waterMeterNumber: '',
      electricityReading: 0,
      waterReading: 0
    });
    setShowAddForm(false);
  };

  const handleUpdateMeters = (unitId: string) => {
    if (!newElecReading && !newWaterReading) return;

    setUnits(prev => prev.map(u => {
      if (u.id === unitId) {
        const updated = { ...u };
        if (newElecReading) updated.electricityReading = Number(newElecReading);
        if (newWaterReading) updated.waterReading = Number(newWaterReading);
        return updated;
      }
      return u;
    }));

    addAuditLog(
      'Update Meter Readings',
      'Units',
      `Recorded utility readings for unit: ${units.find(u => u.id === unitId)?.unitNumber}. Elec: ${newElecReading || 'N/A'}, Water: ${newWaterReading || 'N/A'}`
    );

    setReadingUnitId(null);
    setNewElecReading('');
    setNewWaterReading('');
  };

  const handleDigitalInspection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!showInspectionModal) return;

    const unit = showInspectionModal;
    const details = `Digital Inspection on ${unit.unitNumber}: ${inspectionPassed ? 'APPROVED' : 'REJECTED'}. Notes: ${inspectorNotes}`;

    addAuditLog(
      'Unit Digital Inspection',
      'Units',
      details
    );

    // If inspection failed, set status to Under Maintenance
    if (!inspectionPassed) {
      setUnits(prev => prev.map(u => {
        if (u.id === unit.id) {
          return { ...u, availabilityStatus: 'Under Maintenance' };
        }
        return u;
      }));
    }

    setInspectorNotes('');
    setInspectionChecks({
      electricalOk: true,
      hvacOk: true,
      paintOk: true,
      plumbingOk: true,
      fireOk: true,
      structuralOk: true
    });
    setShowInspectionModal(null);
  };

  const handleDeleteUnit = (id: string, name: string) => {
    if (currentRole !== 'Super Admin') {
      showToast('Unauthorized: Only Super Admin can delete records.', 'error');
      return;
    }
    setDeleteConfirm({ id, name });
  };

  const handleEditUnitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUnit || !editingUnit.unitNumber) return;

    setUnits(prev => prev.map(u => u.id === editingUnit.id ? editingUnit : u));
    addAuditLog(
      'Update Unit',
      'Units',
      `Updated rentable unit: ${editingUnit.unitNumber} [${editingUnit.id}]`,
      units.find(u => u.id === editingUnit.id)?.unitNumber || '',
      editingUnit.unitNumber
    );
    showToast(`Successfully updated unit ${editingUnit.unitNumber}`, 'success');
    setEditingUnit(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Rentable Units</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Record physical asset dimensions, update utilities sub-meters, and execute compliance checksheets.</p>
        </div>
        <button
          onClick={() => setShowAddForm(true)}
          className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 shadow-md shadow-indigo-500/10 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Rentable Unit</span>
        </button>
      </div>

      {/* Filter Controls Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex flex-wrap gap-4 items-center">
        <div className="flex items-center space-x-2 text-xs font-bold text-slate-400">
          <Filter className="w-4 h-4 text-indigo-500" />
          <span>Filters:</span>
        </div>

        {/* Property Filter */}
        <div className="flex space-x-1 bg-slate-50 dark:bg-slate-950 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800/60">
          <button
            onClick={() => setSelectedPropId('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              selectedPropId === 'all' ? 'bg-indigo-500 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            All Properties
          </button>
          {properties.map(p => (
            <button
              key={p.id}
              onClick={() => setSelectedPropId(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedPropId === p.id ? 'bg-indigo-500 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              {p.code}
            </button>
          ))}
        </div>

        {/* Status Filter */}
        <select
          value={selectedStatus}
          onChange={e => setSelectedStatus(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="Vacant">Vacant</option>
          <option value="Occupied">Occupied</option>
          <option value="Reserved">Reserved</option>
          <option value="Under Maintenance">Under Maintenance</option>
        </select>

        {/* Type Filter */}
        <select
          value={selectedType}
          onChange={e => setSelectedType(e.target.value)}
          className="px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 outline-none"
        >
          <option value="all">All Unit Types</option>
          {unitTypes.map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      {/* Grid of Rentable Units */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredUnits.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm text-center">
            <Grid className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No records found</p>
            <p className="text-xs text-slate-400 mt-1">Please add a rentable unit or adjust your filters.</p>
          </div>
        ) : (
          filteredUnits.map((u) => {
            const prop = properties.find(p => p.id === u.propertyId);
            const isRecordingMeters = readingUnitId === u.id;

          return (
            <div key={u.id} className="bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-slate-200/60 dark:border-slate-800/80 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
              
              {/* Photo & Availability indicator */}
              <div className="relative h-44 bg-slate-100">
                <img
                  src={u.photo}
                  alt={u.unitNumber}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-4 left-4 flex space-x-2">
                  <span className="bg-slate-900/80 backdrop-blur-md text-white text-[9px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    {u.type}
                  </span>
                </div>
                <div className="absolute top-4 right-4">
                  <span className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase ${
                    u.availabilityStatus === 'Occupied' ? 'bg-emerald-500 text-white' :
                    u.availabilityStatus === 'Vacant' ? 'bg-indigo-500 text-white' :
                    u.availabilityStatus === 'Reserved' ? 'bg-amber-500 text-white' :
                    'bg-rose-500 text-white'
                  }`}>
                    {u.availabilityStatus}
                  </span>
                </div>
              </div>

              {/* Core Information */}
              <div className="p-6 space-y-4 flex-1">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">{u.unitNumber}</h3>
                  <p className="text-xs text-slate-400 flex items-center mt-0.5">
                    <MapPin className="w-3.5 h-3.5 mr-1 text-slate-400" />
                    {prop?.name} ({u.wing || 'Main Wing'}, Floor {u.floor})
                  </p>
                </div>

                {/* Physical Specifications */}
                <div className="grid grid-cols-3 gap-2 border-t border-b border-slate-100 dark:border-slate-800 py-3 text-xs">
                  <div>
                    <p className="text-slate-400 text-[9px] uppercase font-bold">Total Area</p>
                    <p className="font-extrabold text-slate-700 dark:text-slate-200">{u.areaSqFt} SqFt</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[9px] uppercase font-bold">Base Rent</p>
                    <p className="font-extrabold text-slate-700 dark:text-slate-200">₹{u.baseRent.toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[9px] uppercase font-bold">Dep. Held</p>
                    <p className="font-extrabold text-slate-700 dark:text-slate-200">₹{u.securityDeposit.toLocaleString('en-IN')}</p>
                  </div>
                </div>

                {/* Sub-meter utility reads */}
                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-2xl border border-slate-100 dark:border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400 border-b border-slate-200/50 dark:border-slate-800/50 pb-1.5">
                    <span className="flex items-center"><Zap className="w-3.5 h-3.5 mr-1 text-amber-500" /> Utility Sub-meters</span>
                    {!isRecordingMeters && (
                      <button
                        onClick={() => setReadingUnitId(u.id)}
                        className="text-[10px] text-indigo-500 hover:underline cursor-pointer"
                      >
                        Record Reads
                      </button>
                    )}
                  </div>

                  {isRecordingMeters ? (
                    <div className="space-y-2.5 pt-1.5">
                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div className="space-y-1">
                          <label className="font-bold text-slate-400">Elec ({u.electricityMeterNumber})</label>
                          <input
                            type="number"
                            placeholder="Current reading"
                            value={newElecReading}
                            onChange={e => setNewElecReading(e.target.value)}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs text-slate-800 bg-white"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="font-bold text-slate-400">Water ({u.waterMeterNumber})</label>
                          <input
                            type="number"
                            placeholder="Current reading"
                            value={newWaterReading}
                            onChange={e => setNewWaterReading(e.target.value)}
                            className="w-full px-2 py-1 border border-slate-200 rounded text-xs text-slate-800 bg-white"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end space-x-1.5">
                        <button
                          onClick={() => setReadingUnitId(null)}
                          className="px-2.5 py-1 border border-slate-200 rounded text-[9px] font-bold text-slate-400"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleUpdateMeters(u.id)}
                          className="px-2.5 py-1 bg-indigo-500 text-white rounded text-[9px] font-bold"
                        >
                          Save readings
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <p className="text-[10px] text-slate-400 font-mono">Electricity Reading</p>
                        <p className="font-bold text-slate-700 dark:text-slate-300 flex items-center mt-0.5">
                          {u.electricityReading ?? '0'} <span className="text-[9px] text-slate-400 ml-1 font-normal">kWh</span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 font-mono">Water Reading</p>
                        <p className="font-bold text-slate-700 dark:text-slate-300 flex items-center mt-0.5">
                          {u.waterReading ?? '0'} <span className="text-[9px] text-slate-400 ml-1 font-normal">KL</span>
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Utility action footer buttons */}
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs">
                {/* Visual inspection tool */}
                <button
                  onClick={() => setShowInspectionModal(u)}
                  className="flex items-center space-x-1 text-slate-600 dark:text-slate-300 hover:text-indigo-500 font-bold cursor-pointer"
                >
                  <ClipboardCheck className="w-4 h-4 text-slate-400" />
                  <span>Inspect Asset</span>
                </button>

                <div className="flex items-center space-x-3.5">
                  {/* QR view */}
                  <button
                    onClick={() => setShowQrModal(u)}
                    className="flex items-center space-x-1 text-indigo-500 hover:text-indigo-600 font-bold cursor-pointer"
                    title="QR Code"
                  >
                    <QrCode className="w-4 h-4" />
                    <span>QR</span>
                  </button>

                  <button
                    onClick={() => setEditingUnit(u)}
                    className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 rounded cursor-pointer"
                    title="Edit Unit"
                  >
                    <Pencil className="w-4.5 h-4.5" />
                  </button>

                  <button
                    onClick={() => handleDeleteUnit(u.id, u.unitNumber)}
                    className="p-1 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 rounded cursor-pointer"
                    title="Delete Unit"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>

            </div>
          );
        })
      )}
      </div>

      {/* QR Code Inspection overlay modal */}
      {showQrModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-sm w-full text-center space-y-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="font-extrabold text-slate-900 dark:text-white text-base">QR Unit Asset Tag</h4>
              <button onClick={() => setShowQrModal(null)} className="p-1 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4" /></button>
            </div>

            <div className="bg-slate-50 dark:bg-slate-950 p-6 rounded-2xl inline-block border border-slate-100 dark:border-slate-800">
              <img
                src={showQrModal.qrCodeUrl}
                alt="Unit QR tag"
                className="mx-auto w-36 h-36"
              />
            </div>

            <div>
              <p className="font-extrabold text-slate-900 dark:text-white text-base">{showQrModal.unitNumber}</p>
              <p className="text-xs text-slate-400 mt-1">Tenant portal scanner points to local facilities diagnostics dashboard directly.</p>
            </div>
            
            <button
              onClick={() => setShowQrModal(null)}
              className="w-full py-2 bg-slate-900 hover:bg-slate-850 text-white rounded-xl text-xs font-semibold"
            >
              Done / Download PNG
            </button>
          </div>
        </div>
      )}

      {/* Compliance / Inspection Form Modal */}
      {showInspectionModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-lg w-full space-y-6 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h4 className="font-extrabold text-slate-900 dark:text-white text-base">Digital Inspection Checklist</h4>
                <p className="text-[10px] text-slate-400 font-semibold font-mono">UNIT ID: {showInspectionModal.unitNumber}</p>
              </div>
              <button onClick={() => setShowInspectionModal(null)} className="p-1 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleDigitalInspection} className="space-y-4 text-xs">
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Perform facility audits prior to move-in checklists or after tenant handovers. This status is submitted to compliance systems.
              </p>

              {/* Grid checklists */}
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-800">
                <label className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={inspectionChecks.electricalOk}
                    onChange={e => setInspectionChecks(prev => ({ ...prev, electricalOk: e.target.checked }))}
                    className="w-4 h-4 rounded text-indigo-500"
                  />
                  <span>Electrical wiring verified</span>
                </label>
                <label className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={inspectionChecks.hvacOk}
                    onChange={e => setInspectionChecks(prev => ({ ...prev, hvacOk: e.target.checked }))}
                    className="w-4 h-4 rounded text-indigo-500"
                  />
                  <span>HVAC Air-flow clear</span>
                </label>
                <label className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={inspectionChecks.paintOk}
                    onChange={e => setInspectionChecks(prev => ({ ...prev, paintOk: e.target.checked }))}
                    className="w-4 h-4 rounded text-indigo-500"
                  />
                  <span>Interior paint complete</span>
                </label>
                <label className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={inspectionChecks.plumbingOk}
                    onChange={e => setInspectionChecks(prev => ({ ...prev, plumbingOk: e.target.checked }))}
                    className="w-4 h-4 rounded text-indigo-500"
                  />
                  <span>Plumbing seals intact</span>
                </label>
                <label className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={inspectionChecks.fireOk}
                    onChange={e => setInspectionChecks(prev => ({ ...prev, fireOk: e.target.checked }))}
                    className="w-4 h-4 rounded text-indigo-500"
                  />
                  <span>Fire sprinklers active</span>
                </label>
                <label className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={inspectionChecks.structuralOk}
                    onChange={e => setInspectionChecks(prev => ({ ...prev, structuralOk: e.target.checked }))}
                    className="w-4 h-4 rounded text-indigo-500"
                  />
                  <span>Structural wall cracks none</span>
                </label>
              </div>

              {/* Status Outcome selector */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Inspection Outcome</label>
                <div className="grid grid-cols-2 gap-3 mt-1">
                  <button
                    type="button"
                    onClick={() => setInspectionPassed(true)}
                    className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center space-x-1 transition-all ${
                      inspectionPassed
                        ? 'bg-emerald-500 text-white shadow-md'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                    }`}
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Unit Approved (Vacant)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectionPassed(false)}
                    className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center space-x-1 transition-all ${
                      !inspectionPassed
                        ? 'bg-rose-500 text-white shadow-md'
                        : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4" />
                    <span>Failed (Under Maintenance)</span>
                  </button>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Auditor Comments</label>
                <textarea
                  value={inspectorNotes}
                  onChange={e => setInspectorNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 focus:border-indigo-500 outline-none"
                  rows={3}
                  placeholder="Include any remarks about utility readings or structural asset defects"
                />
              </div>

              {/* Action buttons */}
              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowInspectionModal(null)}
                  className="px-4 py-2 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-500 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-lg"
                >
                  Submit Audit Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Rentable Unit Form Overlay Drawer */}
      {showAddForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-black text-slate-900 dark:text-white">Add Rentable Unit</h3>
              <button onClick={() => setShowAddForm(false)} className="p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleAddUnit} className="space-y-5 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Associate Commercial Property *</label>
                <select
                  required
                  value={newUnit.propertyId}
                  onChange={e => setNewUnit(prev => ({ ...prev, propertyId: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                >
                  <option value="">Select Property...</option>
                  {properties.map(p => (
                    <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Unit Number/Name *</label>
                  <input
                    type="text"
                    required
                    value={newUnit.unitNumber}
                    onChange={e => setNewUnit(prev => ({ ...prev, unitNumber: e.target.value }))}
                    placeholder="e.g. STT-B-302"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Unit Space Type</label>
                  <select
                    value={newUnit.type}
                    onChange={e => setNewUnit(prev => ({ ...prev, type: e.target.value as UnitType }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    {unitTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Floor</label>
                  <input
                    type="number"
                    value={newUnit.floor}
                    onChange={e => setNewUnit(prev => ({ ...prev, floor: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Wing</label>
                  <input
                    type="text"
                    value={newUnit.wing}
                    onChange={e => setNewUnit(prev => ({ ...prev, wing: e.target.value }))}
                    placeholder="e.g. West"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Block</label>
                  <input
                    type="text"
                    value={newUnit.block}
                    onChange={e => setNewUnit(prev => ({ ...prev, block: e.target.value }))}
                    placeholder="e.g. Block B"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Area SqFt</label>
                  <input
                    type="number"
                    value={newUnit.areaSqFt}
                    onChange={e => setNewUnit(prev => ({ ...prev, areaSqFt: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Base Rent</label>
                  <input
                    type="number"
                    value={newUnit.baseRent}
                    onChange={e => setNewUnit(prev => ({ ...prev, baseRent: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Deposit</label>
                  <input
                    type="number"
                    value={newUnit.securityDeposit}
                    onChange={e => setNewUnit(prev => ({ ...prev, securityDeposit: Number(e.target.value) }))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Elec Meter Number</label>
                  <input
                    type="text"
                    required
                    value={newUnit.electricityMeterNumber}
                    onChange={e => setNewUnit(prev => ({ ...prev, electricityMeterNumber: e.target.value }))}
                    placeholder="MTR-E-..."
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Water Meter Number</label>
                  <input
                    type="text"
                    required
                    value={newUnit.waterMeterNumber}
                    onChange={e => setNewUnit(prev => ({ ...prev, waterMeterNumber: e.target.value }))}
                    placeholder="MTR-W-..."
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Maintenance Charges (₹/mo)</label>
                <input
                  type="number"
                  value={newUnit.maintenanceCharges}
                  onChange={e => setNewUnit(prev => ({ ...prev, maintenanceCharges: Number(e.target.value) }))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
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
                  Save Rentable Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Rentable Unit Drawer Modal overlay */}
      {editingUnit && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 h-full overflow-y-auto p-8 shadow-2xl space-y-6 animate-slide-in">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Edit Rentable Unit</h3>
              <button
                onClick={() => setEditingUnit(null)}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleEditUnitSubmit} className="space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Unit Number *</label>
                  <input
                    type="text"
                    required
                    value={editingUnit.unitNumber}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, unitNumber: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Wing / Tower / Block</label>
                  <input
                    type="text"
                    value={editingUnit.wing}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, wing: e.target.value }) : null)}
                    placeholder="e.g. Wing A"
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Floor Number *</label>
                  <input
                    type="number"
                    required
                    value={editingUnit.floor}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, floor: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Area (SqFt) *</label>
                  <input
                    type="number"
                    required
                    value={editingUnit.areaSqFt}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, areaSqFt: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Unit Type</label>
                  <select
                    value={editingUnit.type}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, type: e.target.value as UnitType }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Office Space">Office Space</option>
                    <option value="Retail Outlet">Retail Outlet</option>
                    <option value="Warehouse Bay">Warehouse Bay</option>
                    <option value="Lab Space">Lab Space</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 dark:text-slate-300">Asset Photo URL</label>
                <input
                  type="url"
                  value={editingUnit.photo}
                  onChange={e => setEditingUnit(prev => prev ? ({ ...prev, photo: e.target.value }) : null)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Base Rent (₹/mo) *</label>
                  <input
                    type="number"
                    required
                    value={editingUnit.baseRent}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, baseRent: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Security Deposit (₹) *</label>
                  <input
                    type="number"
                    required
                    value={editingUnit.securityDeposit}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, securityDeposit: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Electricity Meter Number</label>
                  <input
                    type="text"
                    required
                    value={editingUnit.electricityMeterNumber}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, electricityMeterNumber: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Water Meter Number</label>
                  <input
                    type="text"
                    required
                    value={editingUnit.waterMeterNumber}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, waterMeterNumber: e.target.value }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Maintenance Charges (₹/mo)</label>
                  <input
                    type="number"
                    value={editingUnit.maintenanceCharges}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, maintenanceCharges: Number(e.target.value) }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 dark:text-slate-300">Availability Status</label>
                  <select
                    value={editingUnit.availabilityStatus}
                    onChange={e => setEditingUnit(prev => prev ? ({ ...prev, availabilityStatus: e.target.value as any }) : null)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-lg dark:bg-slate-950 text-slate-800 dark:text-slate-200"
                  >
                    <option value="Vacant">Vacant</option>
                    <option value="Occupied">Occupied</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingUnit(null)}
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
              Are you sure you want to permanently delete Rentable Unit <span className="font-bold text-slate-800 dark:text-white">{deleteConfirm.name}</span>? This action is irreversible and will permanently delete the record from the Supabase <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-rose-500">units</code> table.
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
                  await deleteRecord('units', deleteConfirm.id, deleteConfirm.name, 'Units');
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
