function randomCode(length = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function timeSuffix(): string {
  return Date.now().toString(36).toUpperCase().slice(-3);
}

export function generateCustomerId(): string {
  const year = new Date().getFullYear().toString().slice(-2);
  return `CUST-${year}${timeSuffix()}${randomCode(3)}`;
}

export function generateDealerId(): string {
  return `DLR-${randomCode(4)}`;
}

export function generateCompanyId(): string {
  return `CMP-ADM-${randomCode(3)}`;
}

export function generateComplaintId(): string {
  return `CMP-${timeSuffix()}${randomCode(4)}`;
}

export function generateDealerComplaintId(): string {
  return `DCL-${timeSuffix()}${randomCode(4)}`;
}

export function generateVehicleId(): string {
  return `VEH-${timeSuffix()}${randomCode(4)}`;
}

export function generateResponseId(): string {
  return `RSP-${timeSuffix()}${randomCode(4)}`;
}

export function toIsoString(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  return new Date().toISOString();
}

export function formatShortDate(value: unknown): string {
  if (!value) return '—';
  const iso = toIsoString(value);
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value: unknown): string {
  if (!value) return '—';
  const iso = toIsoString(value);
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getFirebaseErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact the administrator.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'permission-denied':
      return 'Access denied by Firestore security rules. Please contact your administrator.';
    case 'unavailable':
      return 'Service temporarily unavailable. Please check your internet connection and try again.';
    case 'not-found':
      return 'The requested record could not be found. It may have been removed.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Something went wrong. Please try again.';
  }
}
