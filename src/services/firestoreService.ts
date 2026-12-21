import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';

import { db } from '../../config/firebase';
import type {
  ComplaintPriority,
  ComplaintResponse,
  ComplaintStatus,
  CustomerComplaint,
  DealerComplaint,
  EscalationStatus,
  StatusHistoryEntry,
  UserProfile,
  UserRole,
  Vehicle,
} from '@/types/models';
import {
  generateComplaintId,
  generateDealerComplaintId,
  generateResponseId,
  generateVehicleId,
  getFirebaseErrorMessage,
  toIsoString,
} from '@/utils/idGenerator';

const USERS_COL = 'users';
const VEHICLES_COL = 'vehicles';
const COMPLAINTS_COL = 'complaints';
const DEALER_COMPLAINTS_COL = 'dealerComplaints';
const RESPONSES_COL = 'responses';

function sortByCreatedDesc<T extends { createdAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tB - tA;
  });
}

function mapUser(data: Record<string, unknown>, id: string): UserProfile {
  return {
    uid: String(data.uid ?? id),
    role: (data.role as UserRole) ?? 'customer',
    fullName: String(data.fullName ?? data.name ?? ''),
    email: String(data.email ?? ''),
    phone: String(data.phone ?? ''),
    customerId: data.customerId ? String(data.customerId) : undefined,
    dealerId: data.dealerId ? String(data.dealerId) : undefined,
    dealershipName: data.dealershipName ? String(data.dealershipName) : undefined,
    companyId: data.companyId ? String(data.companyId) : undefined,
    department: data.department ? String(data.department) : undefined,
    city: data.city ? String(data.city) : undefined,
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

function mapVehicle(data: Record<string, unknown>, id: string): Vehicle {
  return {
    id,
    vehicleId: String(data.vehicleId ?? id),
    customerUid: String(data.customerUid ?? ''),
    customerId: String(data.customerId ?? ''),
    brand: data.brand ? String(data.brand) : undefined,
    dealerId: String(data.dealerId ?? ''),
    dealerName: data.dealerName ? String(data.dealerName) : undefined,
    model: String(data.model ?? ''),
    variant: data.variant ? String(data.variant) : undefined,
    registrationNumber: String(data.registrationNumber ?? ''),
    vin: data.vin ? String(data.vin) : undefined,
    purchaseDate: data.purchaseDate ? String(data.purchaseDate) : undefined,
    warrantyStatus: data.warrantyStatus ? String(data.warrantyStatus) : undefined,
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

function mapCustomerComplaint(data: Record<string, unknown>, id: string): CustomerComplaint {
  const rawHistory = Array.isArray(data.statusHistory) ? data.statusHistory : [];
  const statusHistory: StatusHistoryEntry[] = rawHistory.map((item: Record<string, unknown>) => ({
    status: (item.status as ComplaintStatus) ?? 'New',
    updatedByUid: String(item.updatedByUid ?? ''),
    updatedByName: String(item.updatedByName ?? 'System'),
    updatedByRole: (item.updatedByRole as UserRole) ?? 'customer',
    note: String(item.note ?? ''),
    timestamp: toIsoString(item.timestamp),
  }));

  return {
    id,
    complaintId: String(data.complaintId ?? id),
    customerUid: String(data.customerUid ?? ''),
    customerId: String(data.customerId ?? ''),
    customerName: String(data.customerName ?? ''),
    customerEmail: String(data.customerEmail ?? ''),
    customerPhone: String(data.customerPhone ?? ''),
    dealerId: String(data.dealerId ?? ''),
    dealerName: String(data.dealerName ?? ''),
    vehicleId: String(data.vehicleId ?? ''),
    vehicleBrand: data.vehicleBrand ? String(data.vehicleBrand) : undefined,
    vehicleModel: String(data.vehicleModel ?? ''),
    registrationNumber: String(data.registrationNumber ?? ''),
    category: String(data.category ?? 'Other'),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    priority: (data.priority as ComplaintPriority) ?? 'Medium',
    status: (data.status as ComplaintStatus) ?? 'New',
    escalationStatus:
      data.escalationStatus === 'escalated' ? 'escalated' : 'not_escalated',
    escalationReason: data.escalationReason ? String(data.escalationReason) : undefined,
    escalationNotes: data.escalationNotes ? String(data.escalationNotes) : undefined,
    escalatedBy: data.escalatedBy ? String(data.escalatedBy) : undefined,
    escalatedByName: data.escalatedByName ? String(data.escalatedByName) : undefined,
    escalatedAt: data.escalatedAt ? toIsoString(data.escalatedAt) : undefined,
    statusHistory,
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

function mapDealerComplaint(data: Record<string, unknown>, id: string): DealerComplaint {
  const rawHistory = Array.isArray(data.statusHistory) ? data.statusHistory : [];
  const statusHistory: StatusHistoryEntry[] = rawHistory.map((item: Record<string, unknown>) => ({
    status: (item.status as ComplaintStatus) ?? 'New',
    updatedByUid: String(item.updatedByUid ?? ''),
    updatedByName: String(item.updatedByName ?? 'System'),
    updatedByRole: (item.updatedByRole as UserRole) ?? 'dealer',
    note: String(item.note ?? ''),
    timestamp: toIsoString(item.timestamp),
  }));

  return {
    id,
    complaintId: String(data.complaintId ?? id),
    dealerUid: String(data.dealerUid ?? ''),
    dealerId: String(data.dealerId ?? ''),
    dealerName: String(data.dealerName ?? ''),
    dealerEmail: String(data.dealerEmail ?? ''),
    category: String(data.category ?? 'Other'),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    relatedVehicleModel: data.relatedVehicleModel ? String(data.relatedVehicleModel) : undefined,
    relatedCustomerComplaintId: data.relatedCustomerComplaintId
      ? String(data.relatedCustomerComplaintId)
      : undefined,
    priority: (data.priority as ComplaintPriority) ?? 'Medium',
    status: (data.status as ComplaintStatus) ?? 'New',
    statusHistory,
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
    updatedAt: data.updatedAt ? toIsoString(data.updatedAt) : undefined,
  };
}

function mapResponse(data: Record<string, unknown>, id: string): ComplaintResponse {
  const authorUid = String(data.authorUid ?? data.senderId ?? '');
  const authorRole = ((data.authorRole ?? data.senderRole) as UserRole) ?? 'customer';
  return {
    id,
    responseId: String(data.responseId ?? id),
    complaintType: data.complaintType === 'dealer' ? 'dealer' : 'customer',
    complaintDocId: String(data.complaintDocId ?? ''),
    complaintId: String(data.complaintId ?? ''),
    customerUid: data.customerUid ? String(data.customerUid) : undefined,
    dealerId: String(data.dealerId ?? ''),
    dealerUid: data.dealerUid ? String(data.dealerUid) : undefined,
    authorUid,
    authorName: String(data.authorName ?? ''),
    authorRole,
    senderId: String(data.senderId ?? authorUid),
    senderRole: (data.senderRole as UserRole) ?? authorRole,
    message: String(data.message ?? ''),
    createdAt: data.createdAt ? toIsoString(data.createdAt) : undefined,
  };
}

// ─── Users ───────────────────────────────────────────────────────────────────

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, USERS_COL, uid));
  if (!snap.exists()) return null;
  return mapUser(snap.data() as Record<string, unknown>, snap.id);
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'city' | 'dealershipName'>>
): Promise<void> {
  await updateDoc(doc(db, USERS_COL, uid), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function fetchDealers(): Promise<UserProfile[]> {
  const q = query(collection(db, USERS_COL), where('role', '==', 'dealer'));
  const snap = await getDocs(q);
  return snap.docs.map((d) => mapUser(d.data() as Record<string, unknown>, d.id));
}

export async function fetchAllUsers(): Promise<UserProfile[]> {
  const snap = await getDocs(collection(db, USERS_COL));
  return sortByCreatedDesc(
    snap.docs.map((d) => mapUser(d.data() as Record<string, unknown>, d.id))
  );
}

// ─── Vehicles (Doc ID = vehicleId, e.g. VEH-XXXXXXX) ────────────────────────

export async function fetchCustomerVehicles(customerUid: string): Promise<Vehicle[]> {
  const q = query(collection(db, VEHICLES_COL), where('customerUid', '==', customerUid));
  const snap = await getDocs(q);
  return sortByCreatedDesc(snap.docs.map((d) => mapVehicle(d.data() as Record<string, unknown>, d.id)));
}

export async function createVehicle(input: {
  customerUid: string;
  customerId: string;
  brand: string;
  dealerId?: string;
  dealerName: string;
  model: string;
  variant?: string;
  registrationNumber: string;
  vin?: string;
  purchaseDate?: string;
}): Promise<Vehicle> {
  const normalizedReg = input.registrationNumber.trim().toUpperCase();
  const existingVehicles = await fetchCustomerVehicles(input.customerUid);
  if (
    existingVehicles.some(
      (v) => v.registrationNumber.trim().toUpperCase() === normalizedReg
    )
  ) {
    throw new Error(
      `A vehicle with registration number "${normalizedReg}" is already registered to your account.`
    );
  }

  const vehicleId = generateVehicleId();
  const payload = {
    vehicleId,
    customerUid: input.customerUid,
    customerId: input.customerId,
    brand: input.brand.trim(),
    dealerId: input.dealerId?.trim().toUpperCase() || '',
    dealerName: input.dealerName.trim(),
    model: input.model.trim(),
    variant: input.variant?.trim() || '',
    registrationNumber: normalizedReg,
    vin: input.vin?.trim().toUpperCase() || '',
    purchaseDate: input.purchaseDate?.trim() || '',
    warrantyStatus: 'Active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, VEHICLES_COL, vehicleId), payload);
  const nowIso = new Date().toISOString();
  return {
    ...payload,
    id: vehicleId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

// ─── Customer Complaints (Doc ID = complaintId, e.g. CMP-XXXXXXX) ───────────

export async function createCustomerComplaint(input: {
  customer: UserProfile;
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
}): Promise<string> {
  // Prevent duplicate active complaints for the same vehicle + category + description
  const existingComplaints = await fetchCustomerComplaints(input.customer.uid);
  const normalizedDesc = input.description.trim().toLowerCase();
  const isDuplicate = existingComplaints.some(
    (c) =>
      c.vehicleId === input.vehicleId &&
      c.category === input.category &&
      c.status !== 'Resolved' &&
      c.status !== 'Closed' &&
      c.description.trim().toLowerCase() === normalizedDesc
  );
  if (isDuplicate) {
    throw new Error(
      'Duplicate complaint detected: an active complaint for this vehicle and category with the same description already exists.'
    );
  }

  const complaintId = generateComplaintId();
  const nowIso = new Date().toISOString();
  const initialHistory: StatusHistoryEntry = {
    status: 'New',
    updatedByUid: input.customer.uid,
    updatedByName: input.customer.fullName,
    updatedByRole: 'customer',
    note: 'Complaint submitted by customer.',
    timestamp: nowIso,
  };

  await setDoc(doc(db, COMPLAINTS_COL, complaintId), {
    complaintId,
    customerUid: input.customer.uid,
    customerId: input.customer.customerId ?? '',
    customerName: input.customer.fullName,
    customerEmail: input.customer.email,
    customerPhone: input.customer.phone,
    dealerId: input.dealerId.trim().toUpperCase(),
    dealerName: input.dealerName.trim(),
    vehicleId: input.vehicleId,
    vehicleBrand: input.vehicleBrand?.trim() || '',
    vehicleModel: input.vehicleModel.trim(),
    registrationNumber: input.registrationNumber.trim().toUpperCase(),
    category: input.category,
    title: input.title.trim(),
    description: input.description.trim(),
    priority: input.priority,
    status: 'New',
    escalationStatus: 'not_escalated' as EscalationStatus,
    escalationReason: '',
    escalationNotes: '',
    escalatedBy: '',
    escalatedByName: '',
    escalatedAt: null,
    statusHistory: [initialHistory],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return complaintId;
}

export async function fetchCustomerComplaints(customerUid: string): Promise<CustomerComplaint[]> {
  const q = query(collection(db, COMPLAINTS_COL), where('customerUid', '==', customerUid));
  const snap = await getDocs(q);
  return sortByCreatedDesc(
    snap.docs.map((d) => mapCustomerComplaint(d.data() as Record<string, unknown>, d.id))
  );
}

export async function fetchDealerAssignedComplaints(dealerId: string): Promise<CustomerComplaint[]> {
  const q = query(collection(db, COMPLAINTS_COL), where('dealerId', '==', dealerId));
  const snap = await getDocs(q);
  return sortByCreatedDesc(
    snap.docs.map((d) => mapCustomerComplaint(d.data() as Record<string, unknown>, d.id))
  );
}

export async function fetchAllCustomerComplaints(): Promise<CustomerComplaint[]> {
  const snap = await getDocs(collection(db, COMPLAINTS_COL));
  return sortByCreatedDesc(
    snap.docs.map((d) => mapCustomerComplaint(d.data() as Record<string, unknown>, d.id))
  );
}

export async function updateCustomerComplaintStatus(input: {
  complaintDocId: string;
  newStatus: ComplaintStatus;
  updatedBy: UserProfile;
  note?: string;
}): Promise<StatusHistoryEntry> {
  const entry: StatusHistoryEntry = {
    status: input.newStatus,
    updatedByUid: input.updatedBy.uid,
    updatedByName: input.updatedBy.dealershipName || input.updatedBy.fullName,
    updatedByRole: input.updatedBy.role,
    note: input.note?.trim() || `Status updated to ${input.newStatus}.`,
    timestamp: new Date().toISOString(),
  };

  await updateDoc(doc(db, COMPLAINTS_COL, input.complaintDocId), {
    status: input.newStatus,
    statusHistory: arrayUnion(entry),
    updatedAt: serverTimestamp(),
  });

  return entry;
}

/**
 * Dealer-only escalation: forwards an unresolved customer complaint to Company Admin
 * by updating the ORIGINAL complaint document in place (no duplicate docs created).
 * Preserves all existing complaint fields and response history.
 */
export async function escalateComplaintToCompany(input: {
  complaintDocId: string;
  dealer: UserProfile;
  reason: string;
  notes: string;
}): Promise<StatusHistoryEntry> {
  const cleanReason = input.reason.trim();
  const cleanNotes = input.notes.trim();
  const dealerDisplayName = input.dealer.dealershipName || input.dealer.fullName;

  const entry: StatusHistoryEntry = {
    status: 'In Review',
    updatedByUid: input.dealer.uid,
    updatedByName: dealerDisplayName,
    updatedByRole: 'dealer',
    note: `Escalated to Company Admin. Reason: ${cleanReason}. Findings: ${cleanNotes}`,
    timestamp: new Date().toISOString(),
  };

  await updateDoc(doc(db, COMPLAINTS_COL, input.complaintDocId), {
    escalationStatus: 'escalated',
    escalationReason: cleanReason,
    escalationNotes: cleanNotes,
    escalatedBy: input.dealer.uid,
    escalatedByName: dealerDisplayName,
    escalatedAt: serverTimestamp(),
    status: 'In Review',
    statusHistory: arrayUnion(entry),
    updatedAt: serverTimestamp(),
  });

  return entry;
}

export async function fetchEscalatedCustomerComplaints(): Promise<CustomerComplaint[]> {
  const q = query(
    collection(db, COMPLAINTS_COL),
    where('escalationStatus', '==', 'escalated')
  );
  const snap = await getDocs(q);
  return sortByCreatedDesc(
    snap.docs.map((d) => mapCustomerComplaint(d.data() as Record<string, unknown>, d.id))
  );
}

export function subscribeEscalatedCustomerComplaints(
  onData: (items: CustomerComplaint[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  const q = query(
    collection(db, COMPLAINTS_COL),
    where('escalationStatus', '==', 'escalated')
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedDesc(
          snap.docs.map((d) => mapCustomerComplaint(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

// ─── Dealer Complaints (Doc ID = complaintId, e.g. DCL-XXXXXXX) ─────────────

export async function createDealerComplaint(input: {
  dealer: UserProfile;
  category: string;
  title: string;
  description: string;
  relatedVehicleModel?: string;
  relatedCustomerComplaintId?: string;
  priority: ComplaintPriority;
}): Promise<string> {
  // Prevent duplicate active dealer-to-company escalations
  if (input.dealer.dealerId) {
    const existing = await fetchDealerCompanyComplaints(input.dealer.dealerId);
    const normTitle = input.title.trim().toLowerCase();
    const isDuplicate = existing.some(
      (c) =>
        c.category === input.category &&
        c.status !== 'Resolved' &&
        c.status !== 'Closed' &&
        c.title.trim().toLowerCase() === normTitle
    );
    if (isDuplicate) {
      throw new Error(
        'Duplicate escalation detected: an open company complaint with this category and subject already exists.'
      );
    }
  }

  const complaintId = generateDealerComplaintId();
  const initialHistory: StatusHistoryEntry = {
    status: 'New',
    updatedByUid: input.dealer.uid,
    updatedByName: input.dealer.dealershipName || input.dealer.fullName,
    updatedByRole: 'dealer',
    note: 'Escalation raised by dealership to company.',
    timestamp: new Date().toISOString(),
  };

  await setDoc(doc(db, DEALER_COMPLAINTS_COL, complaintId), {
    complaintId,
    dealerUid: input.dealer.uid,
    dealerId: input.dealer.dealerId ?? '',
    dealerName: input.dealer.dealershipName || input.dealer.fullName,
    dealerEmail: input.dealer.email,
    category: input.category,
    title: input.title.trim(),
    description: input.description.trim(),
    relatedVehicleModel: input.relatedVehicleModel?.trim() || '',
    relatedCustomerComplaintId: input.relatedCustomerComplaintId?.trim().toUpperCase() || '',
    priority: input.priority,
    status: 'New',
    statusHistory: [initialHistory],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return complaintId;
}

export async function fetchDealerCompanyComplaints(dealerId: string): Promise<DealerComplaint[]> {
  const q = query(collection(db, DEALER_COMPLAINTS_COL), where('dealerId', '==', dealerId));
  const snap = await getDocs(q);
  return sortByCreatedDesc(
    snap.docs.map((d) => mapDealerComplaint(d.data() as Record<string, unknown>, d.id))
  );
}

export async function fetchAllDealerComplaints(): Promise<DealerComplaint[]> {
  const snap = await getDocs(collection(db, DEALER_COMPLAINTS_COL));
  return sortByCreatedDesc(
    snap.docs.map((d) => mapDealerComplaint(d.data() as Record<string, unknown>, d.id))
  );
}

export async function updateDealerComplaintStatus(input: {
  complaintDocId: string;
  newStatus: ComplaintStatus;
  updatedBy: UserProfile;
  note?: string;
}): Promise<StatusHistoryEntry> {
  const entry: StatusHistoryEntry = {
    status: input.newStatus,
    updatedByUid: input.updatedBy.uid,
    updatedByName: input.updatedBy.fullName,
    updatedByRole: input.updatedBy.role,
    note: input.note?.trim() || `Status updated to ${input.newStatus}.`,
    timestamp: new Date().toISOString(),
  };

  await updateDoc(doc(db, DEALER_COMPLAINTS_COL, input.complaintDocId), {
    status: input.newStatus,
    statusHistory: arrayUnion(entry),
    updatedAt: serverTimestamp(),
  });

  return entry;
}

// ─── Responses (Doc ID = responseId, e.g. RSP-XXXXXXX) ───────────────────────

export async function fetchComplaintResponses(
  complaintDocId: string
): Promise<ComplaintResponse[]> {
  const q = query(collection(db, RESPONSES_COL), where('complaintDocId', '==', complaintDocId));
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => mapResponse(d.data() as Record<string, unknown>, d.id));
  return items.sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tA - tB;
  });
}

/**
 * Fetches all customer-complaint responses belonging to a single customer.
 * Single-field `where` avoids requiring a composite Firestore index;
 * strictly filters to `complaintType === 'customer'` on the client and
 * is enforced server-side by Firestore Security Rules.
 */
export async function fetchCustomerAllResponses(
  customerUid: string
): Promise<ComplaintResponse[]> {
  const q = query(collection(db, RESPONSES_COL), where('customerUid', '==', customerUid));
  const snap = await getDocs(q);
  const items = snap.docs
    .map((d) => mapResponse(d.data() as Record<string, unknown>, d.id))
    .filter((r) => r.complaintType === 'customer');
  return items.sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tA - tB;
  });
}

export async function fetchDealerAllResponses(
  dealerId: string
): Promise<ComplaintResponse[]> {
  const q = query(collection(db, RESPONSES_COL), where('dealerId', '==', dealerId));
  const snap = await getDocs(q);
  const items = snap.docs.map((d) => mapResponse(d.data() as Record<string, unknown>, d.id));
  return items.sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tA - tB;
  });
}

export async function fetchDealerResponsesForComplaint(
  dealerId: string,
  complaintDocId: string
): Promise<ComplaintResponse[]> {
  const all = await fetchDealerAllResponses(dealerId);
  return all.filter((r) => r.complaintDocId === complaintDocId);
}

export async function addComplaintResponse(input: {
  complaintType: 'customer' | 'dealer';
  complaintDocId: string;
  complaintId: string;
  customerUid?: string;
  dealerId: string;
  dealerUid?: string;
  author: UserProfile;
  message: string;
}): Promise<ComplaintResponse> {
  const responseId = generateResponseId();
  const payload = {
    responseId,
    complaintType: input.complaintType,
    complaintDocId: input.complaintDocId,
    complaintId: input.complaintId,
    customerUid: input.complaintType === 'dealer' ? '' : (input.customerUid ?? ''),
    dealerId: input.dealerId,
    dealerUid: input.dealerUid ?? '',
    authorUid: input.author.uid,
    authorName: input.author.dealershipName || input.author.fullName,
    authorRole: input.author.role,
    senderId: input.author.uid,
    senderRole: input.author.role,
    message: input.message.trim(),
    createdAt: serverTimestamp(),
  };

  await setDoc(doc(db, RESPONSES_COL, responseId), payload);
  return {
    ...payload,
    id: responseId,
    createdAt: new Date().toISOString(),
  };
}

// ─── Real-Time Subscriptions (onSnapshot, zero composite indexes) ────────────

function sortByCreatedAsc<T extends { createdAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tA - tB;
  });
}

export function subscribeCustomerComplaints(
  customerUid: string,
  onData: (items: CustomerComplaint[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  const q = query(collection(db, COMPLAINTS_COL), where('customerUid', '==', customerUid));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedDesc(
          snap.docs.map((d) => mapCustomerComplaint(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeCustomerVehicles(
  customerUid: string,
  onData: (items: Vehicle[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  const q = query(collection(db, VEHICLES_COL), where('customerUid', '==', customerUid));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedDesc(snap.docs.map((d) => mapVehicle(d.data() as Record<string, unknown>, d.id)))
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeCustomerResponses(
  customerUid: string,
  onData: (items: ComplaintResponse[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  const q = query(collection(db, RESPONSES_COL), where('customerUid', '==', customerUid));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedAsc(
          snap.docs
            .map((d) => mapResponse(d.data() as Record<string, unknown>, d.id))
            .filter((r) => r.complaintType === 'customer')
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeDealerAssignedComplaints(
  dealerId: string,
  onData: (items: CustomerComplaint[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  const q = query(collection(db, COMPLAINTS_COL), where('dealerId', '==', dealerId));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedDesc(
          snap.docs.map((d) => mapCustomerComplaint(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeDealerCompanyComplaints(
  dealerId: string,
  onData: (items: DealerComplaint[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  const q = query(collection(db, DEALER_COMPLAINTS_COL), where('dealerId', '==', dealerId));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedDesc(
          snap.docs.map((d) => mapDealerComplaint(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeDealerResponses(
  dealerId: string,
  onData: (items: ComplaintResponse[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  const q = query(collection(db, RESPONSES_COL), where('dealerId', '==', dealerId));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedAsc(
          snap.docs.map((d) => mapResponse(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeAllUsers(
  onData: (items: UserProfile[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, USERS_COL),
    (snap) => {
      onData(
        sortByCreatedDesc(snap.docs.map((d) => mapUser(d.data() as Record<string, unknown>, d.id)))
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeAllCustomerComplaints(
  onData: (items: CustomerComplaint[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, COMPLAINTS_COL),
    (snap) => {
      onData(
        sortByCreatedDesc(
          snap.docs.map((d) => mapCustomerComplaint(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeAllDealerComplaints(
  onData: (items: DealerComplaint[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, DEALER_COMPLAINTS_COL),
    (snap) => {
      onData(
        sortByCreatedDesc(
          snap.docs.map((d) => mapDealerComplaint(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}

export function subscribeResponsesForComplaint(
  currentUser: UserProfile,
  complaintDocId: string,
  onData: (items: ComplaintResponse[]) => void,
  onError?: (msg: string) => void
): Unsubscribe {
  if (currentUser.role === 'customer') {
    return subscribeCustomerResponses(
      currentUser.uid,
      (all) => onData(all.filter((r) => r.complaintDocId === complaintDocId)),
      onError
    );
  }
  if (currentUser.role === 'dealer' && currentUser.dealerId) {
    return subscribeDealerResponses(
      currentUser.dealerId,
      (all) => onData(all.filter((r) => r.complaintDocId === complaintDocId)),
      onError
    );
  }
  const q = query(collection(db, RESPONSES_COL), where('complaintDocId', '==', complaintDocId));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        sortByCreatedAsc(
          snap.docs.map((d) => mapResponse(d.data() as Record<string, unknown>, d.id))
        )
      );
    },
    (err) => onError?.(getFirebaseErrorMessage(err))
  );
}
