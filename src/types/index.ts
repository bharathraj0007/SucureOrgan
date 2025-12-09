export interface User {
  id: string;
  email: string;
  role: 'admin' | 'donor' | 'recipient' | 'hospital';
  fullName: string;
  phone?: string;
  dateOfBirth?: string;
  bloodType?: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-';
  createdAt: string;
  updatedAt: string;
}

export interface Donor {
  id: string;
  userId: string;
  organType: string;
  bloodType?: string;
  medicalHistory?: string;
  healthStatus: string;
  isAvailable: string;
  registrationDate: string;
  lastCheckupDate?: string;
  location?: string;
  weight?: number;
  height?: number;
}

export interface Recipient {
  id: string;
  userId: string;
  organNeeded: string;
  bloodType?: string;
  urgencyLevel: 'critical' | 'high' | 'medium' | 'low';
  medicalCondition: string;
  timeOnWaitlist: number;
  registrationDate: string;
  matchStatus: string;
  location?: string;
}

export interface OrganMatch {
  id: string;
  donorId: string;
  recipientId: string;
  organType: string;
  compatibilityScore?: number;
  matchDate: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed';
  adminNotes?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  timestamp: string;
  details?: string;
}

export interface MedicalReport {
  id: string;
  userId: string;
  userType: 'donor' | 'recipient';
  reportName: string;
  reportUrl: string;
  fileType?: string;
  fileSize?: number;
  description?: string;
  uploadedAt: string;
  isActive: number;
}

export interface ReportAccessRequest {
  id: string;
  reportId: string;
  hospitalId: string;
  hospitalName: string;
  patientUserId: string;
  patientType: 'donor' | 'recipient';
  status: 'pending' | 'approved' | 'denied';
  requestReason?: string;
  requestedAt: string;
  respondedAt?: string;
  responseNote?: string;
}
