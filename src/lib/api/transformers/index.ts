import type { 
  User, UserFrontend,
  Patient, PatientFrontend,
  Appointment, AppointmentFrontend,
  Doctor, DoctorFrontend,
  AuditLog, AuditLogFrontend
} from '../types'

// User Transformers
export function transformUserToFrontend(user: User): UserFrontend {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    role: user.role,
    isActive: user.is_active,
    twoFAEnabled: user.two_fa_enabled,
    createdAt: user.created_at,
    updatedAt: user.updated_at
  }
}

export function transformUsersToFrontend(users: User[]): UserFrontend[] {
  return users.map(transformUserToFrontend)
}

// Patient Transformers
export function transformPatientToFrontend(patient: Patient): PatientFrontend {
  return {
    id: patient.id,
    patientId: patient.patient_id,
    firstName: patient.first_name,
    lastName: patient.last_name,
    dateOfBirth: patient.date_of_birth,
    email: patient.email,
    phone: patient.phone,
    address: patient.address,
    diagnosis: patient.diagnosis,
    medication: patient.medication,
    insuranceInfo: patient.insurance_info,
    emergencyContact: {
      name: patient.emergency_contact_name,
      phone: patient.emergency_contact_phone,
      relationship: patient.emergency_contact_relationship
    },
    createdAt: patient.created_at,
    updatedAt: patient.updated_at
  }
}

export function transformPatientsToFrontend(patients: Patient[]): PatientFrontend[] {
  return patients.map(transformPatientToFrontend)
}

// Appointment Transformers
export function transformAppointmentToFrontend(appointment: Appointment): AppointmentFrontend {
  return {
    id: appointment.id,
    appointmentId: appointment.appointment_id,
    patientId: appointment.patient_id,
    doctorId: appointment.doctor_id,
    appointmentTime: appointment.appointment_time,
    appointmentType: appointment.appointment_type,
    status: appointment.status,
    reason: appointment.reason,
    notes: appointment.notes,
    createdAt: appointment.created_at,
    updatedAt: appointment.updated_at
  }
}

export function transformAppointmentsToFrontend(appointments: Appointment[]): AppointmentFrontend[] {
  return appointments.map(transformAppointmentToFrontend)
}

// Doctor Transformers
export function transformDoctorToFrontend(doctor: Doctor): DoctorFrontend {
  return {
    id: doctor.id,
    doctorId: doctor.doctor_id,
    firstName: doctor.first_name,
    lastName: doctor.last_name,
    specialization: doctor.specialization,
    email: doctor.email,
    phone: doctor.phone,
    department: doctor.department
  }
}

export function transformDoctorsToFrontend(doctors: Doctor[]): DoctorFrontend[] {
  return doctors.map(transformDoctorToFrontend)
}

// Audit Log Transformers
export function transformAuditLogToFrontend(auditLog: AuditLog): AuditLogFrontend {
  return {
    id: auditLog.id,
    timestamp: auditLog.timestamp,
    userId: auditLog.user_id,
    userEmail: auditLog.user_email || '',  // Provide fallback for undefined
    action: auditLog.action,
    entityType: auditLog.entity,  // Map 'entity' to 'entityType'
    entityId: auditLog.entity_id,
    details: auditLog.details,
    ipAddress: auditLog.ip_address
  }
}

export function transformAuditLogsToFrontend(auditLogs: AuditLog[]): AuditLogFrontend[] {
  return auditLogs.map(transformAuditLogToFrontend)
}

// Reverse transformers for API requests
export function transformPatientFromFrontend(patient: Partial<PatientFrontend>): any {
  const transformed: any = {}
  
  if (patient.firstName !== undefined) transformed.first_name = patient.firstName
  if (patient.lastName !== undefined) transformed.last_name = patient.lastName
  if (patient.dateOfBirth !== undefined) transformed.date_of_birth = patient.dateOfBirth
  if (patient.email !== undefined) transformed.email = patient.email
  if (patient.phone !== undefined) transformed.phone = patient.phone
  if (patient.address !== undefined) transformed.address = patient.address
  if (patient.diagnosis !== undefined) transformed.diagnosis = patient.diagnosis
  if (patient.medication !== undefined) transformed.medication = patient.medication
  if (patient.insuranceInfo !== undefined) transformed.insurance_info = patient.insuranceInfo
  
  if (patient.emergencyContact) {
    if (patient.emergencyContact.name !== undefined) transformed.emergency_contact_name = patient.emergencyContact.name
    if (patient.emergencyContact.phone !== undefined) transformed.emergency_contact_phone = patient.emergencyContact.phone
    if (patient.emergencyContact.relationship !== undefined) transformed.emergency_contact_relationship = patient.emergencyContact.relationship
  }
  
  return transformed
}

export function transformAppointmentFromFrontend(appointment: Partial<AppointmentFrontend>): any {
  const transformed: any = {}
  
  if (appointment.patientId !== undefined) transformed.patient_id = appointment.patientId
  if (appointment.doctorId !== undefined) transformed.doctor_id = appointment.doctorId
  if (appointment.appointmentTime !== undefined) transformed.appointment_time = appointment.appointmentTime
  if (appointment.appointmentType !== undefined) transformed.appointment_type = appointment.appointmentType
  if (appointment.status !== undefined) transformed.status = appointment.status
  if (appointment.reason !== undefined) transformed.reason = appointment.reason
  if (appointment.notes !== undefined) transformed.notes = appointment.notes
  
  return transformed
}
