// Export all API services
export { authApi } from './services/auth'
export { patientsApi } from './services/patients'
export { appointmentsApi } from './services/appointments'
export { usersApi } from './services/users'
export { auditLogsApi } from './services/audit-logs'

// Export types
export * from './types'

// Export client
export { default as apiClient } from './client'
