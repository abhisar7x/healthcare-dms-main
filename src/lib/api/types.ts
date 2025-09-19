// API Response Types
export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface Token {
  access_token: string;
  token_type: string;
  expires_in?: number;
}

export interface LoginResponse {
  success: boolean;
  totp_required: boolean;
  access_token?: string;
  token_type?: string;
  expires_in?: number;
  message?: string;
}

export interface UserLoginWith2FA {
  email: string;
  password: string;
  totp_code: string;
}

export interface Message {
  message: string;
}

// Authentication Types
export interface LoginRequest {
  username: string;
  password: string;
}

export interface TwoFARequest {
  email: string;
  token: string;
}

export interface TwoFAVerification {
  session_id: string;
  totp_token: string;
}

export interface TwoFASetup {
  secret: string;
  qr_code_uri: string;
  backup_codes?: string[];
}

// User Types - API format (snake_case)
export interface User {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'doctor' | 'nurse';
  is_active: boolean;
  two_fa_enabled: boolean;
  created_at: string;
  updated_at: string;
}

// User Types - Frontend format (camelCase)
export interface UserFrontend {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'doctor' | 'nurse';
  isActive: boolean;
  twoFAEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserCreate {
  username: string;
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  role: 'admin' | 'doctor' | 'nurse';
}

export interface UserUpdate {
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: 'admin' | 'doctor' | 'nurse';
  is_active?: boolean;
}

export interface UserFilters {
  page?: number;
  size?: number;
  search?: string;
  role?: 'admin' | 'doctor' | 'nurse';
  is_active?: boolean;
}

// Patient Types - API format (snake_case)
export interface Patient {
  id: string;
  patient_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone: string;
  address: string;
  diagnosis: string;
  medication: string;
  insurance_info: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relationship: string;
  created_at: string;
  updated_at: string;
}

// Patient Types - Frontend format (camelCase)
export interface PatientFrontend {
  id: string;
  patientId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string;
  phone: string;
  address: string;
  diagnosis: string;
  medication: string;
  insuranceInfo: string;
  emergencyContact: {
    name: string;
    phone: string;
    relationship: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface PatientCreate {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  email: string;
  phone: string;
  address: string;
  diagnosis: string;
  medication: string;
  insurance_info: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relationship: string;
}

export interface PatientUpdate {
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  email?: string;
  phone?: string;
  address?: string;
  diagnosis?: string;
  medication?: string;
  insurance_info?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
}

export interface PatientFilters {
  page?: number;
  size?: number;
  search?: string;
}

// Appointment Types - API format (snake_case)
export interface Appointment {
  id: string;
  appointment_id: string;
  patient_id: string;
  doctor_id: string;
  appointment_time: string;
  appointment_type: 'consultation' | 'follow-up' | 'procedure' | 'emergency';
  status: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  reason: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// Appointment Types - Frontend format (camelCase)
export interface AppointmentFrontend {
  id: string;
  appointmentId: string;
  patientId: string;
  doctorId: string;
  appointmentTime: string;
  appointmentType: 'consultation' | 'follow-up' | 'procedure' | 'emergency';
  status: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  reason: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppointmentCreate {
  patient_id: string;
  doctor_id: string;
  appointment_time: string;
  appointment_type: 'consultation' | 'follow-up' | 'procedure' | 'emergency';
  reason: string;
  notes?: string;
}

export interface AppointmentUpdate {
  patient_id?: string;
  doctor_id?: string;
  appointment_time?: string;
  appointment_type?: 'consultation' | 'follow-up' | 'procedure' | 'emergency';
  status?: 'scheduled' | 'completed' | 'cancelled' | 'no-show';
  reason?: string;
  notes?: string;
}

export interface AppointmentFilters {
  page?: number;
  size?: number;
  doctor_id?: string;
  patient_id?: string;
  status?: string;
  appointment_type?: string;
  date_from?: string;
  date_to?: string;
}

// Doctor Types - API format (snake_case)
export interface Doctor {
  id: string;
  doctor_id: string;
  first_name: string;
  last_name: string;
  specialization: string;
  email: string;
  phone: string;
  department: string;
}

// Doctor Types - Frontend format (camelCase)
export interface DoctorFrontend {
  id: string;
  doctorId: string;
  firstName: string;
  lastName: string;
  specialization: string;
  email: string;
  phone: string;
  department: string;
}

// Audit Log Types - API format (snake_case)
export interface AuditLog {
  id: string;
  timestamp: string;
  user_id: string;
  user_email?: string;  // Optional since basic schema doesn't include it
  action: string;
  entity: 'patient' | 'appointment' | 'user' | 'system';  // Backend uses 'entity' not 'entity_type'
  entity_id?: string;
  details: string;
  ip_address?: string;
}

// Audit Log Types - Frontend format (camelCase)
export interface AuditLogFrontend {
  id: string;
  timestamp: string;
  userId: string;
  userEmail: string;
  action: string;
  entityType: 'patient' | 'appointment' | 'user' | 'system';
  entityId?: string;
  details: string;
  ipAddress?: string;
}

export interface AuditLogFilters {
  page?: number;
  size?: number;
  user_id?: string;
  entity?: string;  // Backend uses 'entity' not 'entity_type'
  action?: string;
  date_from?: string;
  date_to?: string;
}
