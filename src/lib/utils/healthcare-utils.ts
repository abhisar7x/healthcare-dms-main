import { UserRole } from '@/stores/authStore'
import { Patient, AuditLog } from '@/lib/data/healthcare-data'

/**
 * Masks sensitive data based on user role
 */
export function maskPatientData(patient: Patient, userRole: UserRole): Patient {
  if (userRole === 'nurse') {
    return {
      ...patient,
      // Mask insurance info for nurses
      insuranceInfo: patient.insuranceInfo.replace(/\d{4,}/g, (match) => 
        '*'.repeat(match.length - 4) + match.slice(-4)
      ),
      // Optionally mask other sensitive fields
      phone: patient.phone.replace(/\d{3}-\d{4}$/, 'XXX-XXXX'),
    }
  }
  
  return patient // No masking for admin and doctor
}

/**
 * Creates an audit log entry
 */
export function createAuditLog(
  userId: string,
  userEmail: string,
  action: string,
  entityType: 'patient' | 'appointment' | 'user' | 'system',
  details: string,
  entityId?: string
): AuditLog {
  return {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    userId,
    userEmail,
    action,
    entityType,
    entityId,
    details,
    ipAddress: '192.168.1.100', // Mock IP - in real app, get from request
  }
}

/**
 * Background audit logging simulation
 */
export function logAuditEntry(auditLog: AuditLog): void {
  // Simulate non-blocking background logging
  setTimeout(() => {
    console.log('Audit log entry:', auditLog)
    // In a real app, this would send to audit service
  }, 0)
}

/**
 * Utility to format dates consistently
 */
export function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

/**
 * Utility to format time consistently
 */
export function formatTime(timeString: string): string {
  const [hours, minutes] = timeString.split(':')
  const hour = parseInt(hours)
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const displayHour = hour % 12 || 12
  return `${displayHour}:${minutes} ${ampm}`
}

/**
 * Utility to calculate age from date of birth
 */
export function calculateAge(dateOfBirth: string): number {
  const today = new Date()
  const birthDate = new Date(dateOfBirth)
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  
  return age
}

/**
 * Search/filter utility for patients
 */
export function searchPatients(
  patients: Patient[],
  searchTerm: string
): Patient[] {
  if (!searchTerm.trim()) return patients
  
  const term = searchTerm.toLowerCase()
  return patients.filter(patient => 
    patient.firstName.toLowerCase().includes(term) ||
    patient.lastName.toLowerCase().includes(term) ||
    patient.patientId.toLowerCase().includes(term) ||
    patient.diagnosis.toLowerCase().includes(term) ||
    patient.medication.toLowerCase().includes(term) ||
    patient.email.toLowerCase().includes(term)
  )
}

/**
 * Get patient full name
 */
export function getPatientFullName(patient: Patient): string {
  return `${patient.firstName} ${patient.lastName}`
}

/**
 * Get doctor full name
 */
export function getDoctorFullName(firstName: string, lastName: string): string {
  return `${firstName} ${lastName}`
}

/**
 * Status badge color mapping
 */
export function getStatusColor(status: string): string {
  switch (status.toLowerCase()) {
    case 'scheduled':
      return 'bg-blue-100 text-blue-800'
    case 'completed':
      return 'bg-green-100 text-green-800'
    case 'cancelled':
      return 'bg-red-100 text-red-800'
    case 'no-show':
      return 'bg-yellow-100 text-yellow-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}
