import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { 
  patientsApi, 
  appointmentsApi, 
  usersApi, 
  auditLogsApi,
  authApi 
} from '@/lib/api'
import type { 
  PatientCreate, 
  PatientUpdate, 
  PatientFilters,
  AppointmentCreate,
  AppointmentUpdate,
  AppointmentFilters,
  UserCreate,
  UserUpdate,
  UserFilters,
  User,
  AuditLogFilters
} from '@/lib/api/types'

// Patients hooks
export function usePatients(filters: PatientFilters = {}) {
  return useQuery({
    queryKey: ['patients', filters],
    queryFn: () => patientsApi.getPatients(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

export function usePatient(patientId: string) {
  return useQuery({
    queryKey: ['patients', patientId],
    queryFn: () => patientsApi.getPatient(patientId),
    enabled: !!patientId,
  })
}

export function useCreatePatient() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data: PatientCreate) => patientsApi.createPatient(data),
    onSuccess: (newPatient) => {
      queryClient.invalidateQueries({ queryKey: ['patients'] })
      toast.success(`Patient ${newPatient.first_name} ${newPatient.last_name} created successfully`)
    },
    onError: (error: any) => {
      console.error('Failed to create patient:', error)
      toast.error('Failed to create patient. Please try again.')
    },
  })
}

export function useUpdatePatient() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: PatientUpdate }) => 
      patientsApi.updatePatient(id, data),
    onSuccess: (updatedPatient) => {
      queryClient.invalidateQueries({ queryKey: ['patients'] })
      queryClient.invalidateQueries({ queryKey: ['patients', updatedPatient.id] })
      toast.success(`Patient ${updatedPatient.first_name} ${updatedPatient.last_name} updated successfully`)
    },
    onError: (error: any) => {
      console.error('Failed to update patient:', error)
      toast.error('Failed to update patient. Please try again.')
    },
  })
}

export function useDeletePatient() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (patientId: string) => patientsApi.deletePatient(patientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] })
      toast.success('Patient record deleted successfully')
    },
    onError: (error: any) => {
      console.error('Failed to delete patient:', error)
      toast.error('Failed to delete patient. Please try again.')
    },
  })
}

// Appointments hooks
export function useAppointments(filters: AppointmentFilters = {}) {
  return useQuery({
    queryKey: ['appointments', filters],
    queryFn: () => appointmentsApi.getAppointments(filters),
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function useAppointment(appointmentId: string) {
  return useQuery({
    queryKey: ['appointments', appointmentId],
    queryFn: () => appointmentsApi.getAppointment(appointmentId),
    enabled: !!appointmentId,
  })
}

export function useCreateAppointment() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data: AppointmentCreate) => appointmentsApi.createAppointment(data),
    onSuccess: (newAppointment) => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
    },
    onError: (error: any) => {
      console.error('Failed to create appointment:', error)
      toast.error('Failed to schedule appointment. Please try again.')
    },
  })
}

export function useUpdateAppointment() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AppointmentUpdate }) => 
      appointmentsApi.updateAppointment(id, data),
    onSuccess: (updatedAppointment) => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      queryClient.invalidateQueries({ queryKey: ['appointments', updatedAppointment.id] })
      toast.success('Appointment updated successfully')
    },
    onError: (error: any) => {
      console.error('Failed to update appointment:', error)
      toast.error('Failed to update appointment. Please try again.')
    },
  })
}

export function useDeleteAppointment() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (appointmentId: string) => appointmentsApi.deleteAppointment(appointmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      toast.success('Appointment cancelled successfully')
    },
    onError: (error: any) => {
      console.error('Failed to cancel appointment:', error)
      toast.error('Failed to cancel appointment. Please try again.')
    },
  })
}

// Users hooks
export function useUsers(filters: UserFilters = {}) {
  return useQuery({
    queryKey: ['users', filters],
    queryFn: () => usersApi.getUsers(filters),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

export function useUser(userId: string) {
  return useQuery({
    queryKey: ['users', userId],
    queryFn: () => usersApi.getUser(userId),
    enabled: !!userId,
  })
}

// Hook to fetch multiple users by their IDs (for audit logs)
export function useUsersMap(userIds: string[]) {
  return useQuery({
    queryKey: ['users-map', [...userIds].sort()],
    queryFn: async () => {
      const uniqueIds = [...new Set(userIds.filter(Boolean))]
      if (uniqueIds.length === 0) return {}
      
      // Fetch all users in parallel
      const userPromises = uniqueIds.map(id => 
        usersApi.getUser(id).catch(() => null) // Return null for failed requests
      )
      
      const users = await Promise.all(userPromises)
      
      // Create a map of userId -> user data
      const userMap: Record<string, User | null> = {}
      uniqueIds.forEach((id, index) => {
        userMap[id] = users[index]
      })
      
      return userMap
    },
    enabled: userIds.length > 0,
    staleTime: 15 * 60 * 1000, // 15 minutes - users don't change often
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data: UserCreate) => usersApi.createUser(data),
    onSuccess: (newUser) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success(`User ${newUser.username} created successfully`)
    },
    onError: (error: any) => {
      console.error('Failed to create user:', error)
      toast.error('Failed to create user. Please try again.')
    },
  })
}

export function useUpdateUser() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UserUpdate }) => 
      usersApi.updateUser(id, data),
    onSuccess: (updatedUser) => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['users', updatedUser.id] })
      toast.success(`User ${updatedUser.username} updated successfully`)
    },
    onError: (error: any) => {
      console.error('Failed to update user:', error)
      toast.error('Failed to update user. Please try again.')
    },
  })
}

export function useDeleteUser() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (userId: string) => usersApi.deleteUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      toast.success('User account deactivated successfully')
    },
    onError: (error: any) => {
      console.error('Failed to deactivate user:', error)
      toast.error('Failed to deactivate user. Please try again.')
    },
  })
}

// Audit logs hooks
export function useAuditLogs(filters: AuditLogFilters = {}) {
  return useQuery({
    queryKey: ['audit-logs', filters],
    queryFn: () => auditLogsApi.getAuditLogs(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// Get current user's audit logs
export function useUserAuditLogs(filters: AuditLogFilters = {}) {
  const { data: user } = useCurrentUser()
  
  return useQuery({
    queryKey: ['audit-logs', 'user', user?.id, filters],
    queryFn: () => user?.id ? auditLogsApi.getUserAuditLogs(user.id, filters) : Promise.resolve({ items: [], total: 0, page: 1, size: 20, pages: 0 }),
    enabled: !!user?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// Auth hooks
export function useCurrentUser() {
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: () => authApi.getCurrentUser(),
    staleTime: 15 * 60 * 1000, // 15 minutes
    retry: (failureCount, error: any) => {
      // Don't retry if unauthorized
      if (error?.response?.status === 401) {
        return false
      }
      return failureCount < 3
    },
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSuccess: () => {
      queryClient.clear()
      toast.success('Logged out successfully')
    },
    onError: (error: any) => {
      console.error('Logout error:', error)
      // Clear local state anyway
      queryClient.clear()
    },
  })
}

// Generic delete confirmation hook
export function useDeleteConfirmation() {
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [deleteData, setDeleteData] = useState<{
    item: any
    onConfirm: () => Promise<void> | void
  } | null>(null)

  const openDialog = useCallback((item: any, onConfirm: () => Promise<void> | void) => {
    setDeleteData({ item, onConfirm })
    setIsOpen(true)
  }, [])

  const closeDialog = useCallback(() => {
    setIsOpen(false)
    setDeleteData(null)
    setIsLoading(false)
  }, [])

  const handleConfirm = useCallback(async () => {
    if (!deleteData) return
    
    setIsLoading(true)
    try {
      await deleteData.onConfirm()
      closeDialog()
    } catch (error) {
      console.error('Delete operation failed:', error)
      setIsLoading(false)
    }
  }, [deleteData, closeDialog])

  return {
    isOpen,
    isLoading,
    item: deleteData?.item,
    openDialog,
    closeDialog,
    handleConfirm,
  }
}
