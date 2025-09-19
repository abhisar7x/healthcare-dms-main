import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { appointmentsApi } from '../services/appointments'
import type { AppointmentFrontend, AppointmentFilters } from '../types'
import { toast } from 'sonner'

// Query keys
export const APPOINTMENTS_QUERY_KEYS = {
  all: ['appointments'] as const,
  lists: () => [...APPOINTMENTS_QUERY_KEYS.all, 'list'] as const,
  list: (filters: AppointmentFilters) => [...APPOINTMENTS_QUERY_KEYS.lists(), filters] as const,
  details: () => [...APPOINTMENTS_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...APPOINTMENTS_QUERY_KEYS.details(), id] as const,
}

// Get appointments list hook
export function useAppointments(filters: AppointmentFilters = {}) {
  return useQuery({
    queryKey: APPOINTMENTS_QUERY_KEYS.list(filters),
    queryFn: () => appointmentsApi.getAppointments(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// Get single appointment hook
export function useAppointment(appointmentId: string) {
  return useQuery({
    queryKey: APPOINTMENTS_QUERY_KEYS.detail(appointmentId),
    queryFn: () => appointmentsApi.getAppointment(appointmentId),
    enabled: !!appointmentId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// Create appointment mutation hook
export function useCreateAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (appointmentData: Partial<AppointmentFrontend>) => 
      appointmentsApi.createAppointment(appointmentData),
    onSuccess: (newAppointment) => {
      // Invalidate and refetch appointments list
      queryClient.invalidateQueries({ queryKey: APPOINTMENTS_QUERY_KEYS.lists() })
      
      // Add the new appointment to the cache
      queryClient.setQueryData(
        APPOINTMENTS_QUERY_KEYS.detail(newAppointment.id),
        newAppointment
      )
      
      toast.success('Appointment created successfully')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create appointment')
    },
  })
}

// Update appointment mutation hook
export function useUpdateAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ appointmentId, data }: { appointmentId: string; data: Partial<AppointmentFrontend> }) =>
      appointmentsApi.updateAppointment(appointmentId, data),
    onSuccess: (updatedAppointment) => {
      // Invalidate and refetch appointments list
      queryClient.invalidateQueries({ queryKey: APPOINTMENTS_QUERY_KEYS.lists() })
      
      // Update the appointment in the cache
      queryClient.setQueryData(
        APPOINTMENTS_QUERY_KEYS.detail(updatedAppointment.id),
        updatedAppointment
      )
      
      toast.success('Appointment updated successfully')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update appointment')
    },
  })
}

// Update appointment status mutation hook
export function useUpdateAppointmentStatus() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ appointmentId, status }: { appointmentId: string; status: string }) =>
      appointmentsApi.updateAppointmentStatus(appointmentId, status),
    onSuccess: (updatedAppointment) => {
      // Invalidate and refetch appointments list
      queryClient.invalidateQueries({ queryKey: APPOINTMENTS_QUERY_KEYS.lists() })
      
      // Update the appointment in the cache
      queryClient.setQueryData(
        APPOINTMENTS_QUERY_KEYS.detail(updatedAppointment.id),
        updatedAppointment
      )
      
      toast.success('Appointment status updated successfully')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update appointment status')
    },
  })
}

// Delete appointment mutation hook
export function useDeleteAppointment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (appointmentId: string) => appointmentsApi.deleteAppointment(appointmentId),
    onSuccess: (_, appointmentId) => {
      // Invalidate and refetch appointments list
      queryClient.invalidateQueries({ queryKey: APPOINTMENTS_QUERY_KEYS.lists() })
      
      // Remove the appointment from the cache
      queryClient.removeQueries({ queryKey: APPOINTMENTS_QUERY_KEYS.detail(appointmentId) })
      
      toast.success('Appointment deleted successfully')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete appointment')
    },
  })
}
