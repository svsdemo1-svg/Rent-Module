-- RentFlow Enterprise SaaS Idempotent PostgreSQL Schema (Version 2)
-- Suitable for repeated and safe execution in the Supabase SQL Editor on existing or partially created databases.

-- =========================================================================
-- 1. Idempotent Custom Enums & Types Setup
-- =========================================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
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
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'property_type') THEN
    CREATE TYPE property_type AS ENUM (
      'Commercial Complex',
      'IT Park',
      'Logistics Hub',
      'Shopping Mall',
      'Mixed Use'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'unit_type') THEN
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
  END IF;
END$$;

-- =========================================================================
-- 2. Multi-tenant Profiles
-- =========================================================================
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

-- =========================================================================
-- 3. Org Settings (Tenant Metadata)
-- =========================================================================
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

-- =========================================================================
-- 4. Properties Table
-- =========================================================================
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

-- =========================================================================
-- 5. Buildings Table
-- =========================================================================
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

-- =========================================================================
-- 6. Rentable Units Table
-- =========================================================================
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

-- =========================================================================
-- 7. Tenants Table
-- =========================================================================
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

-- =========================================================================
-- 8. Lease Agreements
-- =========================================================================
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

-- =========================================================================
-- 9. Invoices Table
-- =========================================================================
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

-- =========================================================================
-- 10. Payments Table
-- =========================================================================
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

-- =========================================================================
-- 11. Security Deposit Ledger
-- =========================================================================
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

-- =========================================================================
-- 12. Maintenance Tickets Table
-- =========================================================================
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

-- =========================================================================
-- 13. Vendors Table
-- =========================================================================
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

-- =========================================================================
-- 14. In-App Notifications
-- =========================================================================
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

-- =========================================================================
-- 15. Compliance Audit Logs
-- =========================================================================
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

-- =========================================================================
-- 15.2 Companies Table
-- =========================================================================
CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  gstin TEXT,
  pan TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  tax_rate_percent NUMERIC NOT NULL DEFAULT 18.0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- 15.3 Users Table
-- =========================================================================
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'Tenant Portal User',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- 15.4 Maintenance Requests Table
-- =========================================================================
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

-- =========================================================================
-- 15.5 Documents Table
-- =========================================================================
CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  file_size TEXT,
  url TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =========================================================================
-- 15.6 Tenant User Mapping Table
-- =========================================================================
CREATE TABLE IF NOT EXISTS tenant_user_mapping (
  tenant_id TEXT REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  PRIMARY KEY (tenant_id, user_id)
);

-- =========================================================================
-- 16. Database Index Declarations (Idempotent)
-- =========================================================================
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_units_property ON units(property_id);
CREATE INDEX IF NOT EXISTS idx_units_status ON units(availability_status);
CREATE INDEX IF NOT EXISTS idx_tenants_email ON tenants(email);
CREATE INDEX IF NOT EXISTS idx_leases_tenant ON leases(tenant_id);
CREATE INDEX IF NOT EXISTS idx_leases_unit ON leases(unit_id);
CREATE INDEX IF NOT EXISTS idx_leases_status ON leases(status);
CREATE INDEX IF NOT EXISTS idx_invoices_tenant ON invoices(tenant_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_tickets_property ON maintenance_tickets(property_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_tickets_status ON maintenance_tickets(status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_maintenance_requests_status ON maintenance_requests(status);

-- =========================================================================
-- 17. Row Level Security Declarations (RLS)
-- =========================================================================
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
ALTER TABLE tenant_user_mapping ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- =========================================================================
-- 18. Timestamp Triggers & Functions (Idempotent)
-- =========================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Drop existing triggers before creating them to avoid duplication errors
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_org_settings_updated_at ON org_settings;
CREATE TRIGGER update_org_settings_updated_at
  BEFORE UPDATE ON org_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_properties_updated_at ON properties;
CREATE TRIGGER update_properties_updated_at
  BEFORE UPDATE ON properties
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_buildings_updated_at ON buildings;
CREATE TRIGGER update_buildings_updated_at
  BEFORE UPDATE ON buildings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_units_updated_at ON units;
CREATE TRIGGER update_units_updated_at
  BEFORE UPDATE ON units
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tenants_updated_at ON tenants;
CREATE TRIGGER update_tenants_updated_at
  BEFORE UPDATE ON tenants
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_leases_updated_at ON leases;
CREATE TRIGGER update_leases_updated_at
  BEFORE UPDATE ON leases
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_invoices_updated_at ON invoices;
CREATE TRIGGER update_invoices_updated_at
  BEFORE UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_payments_updated_at ON payments;
CREATE TRIGGER update_payments_updated_at
  BEFORE UPDATE ON payments
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_deposits_updated_at ON deposits;
CREATE TRIGGER update_deposits_updated_at
  BEFORE UPDATE ON deposits
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_maintenance_tickets_updated_at ON maintenance_tickets;
CREATE TRIGGER update_maintenance_tickets_updated_at
  BEFORE UPDATE ON maintenance_tickets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_vendors_updated_at ON vendors;
CREATE TRIGGER update_vendors_updated_at
  BEFORE UPDATE ON vendors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =========================================================================
-- 19. Idempotent Row Level Security Policies
-- =========================================================================

-- Profile Policies
DROP POLICY IF EXISTS "Public profiles are viewable by authenticated users" ON profiles;
CREATE POLICY "Public profiles are viewable by authenticated users"
  ON profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Org Settings Policies
DROP POLICY IF EXISTS "Org settings viewable by everyone" ON org_settings;
CREATE POLICY "Org settings viewable by everyone"
  ON org_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Only Admins can update Org Settings" ON org_settings;
CREATE POLICY "Only Admins can update Org Settings"
  ON org_settings FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator')
    )
  );

-- Properties Policies
DROP POLICY IF EXISTS "Properties are viewable by authenticated users" ON properties;
CREATE POLICY "Properties are viewable by authenticated users"
  ON properties FOR SELECT USING (true);

DROP POLICY IF EXISTS "Properties are editable by managers" ON properties;
CREATE POLICY "Properties are editable by managers"
  ON properties FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

-- Buildings Policies
DROP POLICY IF EXISTS "Buildings viewable by everyone" ON buildings;
CREATE POLICY "Buildings viewable by everyone"
  ON buildings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Buildings editable by managers" ON buildings;
CREATE POLICY "Buildings editable by managers"
  ON buildings FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

-- Units Policies
DROP POLICY IF EXISTS "Units viewable by everyone" ON units;
CREATE POLICY "Units viewable by everyone"
  ON units FOR SELECT USING (true);

DROP POLICY IF EXISTS "Units editable by managers" ON units;
CREATE POLICY "Units editable by managers"
  ON units FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

-- Tenants Policies
DROP POLICY IF EXISTS "Staff can view all tenant records" ON tenants;
CREATE POLICY "Staff can view all tenant records"
  ON tenants FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

DROP POLICY IF EXISTS "Tenants can view their own record" ON tenants;
CREATE POLICY "Tenants can view their own record"
  ON tenants FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = tenants.id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Staff can edit tenant records" ON tenants;
CREATE POLICY "Staff can edit tenant records"
  ON tenants FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );

-- Leases Policies
DROP POLICY IF EXISTS "Staff can view/manage all leases" ON leases;
CREATE POLICY "Staff can view/manage all leases"
  ON leases FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

DROP POLICY IF EXISTS "Tenants can view their own leases" ON leases;
CREATE POLICY "Tenants can view their own leases"
  ON leases FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = leases.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Invoices Policies
DROP POLICY IF EXISTS "Staff can manage all invoices" ON invoices;
CREATE POLICY "Staff can manage all invoices"
  ON invoices FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

DROP POLICY IF EXISTS "Tenants can view their own invoices" ON invoices;
CREATE POLICY "Tenants can view their own invoices"
  ON invoices FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = invoices.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Payments Policies
DROP POLICY IF EXISTS "Staff can manage all payments" ON payments;
CREATE POLICY "Staff can manage all payments"
  ON payments FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

DROP POLICY IF EXISTS "Tenants can view their own payments" ON payments;
CREATE POLICY "Tenants can view their own payments"
  ON payments FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = payments.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Maintenance Ticket Policies
DROP POLICY IF EXISTS "Staff can manage all maintenance tickets" ON maintenance_tickets;
CREATE POLICY "Staff can manage all maintenance tickets"
  ON maintenance_tickets FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

DROP POLICY IF EXISTS "Tenants can view/create their own tickets" ON maintenance_tickets;
CREATE POLICY "Tenants can view/create their own tickets"
  ON maintenance_tickets FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = maintenance_tickets.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Audit Logs Policies
DROP POLICY IF EXISTS "Auditors can select audit logs" ON audit_logs;
CREATE POLICY "Auditors can select audit logs"
  ON audit_logs FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Read Only Auditor')
    )
  );

DROP POLICY IF EXISTS "System can insert audit logs" ON audit_logs;
CREATE POLICY "System can insert audit logs"
  ON audit_logs FOR INSERT WITH CHECK (true);

-- Companies Policies
DROP POLICY IF EXISTS "Companies are viewable by authenticated users" ON companies;
CREATE POLICY "Companies are viewable by authenticated users"
  ON companies FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Companies are editable by Super Admins" ON companies;
CREATE POLICY "Companies are editable by Super Admins"
  ON companies FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'Super Admin'
    )
  );

-- Users Policies
DROP POLICY IF EXISTS "Users are viewable by authenticated users" ON users;
CREATE POLICY "Users are viewable by authenticated users"
  ON users FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Users are editable by Super Admins" ON users;
CREATE POLICY "Users are editable by Super Admins"
  ON users FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role = 'Super Admin'
    )
  );

-- Maintenance Requests Policies
DROP POLICY IF EXISTS "Staff can manage all maintenance requests" ON maintenance_requests;
CREATE POLICY "Staff can manage all maintenance requests"
  ON maintenance_requests FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role NOT IN ('Tenant Portal User')
    )
  );

DROP POLICY IF EXISTS "Tenants can manage their own maintenance requests" ON maintenance_requests;
CREATE POLICY "Tenants can manage their own maintenance requests"
  ON maintenance_requests FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_user_mapping
      WHERE tenant_user_mapping.tenant_id = maintenance_requests.tenant_id
      AND tenant_user_mapping.user_id = auth.uid()
    )
  );

-- Documents Policies
DROP POLICY IF EXISTS "Documents are viewable by authenticated users" ON documents;
CREATE POLICY "Documents are viewable by authenticated users"
  ON documents FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Documents are manageable by managers" ON documents;
CREATE POLICY "Documents are manageable by managers"
  ON documents FOR ALL USING (
    EXISTS (
      SELECT 1 FROM profiles 
      WHERE profiles.id = auth.uid() 
      AND profiles.role IN ('Super Admin', 'Property Administrator', 'Rental Manager')
    )
  );
