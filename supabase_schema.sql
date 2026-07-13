-- RentFlow Enterprise SaaS PostgreSQL Schema
-- Suitable for execution in the Supabase SQL Editor

-- 1. Setup Custom Enums and Types
CREATE TYPE user_role AS ENUM (
  'Super Admin',
  'Property Administrator',
  'Rental Manager',
  'Finance Manager',
  'Accountant',
  'Office Staff',
  'Maintenance Team',
  'Tenant Portal User',
  'Read Only Auditor'
);

CREATE TYPE property_type AS ENUM (
  'Commercial Complex',
  'IT Park',
  'Logistics Hub',
  'Shopping Mall',
  'Mixed Use'
);

CREATE TYPE unit_type AS ENUM (
  'Shop',
  'Office Space',
  'Commercial Unit',
  'Warehouse',
  'Godown',
  'Conference Hall',
  'Open Space',
  'Parking Slot',
  'Storage Unit'
);

-- 2. Profiles / Multi-tenant Workspace Setup
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role user_role NOT NULL DEFAULT 'Tenant Portal User',
  avatar_url TEXT,
  phone TEXT,
  branch TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- 3. Org Settings (Tenant Metadata)
CREATE TABLE IF NOT EXISTS org_settings (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  org_name TEXT NOT NULL DEFAULT 'RentFlow Holdings',
  gstin TEXT,
  pan TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  tax_rate_percent NUMERIC NOT NULL DEFAULT 18.0,
  payment_terms_days INT NOT NULL DEFAULT 15,
  email_template_rent_due TEXT,
  sms_template_rent_due TEXT,
  whatsapp_template_rent_due TEXT,
  logo_url TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Properties Table
CREATE TABLE IF NOT EXISTS properties (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  type property_type NOT NULL,
  location TEXT NOT NULL,
  google_maps_url TEXT,
  address TEXT NOT NULL,
  image_url TEXT,
  owner_name TEXT NOT NULL,
  owner_contact TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Under Review', 'Maintenance')),
  property_value NUMERIC NOT NULL DEFAULT 0,
  insurance_policy_number TEXT,
  insurance_value NUMERIC NOT NULL DEFAULT 0,
  insurance_expiry DATE,
  tax_number TEXT,
  annual_tax NUMERIC NOT NULL DEFAULT 0,
  utilities TEXT[] DEFAULT '{}',
  amenities TEXT[] DEFAULT '{}',
  parking_spaces INT NOT NULL DEFAULT 0,
  security_agency TEXT,
  manager_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Buildings Table
CREATE TABLE IF NOT EXISTS buildings (
  id TEXT PRIMARY KEY,
  property_id TEXT REFERENCES properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  floors_count INT NOT NULL DEFAULT 1,
  wings TEXT[] DEFAULT '{}',
  blocks TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Rentable Units Table
CREATE TABLE IF NOT EXISTS units (
  id TEXT PRIMARY KEY,
  property_id TEXT REFERENCES properties(id) ON DELETE CASCADE,
  building_id TEXT REFERENCES buildings(id) ON DELETE CASCADE,
  unit_number TEXT NOT NULL,
  floor INT NOT NULL DEFAULT 0,
  wing TEXT,
  block TEXT,
  type unit_type NOT NULL,
  area_sq_ft NUMERIC NOT NULL,
  base_rent NUMERIC NOT NULL,
  security_deposit NUMERIC NOT NULL,
  gst_rate NUMERIC NOT NULL DEFAULT 18.0,
  maintenance_charges NUMERIC NOT NULL DEFAULT 0,
  utility_charges_estimate NUMERIC NOT NULL DEFAULT 0,
  availability_status TEXT NOT NULL DEFAULT 'Vacant' CHECK (availability_status IN ('Vacant', 'Occupied', 'Reserved', 'Under Maintenance')),
  photo_url TEXT,
  floor_plan_url TEXT,
  amenities TEXT[] DEFAULT '{}',
  electricity_meter_number TEXT,
  water_meter_number TEXT,
  electricity_reading NUMERIC,
  water_reading NUMERIC,
  qr_code_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tenants Table
CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  photo_url TEXT,
  company_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  pan TEXT NOT NULL,
  gstin TEXT NOT NULL,
  aadhar TEXT,
  passport TEXT,
  address TEXT NOT NULL,
  emergency_contact_name TEXT NOT NULL,
  emergency_contact_phone TEXT NOT NULL,
  nominee_name TEXT,
  nominee_relationship TEXT,
  kyc_status TEXT NOT NULL DEFAULT 'Pending' CHECK (kyc_status IN ('Verified', 'Pending', 'Rejected')),
  police_verification_status TEXT NOT NULL DEFAULT 'Pending' CHECK (police_verification_status IN ('Completed', 'Pending', 'Not Required')),
  additional_contacts JSONB DEFAULT '[]'::JSONB,
  previous_rental_history TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Lease Agreements
CREATE TABLE IF NOT EXISTS leases (
  id TEXT PRIMARY KEY,
  lease_number TEXT NOT NULL UNIQUE,
  property_id TEXT REFERENCES properties(id) ON DELETE CASCADE,
  building_id TEXT REFERENCES buildings(id) ON DELETE CASCADE,
  unit_id TEXT REFERENCES units(id) ON DELETE CASCADE,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  rent_amount NUMERIC NOT NULL,
  security_deposit NUMERIC NOT NULL,
  escalation_percentage NUMERIC DEFAULT 10,
  escalation_interval_years INT DEFAULT 1,
  lock_in_period_months INT DEFAULT 12,
  notice_period_months INT DEFAULT 3,
  renewal_terms TEXT,
  rent_revision_schedule JSONB DEFAULT '[]'::JSONB,
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Active', 'Draft', 'Expired', 'Terminated', 'Pending Signature')),
  document_url TEXT,
  signature_date DATE,
  signature_svg TEXT,
  move_in_checklist JSONB DEFAULT '[]'::JSONB,
  move_out_checklist JSONB DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Invoices Table
CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  lease_id TEXT REFERENCES leases(id) ON DELETE CASCADE,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  property_id TEXT REFERENCES properties(id) ON DELETE CASCADE,
  unit_id TEXT REFERENCES units(id) ON DELETE CASCADE,
  billing_period_start DATE NOT NULL,
  billing_period_end DATE NOT NULL,
  issue_date DATE NOT NULL,
  due_date DATE NOT NULL,
  base_rent NUMERIC NOT NULL DEFAULT 0,
  gst_amount NUMERIC NOT NULL DEFAULT 0,
  maintenance_charges NUMERIC NOT NULL DEFAULT 0,
  electricity_charges NUMERIC NOT NULL DEFAULT 0,
  water_charges NUMERIC NOT NULL DEFAULT 0,
  parking_charges NUMERIC NOT NULL DEFAULT 0,
  penalty_charges NUMERIC NOT NULL DEFAULT 0,
  discount_amount NUMERIC NOT NULL DEFAULT 0,
  late_fee NUMERIC NOT NULL DEFAULT 0,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Unpaid' CHECK (status IN ('Paid', 'Partially Paid', 'Unpaid', 'Overdue')),
  payment_history JSONB DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Payments Table
CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  receipt_number TEXT NOT NULL UNIQUE,
  invoice_id TEXT REFERENCES invoices(id) ON DELETE CASCADE,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  payment_date DATE NOT NULL,
  payment_method TEXT NOT NULL,
  transaction_reference TEXT,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Cleared', 'Pending', 'Bounced')),
  received_by TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Security Deposit Ledger
CREATE TABLE IF NOT EXISTS deposits (
  id TEXT PRIMARY KEY,
  lease_id TEXT REFERENCES leases(id) ON DELETE CASCADE,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  amount_collected NUMERIC NOT NULL DEFAULT 0,
  collected_date DATE,
  status TEXT NOT NULL DEFAULT 'Held' CHECK (status IN ('Held', 'Refunded', 'Partially Refunded', 'Adjusted')),
  refunded_amount NUMERIC DEFAULT 0,
  refunded_date DATE,
  deductions JSONB DEFAULT '[]'::JSONB,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Maintenance Tickets Table
CREATE TABLE IF NOT EXISTS maintenance_tickets (
  id TEXT PRIMARY KEY,
  ticket_number TEXT NOT NULL UNIQUE,
  property_id TEXT REFERENCES properties(id) ON DELETE CASCADE,
  unit_id TEXT REFERENCES units(id) ON DELETE CASCADE,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN ('Plumbing', 'Electrical', 'HVAC', 'Elevator', 'Structural', 'Janitorial', 'Security', 'Other')),
  priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  reported_by TEXT NOT NULL,
  reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_staff_id TEXT,
  assigned_staff_name TEXT,
  status TEXT NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'On Hold', 'Resolved', 'Closed')),
  photos TEXT[] DEFAULT '{}',
  estimated_cost NUMERIC DEFAULT 0,
  actual_cost NUMERIC,
  vendor_name TEXT,
  vendor_phone TEXT,
  completion_date DATE,
  tenant_feedback_rating INT CHECK (tenant_feedback_rating BETWEEN 1 AND 5),
  tenant_feedback_comments TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Vendors Table
CREATE TABLE IF NOT EXISTS vendors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL,
  rating NUMERIC DEFAULT 5,
  pan TEXT,
  gstin TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. In-App Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  action_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Compliance Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  details TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT
);

-- 15.2 Companies Table (Alias/Workspace details)
CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  gstin TEXT,
  pan TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  tax_rate_percent NUMERIC NOT NULL DEFAULT 18.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15.3 Users Table (Alternative to Profiles)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'Tenant Portal User',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15.4 Maintenance Requests Table (Alternative/Direct table for maintenance)
CREATE TABLE IF NOT EXISTS maintenance_requests (
  id TEXT PRIMARY KEY,
  ticket_number TEXT NOT NULL UNIQUE,
  property_id TEXT REFERENCES properties(id) ON DELETE CASCADE,
  unit_id TEXT REFERENCES units(id) ON DELETE CASCADE,
  tenant_id TEXT REFERENCES tenants(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  priority TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT NOT NULL,
  reported_by TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15.5 Documents Table (For storage management)
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  file_size TEXT,
  url TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on all Tables
ALTER TABLE org_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE buildings ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE leases ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

-- 16. Row Level Security Policies (RLS)

-- Profile Policies
CREATE POLICY "Public profiles are viewable by authenticated users"
  ON profiles FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Org Settings Policies
CREATE POLICY "Org settings viewable by everyone"
  ON org_settings FOR SELECT USING (true);

CREATE POLICY "Only Admins can update Org Settings"
  ON org_settings FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator')
    )
  );

-- General Policy: Admins, Property Managers, Accountants, Staff have full access to view everything.
-- We can write specific tenant filtering policies below.

-- Properties viewable by everyone, editable by admins
CREATE POLICY "Properties are viewable by authenticated users"
  ON properties FOR SELECT USING (true);

CREATE POLICY "Properties are editable by managers"
  ON properties FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

-- Buildings same as properties
CREATE POLICY "Buildings viewable by everyone"
  ON buildings FOR SELECT USING (true);

CREATE POLICY "Buildings editable by managers"
  ON buildings FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

-- Units same
CREATE POLICY "Units viewable by everyone"
  ON units FOR SELECT USING (true);

CREATE POLICY "Units editable by managers"
  ON units FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

-- Tenants: Tenants can see only their own tenant profile; staff can see all.
CREATE TABLE IF NOT EXISTS tenant_user_mapping (
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (tenant_id, user_id)
);
ALTER TABLE tenant_user_mapping ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view all tenant records"
  ON tenants FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

CREATE POLICY "Tenants can view their own record"
  ON tenants FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = tenants.id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

CREATE POLICY "Staff can edit tenant records"
  ON tenants FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

-- Leases policies
CREATE POLICY "Staff can view/manage all leases"
  ON leases FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

CREATE POLICY "Tenants can view their own leases"
  ON leases FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = leases.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Invoices policies
CREATE POLICY "Staff can manage all invoices"
  ON invoices FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

CREATE POLICY "Tenants can view their own invoices"
  ON invoices FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = invoices.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Payments policies
CREATE POLICY "Staff can manage all payments"
  ON payments FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

CREATE POLICY "Tenants can view their own payments"
  ON payments FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = payments.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Maintenance Ticket Policies
CREATE POLICY "Staff can manage all maintenance tickets"
  ON maintenance_tickets FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

CREATE POLICY "Tenants can view/create their own tickets"
  ON maintenance_tickets FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = maintenance_tickets.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Audit logs are viewable by Super Admins and Read Only Auditors
CREATE POLICY "Auditors can select audit logs"
  ON audit_logs FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Read Only Auditor')
    )
  );

CREATE POLICY "System can insert audit logs"
  ON audit_logs FOR INSERT WITH CHECK (true);

-- Companies Policies
CREATE POLICY "Companies are viewable by authenticated users"
  ON companies FOR SELECT TO authenticated USING (true);

CREATE POLICY "Companies are editable by Super Admins"
  ON companies FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'Super Admin'
    )
  );

-- Users Policies
CREATE POLICY "Users are viewable by authenticated users"
  ON users FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users are editable by Super Admins"
  ON users FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'Super Admin'
    )
  );

-- Maintenance Requests Policies
CREATE POLICY "Staff can manage all maintenance requests"
  ON maintenance_requests FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

CREATE POLICY "Tenants can manage their own maintenance requests"
  ON maintenance_requests FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = maintenance_requests.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Documents Policies
CREATE POLICY "Documents are viewable by authenticated users"
  ON documents FOR SELECT TO authenticated USING (true);

CREATE POLICY "Documents are manageable by managers"
  ON documents FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

