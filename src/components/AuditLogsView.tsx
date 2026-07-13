/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { History, ShieldAlert, FileText, Settings, User } from 'lucide-react';
import { AuditLog } from '../types';

interface AuditLogsViewProps {
  auditLogs: AuditLog[];
}

export default function AuditLogsView({ auditLogs }: AuditLogsViewProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-6 animate-fade-in">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
        <h2 className="text-xl font-black text-slate-800 dark:text-white flex items-center">
          <History className="w-5 h-5 mr-2 text-indigo-500" />
          Enterprise Compliance Audit Trail
        </h2>
        <p className="text-xs text-slate-500 mt-1">Regulatory ledger tracking modifications, e-signature approvals, wire settlements, and physical unit assignments.</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-bold uppercase text-[10px] tracking-wide">
              <th className="pb-3">Timestamp</th>
              <th className="pb-3">User Admin</th>
              <th className="pb-3">Action Type</th>
              <th className="pb-3">Module</th>
              <th className="pb-3">Details / Records Affected</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {auditLogs.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-slate-400 italic">No administrative logs recorded in this session.</td>
              </tr>
            ) : (
              auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="py-4 text-slate-500 font-mono">{log.timestamp}</td>
                  <td className="py-4">
                    <p className="font-bold text-slate-800 dark:text-slate-200">{log.userName || 'System Auto'}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{log.userRole || 'Auditor'}</p>
                  </td>
                  <td className="py-4 font-black text-indigo-600 dark:text-indigo-400">{log.action}</td>
                  <td className="py-4">
                    <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded text-[9px] font-bold uppercase">{log.module}</span>
                  </td>
                  <td className="py-4 text-slate-700 dark:text-slate-300 font-medium leading-relaxed max-w-sm">
                    <p>{log.details}</p>
                    {log.oldValue && (
                      <p className="text-[9px] text-slate-400 mt-1 font-mono">
                        Changed: <span className="line-through">{log.oldValue}</span> → <span className="text-emerald-600 font-semibold">{log.newValue}</span>
                      </p>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
