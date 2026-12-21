export type UserRole = 'customer' | 'dealer' | 'company';

export type ComplaintStatus = 'New' | 'In Review' | 'In Progress' | 'Resolved' | 'Closed';

export type EscalationStatus = 'not_escalated' | 'escalated';

export const ESCALATION_REASONS = [
  'Requires engineering / factory support',
  'Spare part unavailable / backordered',
  'Warranty / policy approval required',
  'Recurring unresolved defect',
  'Safety or high-voltage battery concern',
  'Other',
] as const;

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'New',
  'In Review',
  'In Progress',
  'Resolved',
  'Closed',
];

export type ComplaintPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export const COMPLAINT_PRIORITIES: ComplaintPriority[] = ['Low', 'Medium', 'High', 'Critical'];

export const VEHICLE_BRANDS = ['Tata', 'MG', 'Other'] as const;
export type VehicleBrand = (typeof VEHICLE_BRANDS)[number];

export const CUSTOMER_COMPLAINT_CATEGORIES = [
  'Battery',
  'Charging',
  'Motor',
  'Software',
  'Display',
  'AC',
  'Other',
] as const;

export const DEALER_COMPLAINT_CATEGORIES = [
  'Spare Parts Supply',
  'Warranty Claim',
  'Diagnostic Tooling',
  'Technical Escalation',
  'Billing & Settlement',
  'Software / Firmware',
  'Other',
] as const;

export interface UserProfile {
  uid: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  customerId?: string;
  dealerId?: string;
  dealershipName?: string;
  companyId?: string;
  department?: string;
  city?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Vehicle {
  id: string;
  vehicleId: string;
  customerUid: string;
  customerId: string;
  brand?: VehicleBrand | string;
  dealerId: string;
  dealerName?: string;
  model: string;
  variant?: string;
  registrationNumber: string;
  vin?: string;
  purchaseDate?: string;
  warrantyStatus?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface StatusHistoryEntry {
  status: ComplaintStatus;
  updatedByUid: string;
  updatedByName: string;
  updatedByRole: UserRole;
  note: string;
  timestamp: string;
}

export interface CustomerComplaint {
  id: string;
  complaintId: string;
  customerUid: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  dealerId: string;
  dealerName: string;
  vehicleId: string;
  vehicleBrand?: string;
  vehicleModel: string;
  registrationNumber: string;
  category: string;
  title: string;
  description: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  escalationStatus: EscalationStatus;
  escalationReason?: string;
  escalationNotes?: string;
  escalatedBy?: string;
  escalatedByName?: string;
  escalatedAt?: string;
  statusHistory: StatusHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface DealerComplaint {
  id: string;
  complaintId: string;
  dealerUid: string;
  dealerId: string;
  dealerName: string;
  dealerEmail: string;
  category: string;
  title: string;
  description: string;
  relatedVehicleModel?: string;
  relatedCustomerComplaintId?: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  statusHistory: StatusHistoryEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ComplaintResponse {
  id: string;
  responseId: string;
  complaintType: 'customer' | 'dealer';
  complaintDocId: string;
  complaintId: string;
  customerUid?: string;
  dealerId: string;
  dealerUid?: string;
  authorUid: string;
  authorName: string;
  authorRole: UserRole;
  senderId: string;
  senderRole: UserRole;
  message: string;
  createdAt?: string;
}

export function isPendingStatus(status: ComplaintStatus): boolean {
  return status === 'New' || status === 'In Review' || status === 'In Progress';
}

export function isResolvedStatus(status: ComplaintStatus): boolean {
  return status === 'Resolved' || status === 'Closed';
}
