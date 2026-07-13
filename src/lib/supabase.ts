/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient } from '@supabase/supabase-js';
import { OrgSettings } from '../types';

// Read from environment variables (client-side)
// @ts-ignore
const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL || '';
// @ts-ignore
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY || '';

// Validate if the Supabase URL is a valid HTTP/HTTPS URL
let isValidUrl = false;
try {
  if (supabaseUrl) {
    const parsed = new URL(supabaseUrl);
    isValidUrl = parsed.protocol === 'http:' || parsed.protocol === 'https:';
  }
} catch (e) {
  isValidUrl = false;
}

// Verify configuration status
export const isSupabaseConfigured = !!(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'undefined' && 
  supabaseAnonKey !== 'undefined' && 
  isValidUrl
);

// Initialize client (or a dummy client to prevent crashes)
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export const defaultOrgSettings: OrgSettings = {
  orgName: 'RentFlow Holdings',
  gstin: '',
  pan: '',
  currency: 'INR',
  taxRatePercent: 18.0,
  paymentTermsDays: 15,
  emailTemplateRentDue: 'Dear {contact_person},\n\nThis is a friendly reminder that the rent invoice {invoice_number} of {total_amount} for {unit_number} is due on {due_date}. Please clear the amount at your earliest convenience to avoid late fees.\n\nBest regards,\nRentFlow Finance Team',
  smsTemplateRentDue: 'Rent reminder: Invoice {invoice_number} for {total_amount} is due on {due_date}.',
  whatsappTemplateRentDue: 'Rent reminder: Invoice {invoice_number} for {total_amount} is due on {due_date}.',
  logoUrl: ''
};

/**
 * Enterprise Database operations helper.
 * Automatically switches between live Supabase PostgreSQL and local storage simulation based on configuration.
 */
export const dbService = {
  isSupabase: isSupabaseConfigured,

  /**
   * Universal fetch helper for tables
   */
  async select<T>(tableName: string, fallbackData: T[] = []): Promise<T[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.from(tableName).select('*');
        if (error) {
          // If the relation (table) does not exist yet, we catch it and return empty
          console.warn(`Supabase selection failed for ${tableName}:`, error);
          return [];
        }
        if (data) {
          return data as unknown as T[];
        }
      } catch (e) {
        console.warn(`Supabase selection failed for ${tableName}:`, e);
        return [];
      }
    }
    
    // Fallback to LocalStorage only if Supabase is NOT configured
    const local = localStorage.getItem(`rentflow_db_${tableName}`);
    if (local) {
      try {
        return JSON.parse(local) as T[];
      } catch {
        return [];
      }
    }
    return [];
  },

  /**
   * Universal save helper for tables
   */
  async save<T>(tableName: string, records: T[]): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      try {
        // Upsert all records into Supabase PostgreSQL
        const { error } = await supabase.from(tableName).upsert(records as any, { onConflict: 'id' });
        if (error) throw error;
        return true;
      } catch (e) {
        console.error(`Supabase upsert failed for ${tableName}:`, e);
        return false;
      }
    }

    // Always save locally for instant response & robust offline sync when Supabase is NOT configured
    localStorage.setItem(`rentflow_db_${tableName}`, JSON.stringify(records));
    return true;
  },

  /**
   * Delete a record from a table
   */
  async delete(tableName: string, id: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from(tableName).delete().eq('id', id);
        if (error) throw error;
        return true;
      } catch (e) {
        console.error(`Supabase deletion failed for ${tableName}:`, e);
        return false;
      }
    }
    return true;
  },

  /**
   * Sign in with email/password or passwordless OTP
   */
  async signIn(email: string, options: { isOtp?: boolean; google?: boolean } = {}) {
    if (isSupabaseConfigured && supabase) {
      if (options.google) {
        return await supabase.auth.signInWithOAuth({ provider: 'google' });
      }
      if (options.isOtp) {
        return await supabase.auth.signInWithOtp({ email });
      }
      // Demo authentication
      return await supabase.auth.signInWithPassword({ email, password: 'password123' });
    }
    
    // Simulated Authentication
    return { data: { user: { id: 'simulated-user-id', email } }, error: null };
  },

  /**
   * Sign out
   */
  async signOut() {
    if (isSupabaseConfigured && supabase) {
      return await supabase.auth.signOut();
    }
    return { error: null };
  }
};
