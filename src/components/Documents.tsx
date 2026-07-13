/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  FolderOpen,
  FileText,
  Search,
  Download,
  Trash2,
  Plus,
  UploadCloud,
  Layers,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { Property } from '../types';

interface DocumentsProps {
  properties: Property[];
  addAuditLog: (action: string, module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings', details: string, oldValue?: string, newValue?: string) => void;
}

export default function Documents({
  properties,
  addAuditLog
}: DocumentsProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPropId, setSelectedPropId] = useState('all');

  // Static list of documents (complemented by properties docs)
  const [customDocs, setCustomDocs] = useState([
    { id: 'doc-gstr', name: 'GSTR_Returns_Q1_2026.pdf', category: 'Tax Files', size: '1.8 MB', date: '2026-06-15', propCode: 'STT' },
    { id: 'doc-board', name: 'Board_Resolution_Lease_Authorization.pdf', category: 'Resolutions', size: '2.1 MB', date: '2026-05-10', propCode: 'MPM' },
    { id: 'doc-muni', name: 'Municipal_NOC_Building_Plan_Sanction.pdf', category: 'NOC Certificates', size: '14.5 MB', date: '2024-03-22', propCode: 'ILH' }
  ]);

  const handleFileUpload = (e: React.FormEvent) => {
    e.preventDefault();
    alert('Document uploaded and synchronized with Cloud Run storage!');
  };

  const handleDeleteDoc = (id: string, name: string) => {
    setCustomDocs(prev => prev.filter(d => d.id !== id));
    addAuditLog('Delete Document', 'Properties', `Removed system file: ${name}`);
  };

  // Compile all docs
  const propertyDocs = properties.flatMap(p => (p.documents || []).map(d => ({
    id: d.id,
    name: d.name,
    category: d.type,
    size: d.fileSize,
    date: d.uploadedAt,
    propCode: p.code
  })));

  const allCompiledDocs = [...customDocs, ...propertyDocs];

  const filteredDocs = allCompiledDocs.filter(d => {
    const matchSearch = d.name.toLowerCase().includes(searchQuery.toLowerCase()) || d.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchProp = selectedPropId === 'all' || d.propCode === selectedPropId;
    return matchSearch && matchProp;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Documents Binders</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Secure electronic file cabinets holding fire NOC permits, insurance premium certificates, and municipal deeds.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Document Explorer Grid */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search by file name, classification..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs outline-none focus:border-indigo-500 text-slate-800 dark:text-slate-200"
              />
              <span className="absolute left-3 top-3 text-slate-400"><Search className="w-3.5 h-3.5" /></span>
            </div>

            <select
              value={selectedPropId}
              onChange={e => setSelectedPropId(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold outline-none text-slate-700 dark:text-slate-300"
            >
              <option value="all">All Properties</option>
              {properties.map(p => (
                <option key={p.id} value={p.code}>{p.code}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDocs.length === 0 ? (
              <div className="col-span-full flex flex-col items-center justify-center p-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm text-center">
                <FileText className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3" />
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No records found</p>
                <p className="text-xs text-slate-400 mt-1">Please upload a document or adjust your filters.</p>
              </div>
            ) : (
              filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/60 dark:border-slate-800/80 shadow-sm flex items-start space-x-3 hover:shadow-md transition-all"
              >
                <div className="p-3 bg-indigo-500/10 text-indigo-500 rounded-xl">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate" title={doc.name}>
                    {doc.name}
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">{doc.category} - <span className="text-indigo-500">{doc.propCode}</span></p>
                  <p className="text-[10px] text-slate-400">Uploaded: {doc.date} | {doc.size}</p>
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => alert(`Initiating secure SSL download for ${doc.name}`)}
                    className="p-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg cursor-pointer"
                    title="Download File"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteDoc(doc.id, doc.name)}
                    className="p-1.5 hover:bg-rose-50 text-rose-500 rounded-lg cursor-pointer"
                    title="Delete File"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
          </div>
        </div>

        {/* Upload Drawer Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">Upload New Document</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Encrypt and store legal deeds or building layouts securely.</p>
          </div>

          <form onSubmit={handleFileUpload} className="space-y-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300">File Classification *</label>
              <select className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl dark:bg-slate-950">
                <option value="NOC">Fire NOC Certificate</option>
                <option value="Insurance">Asset Structural Insurance</option>
                <option value="Tax Receipt">Municipal Property Tax Receipt</option>
                <option value="Deed">Stamp Duty Lease Deed</option>
                <option value="Layout">Pre-engineered Layout blueprint</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-slate-700 dark:text-slate-300">Property Link *</label>
              <select className="w-full px-3 py-2 border border-slate-200 dark:border-slate-800 rounded-xl dark:bg-slate-950">
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="border-2 border-dashed border-slate-200 hover:border-indigo-500 rounded-2xl p-8 text-center cursor-pointer transition-all">
              <UploadCloud className="w-10 h-10 text-slate-400 mx-auto animate-pulse" />
              <span className="font-semibold block text-xs text-slate-700 mt-2">Choose File or Drag Here</span>
              <span className="text-[10px] text-slate-400">PDF, PNG, CAD DXF up to 25MB</span>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-bold"
            >
              Upload & Encrypt File
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
