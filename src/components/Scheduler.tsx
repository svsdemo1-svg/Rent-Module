/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  Plus,
  AlertCircle,
  FileText,
  UserCheck
} from 'lucide-react';
import { Property, LeaseAgreement, MaintenanceTicket } from '../types';

interface SchedulerProps {
  properties: Property[];
  leases: LeaseAgreement[];
  maintenance: MaintenanceTicket[];
}

export default function Scheduler({
  properties,
  leases,
  maintenance
}: SchedulerProps) {
  const [currentMonth, setCurrentMonth] = useState('July 2026');

  // Roster event compilers
  const leaseExpirations = leases.map(l => ({
    date: l.endDate,
    title: `Lease Expiration (${l.leaseNumber})`,
    category: 'Lease Renewal',
    desc: `Lease ends for tenant on Unit: ${l.unitId}`,
    badgeStyle: 'bg-amber-500 text-white'
  }));

  const maintenanceVisits = maintenance.filter(t => t.status === 'In Progress' || t.status === 'Open').map(t => ({
    date: '2026-07-15', // approximated calendar value
    title: `Dispatch: ${t.category} Repair`,
    category: 'Maintenance Crew',
    desc: `${t.ticketNumber}: ${t.subject}`,
    badgeStyle: 'bg-indigo-500 text-white'
  }));

  const rentDueDates = leases.filter(l => l.status === 'Active').map(l => ({
    date: '2026-07-10', // Rent invoice deadlines
    title: `Rent Due Deadline`,
    category: 'Billing Cycle',
    desc: `Monthly rent invoice clearance window closes.`,
    badgeStyle: 'bg-rose-500 text-white'
  }));

  const compiledEvents = [...leaseExpirations, ...maintenanceVisits, ...rentDueDates];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-800 dark:text-white tracking-tight">Roster Scheduler</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Track structural inspection rounds, monthly commercial rent windows, and lease escalation schedules.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Roster Calendar Grid Grid */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
            <h3 className="text-sm font-black text-slate-850 dark:text-white uppercase tracking-wide flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-indigo-500" />
              Roster: {currentMonth}
            </h3>
            <div className="flex space-x-1">
              <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><ChevronLeft className="w-4 h-4" /></button>
              <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>

          {/* Render Calendar Grid */}
          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-400 mb-2">
            <span>MON</span>
            <span>TUE</span>
            <span>WED</span>
            <span>THU</span>
            <span>FRI</span>
            <span>SAT</span>
            <span>SUN</span>
          </div>

          <div className="grid grid-cols-7 gap-2 text-xs">
            {/* Pad blank days */}
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={`pad-${i}`} className="h-20 bg-slate-50/40 dark:bg-slate-950/25 rounded-xl border border-transparent" />
            ))}

            {/* Render 31 days */}
            {Array.from({ length: 31 }).map((_, i) => {
              const day = i + 1;
              const hasEvents = day === 10 || day === 15 || day === 28;
              return (
                <div
                  key={`day-${day}`}
                  className={`h-20 p-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-xl flex flex-col justify-between transition-all hover:bg-indigo-50/20 ${
                    hasEvents ? 'ring-2 ring-indigo-500/15' : ''
                  }`}
                >
                  <span className={`font-bold ${hasEvents ? 'text-indigo-600 font-extrabold' : 'text-slate-400'}`}>{day}</span>
                  {day === 10 && (
                    <span className="text-[9px] bg-rose-500 text-white font-bold px-1 py-0.5 rounded scale-90 truncate">Rent Due</span>
                  )}
                  {day === 15 && (
                    <span className="text-[9px] bg-indigo-500 text-white font-bold px-1 py-0.5 rounded scale-90 truncate">Repairs</span>
                  )}
                  {day === 28 && (
                    <span className="text-[9px] bg-amber-500 text-white font-bold px-1 py-0.5 rounded scale-90 truncate">Expirations</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Calendar Events Timeline List */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800/80 shadow-sm space-y-4">
          <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center">
            <Clock className="w-4 h-4 mr-1.5 text-indigo-500" />
            Upcoming Key Events
          </h3>

          <div className="space-y-4">
            {compiledEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-slate-400">
                <Clock className="w-12 h-12 text-slate-300 dark:text-slate-700 mb-3 animate-pulse" />
                <p className="text-xs font-bold text-slate-700 dark:text-slate-300">No records found</p>
                <p className="text-[10px] text-slate-400 mt-1">No upcoming lease, rent, or maintenance events scheduled.</p>
              </div>
            ) : (
              compiledEvents.map((evt, idx) => (
                <div key={idx} className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-2xl border border-slate-100 dark:border-slate-850 space-y-1.5 text-xs">
                  <div className="flex justify-between items-center">
                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase ${evt.badgeStyle}`}>
                      {evt.category}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold">{evt.date}</span>
                  </div>
                  <h4 className="font-extrabold text-slate-900 dark:text-white leading-snug">{evt.title}</h4>
                  <p className="text-slate-500 leading-normal">{evt.desc}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
