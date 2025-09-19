// Re-export types from the API types for backward compatibility
export type {
  PatientFrontend as Patient,
  AppointmentFrontend as Appointment,
  DoctorFrontend as Doctor,
  UserFrontend as User,
  AuditLogFrontend as AuditLog
} from '../api/types'

// Re-export API hooks for easy access
export {
  usePatients,
  usePatient,
  useCreatePatient,
  useUpdatePatient,
  useDeletePatient,
  useAppointments,
  useAppointment,
  useCreateAppointment,
  useUpdateAppointment,
  useUpdateAppointmentStatus,
  useDeleteAppointment
} from '../api/hooks'

// Utility functions for data formatting
export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const calculateAge = (dateOfBirth: string) => {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthDate.getDate())
  ) {
    age--;
  }

  return age;
};

// Status badge configurations
export const appointmentStatusConfig = {
  scheduled: { label: 'Scheduled', variant: 'default' as const },
  completed: { label: 'Completed', variant: 'secondary' as const },
  cancelled: { label: 'Cancelled', variant: 'destructive' as const },
  'no-show': { label: 'No Show', variant: 'outline' as const },
};

export const appointmentTypeConfig = {
  consultation: { label: 'Consultation', color: 'blue' },
  'follow-up': { label: 'Follow-up', color: 'green' },
  emergency: { label: 'Emergency', color: 'red' },
  routine: { label: 'Routine', color: 'gray' },
};

// Mock data fallbacks (empty arrays since we're using API data)
export const mockPatients: any[] = [];
export const mockAppointments: any[] = [];
export const mockDoctors: any[] = [];

// Generate mock audit logs for demonstration
export const mockAuditLogs = [];
