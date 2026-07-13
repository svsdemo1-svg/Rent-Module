/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole =
  | 'Super Admin'
  | 'Property Administrator'
  | 'Rental Manager'
  | 'Finance Manager'
  | 'Accountant'
  | 'Office Staff'
  | 'Maintenance Team'
  | 'Tenant Portal User'
  | 'Read Only Auditor'
  | 'Company Admin'
  | 'Property Manager'
  | 'Maintenance Staff'
  | 'Tenant'
  | 'Owner'
  | 'Vendor';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  phone?: string;
  branch?: string;
}

export type PropertyType = 'Commercial Complex' | 'IT Park' | 'Logistics Hub' | 'Shopping Mall' | 'Mixed Use';

export interface Property {
  id: string;
  name: string;
  code: string;
  type: PropertyType;
  location: string;
  googleMapsUrl: string;
  address: string;
  image: string;
  documents: PropertyDocument[];
  ownerName: string;
  ownerContact: string;
  status: 'Active' | 'Under Review' | 'Maintenance';
  propertyValue: number;
  insurancePolicyNumber: string;
  insuranceValue: number;
  insuranceExpiry: string;
  taxNumber: string;
  annualTax: number;
  utilities: string[];
  amenities: string[];
  parkingSpaces: number;
  securityAgency: string;
  managerName: string;
  notes: string;
}

export interface PropertyDocument {
  id: string;
  name: string;
  type: 'Insurance' | 'Tax Receipt' | 'NOC' | 'Title Deed' | 'Blueprint' | 'Other';
  fileSize: string;
  uploadedAt: string;
  url: string;
}

export interface Building {
  id: string;
  propertyId: string;
  name: string;
  code: string;
  floorsCount: number;
  wings: string[];
  blocks: string[];
}

export type UnitType =
  | 'Shop'
  | 'Office Space'
  | 'Commercial Unit'
  | 'Warehouse'
  | 'Godown'
  | 'Conference Hall'
  | 'Open Space'
  | 'Parking Slot'
  | 'Storage Unit';

export interface RentableUnit {
  id: string;
  propertyId: string;
  buildingId: string;
  unitNumber: string;
  floor: number;
  wing?: string;
  block?: string;
  type: UnitType;
  areaSqFt: number;
  baseRent: number;
  securityDeposit: number;
  gstRate: number; // e.g. 18 for 18%
  maintenanceCharges: number;
  utilityChargesEstimate: number;
  availabilityStatus: 'Vacant' | 'Occupied' | 'Reserved' | 'Under Maintenance';
  photo: string;
  floorPlanUrl?: string;
  amenities: string[];
  electricityMeterNumber: string;
  waterMeterNumber: string;
  electricityReading?: number;
  waterReading?: number;
  qrCodeUrl: string;
}

export interface Tenant {
  id: string;
  photoUrl?: string;
  companyName: string;
  businessName: string;
  contactPerson: string;
  email: string;
  phone: string;
  pan: string;
  gstin: string;
  aadhar?: string;
  passport?: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  nomineeName?: string;
  nomineeRelationship?: string;
  kycStatus: 'Verified' | 'Pending' | 'Rejected';
  policeVerificationStatus: 'Completed' | 'Pending' | 'Not Required';
  additionalContacts: { name: string; role: string; phone: string; email: string }[];
  previousRentalHistory?: string;
}

export interface LeaseAgreement {
  id: string;
  leaseNumber: string;
  propertyId: string;
  buildingId: string;
  unitId: string;
  tenantId: string;
  startDate: string;
  endDate: string;
  rentAmount: number;
  securityDeposit: number;
  escalationPercentage: number; // e.g. 10 for 10%
  escalationIntervalYears: number; // e.g. 1
  lockInPeriodMonths: number;
  noticePeriodMonths: number;
  renewalTerms: string;
  rentRevisionSchedule: { date: string; amount: number }[];
  status: 'Active' | 'Draft' | 'Expired' | 'Terminated' | 'Pending Signature';
  documentUrl?: string;
  signatureDate?: string;
  signatureSvg?: string; // Digital signature representation
  moveInChecklist: { task: string; completed: boolean }[];
  moveOutChecklist: { task: string; completed: boolean }[];
  billingFrequency?: 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Annual'; // Enterprise billing frequency config
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  leaseId: string;
  tenantId: string;
  propertyId: string;
  unitId: string;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  issueDate: string;
  dueDate: string;
  baseRent: number;
  gstAmount: number;
  maintenanceCharges: number;
  electricityCharges: number;
  waterCharges: number;
  parkingCharges: number;
  penaltyCharges: number;
  discountAmount: number;
  lateFee: number;
  totalAmount: number;
  status: 'Draft' | 'Generated' | 'Approved' | 'Sent' | 'Partially Paid' | 'Paid' | 'Overdue' | 'Cancelled' | 'Unpaid';
  paymentHistory: { paymentId: string; amount: number; date: string }[];
  lateFeeRules?: string;
  notes?: string;
  qrCodeUrl?: string;
  paymentLink?: string;
  statusHistory?: { status: string; date: string; updatedBy: string; notes?: string }[];
}

export type PaymentMethod = 'Cash' | 'Cheque' | 'Bank Transfer' | 'UPI' | 'NEFT' | 'RTGS';

export interface Payment {
  id: string;
  receiptNumber: string;
  invoiceId: string;
  tenantId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  transactionReference: string; // Cheque number or Bank Txn ID
  status: 'Cleared' | 'Pending' | 'Bounced';
  receivedBy: string;
  notes?: string;
}

export interface DepositLedger {
  id: string;
  leaseId: string;
  tenantId: string;
  amountCollected: number;
  collectedDate: string;
  status: 'Held' | 'Refunded' | 'Partially Refunded' | 'Adjusted';
  refundedAmount?: number;
  refundedDate?: string;
  deductions: { reason: string; amount: number; date: string }[];
  notes?: string;
}

export interface MaintenanceTicket {
  id: string;
  ticketNumber: string;
  propertyId: string;
  unitId: string;
  tenantId?: string; // Empty if raised by staff
  category: 'Plumbing' | 'Electrical' | 'HVAC' | 'Elevator' | 'Structural' | 'Janitorial' | 'Security' | 'Other';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  subject: string;
  description: string;
  reportedBy: string;
  reportedAt: string;
  assignedStaffId?: string;
  assignedStaffName?: string;
  status: 'Open' | 'Assigned' | 'Work Started' | 'Completed' | 'Tenant Feedback' | 'Closed' | 'In Progress' | 'On Hold' | 'Resolved';
  photos: string[];
  estimatedCost: number;
  actualCost?: number;
  vendorName?: string;
  vendorPhone?: string;
  completionDate?: string;
  tenantFeedbackRating?: number; // 1-5
  tenantFeedbackComments?: string;
}

export interface Vendor {
  id: string;
  name: string;
  category: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  rating: number;
  pan?: string;
  gstin?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'Rent Due' | 'Lease Expiry' | 'Deposit Refund' | 'Insurance Renewal' | 'Tax Payment' | 'Maintenance' | 'System';
  timestamp: string;
  isRead: boolean;
  actionUrl?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string; // e.g. "Create Lease", "Update Property"
  module: 'Properties' | 'Units' | 'Tenants' | 'Leases' | 'Billing' | 'Maintenance' | 'Settings';
  timestamp: string;
  details: string;
  oldValue?: string;
  newValue?: string;
}

export interface OrgSettings {
  orgName: string;
  gstin: string;
  pan: string;
  currency: string;
  taxRatePercent: number;
  paymentTermsDays: number;
  emailTemplateRentDue: string;
  smsTemplateRentDue: string;
  whatsappTemplateRentDue: string;
  logoUrl?: string;
}
