import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { patientsApi } from '../services/patients'
import type { PatientFrontend, PatientFilters } from '../types'
import { toast } from 'sonner'

// Query keys
export const PATIENTS_QUERY_KEYS = {
  all: ['patients'] as const,
  lists: () => [...PATIENTS_QUERY_KEYS.all, 'list'] as const,
  list: (filters: PatientFilters) => [...PATIENTS_QUERY_KEYS.lists(), filters] as const,
  details: () => [...PATIENTS_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...PATIENTS_QUERY_KEYS.details(), id] as const,
  search: (query: string) => [...PATIENTS_QUERY_KEYS.all, 'search', query] as const,
}

// Get patients list hook
export function usePatients(filters: PatientFilters = {}) {
  return useQuery({
    queryKey: PATIENTS_QUERY_KEYS.list(filters),
    queryFn: () => patientsApi.getPatients(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// Get single patient hook
export function usePatient(patientId: string) {
  return useQuery({
    queryKey: PATIENTS_QUERY_KEYS.detail(patientId),
    queryFn: () => patientsApi.getPatient(patientId),
    enabled: !!patientId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// Search patients hook
export function useSearchPatients(searchQuery: string) {
  return useQuery({
    queryKey: PATIENTS_QUERY_KEYS.search(searchQuery),
    queryFn: () => patientsApi.searchPatients({ search: searchQuery }),
    enabled: !!searchQuery,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

// Create patient mutation hook
export function useCreatePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (patientData: Partial<PatientFrontend>) => 
      patientsApi.createPatient(patientData),
    onSuccess: (newPatient) => {
      // Invalidate and refetch patients list
      queryClient.invalidateQueries({ queryKey: PATIENTS_QUERY_KEYS.lists() })
      
      // Add the new patient to the cache
      queryClient.setQueryData(
        PATIENTS_QUERY_KEYS.detail(newPatient.id),
        newPatient
      )
      
      toast.success('Patient created successfully')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create patient')
    },
  })
}

// Update patient mutation hook
export function useUpdatePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ patientId, data }: { patientId: string; data: Partial<PatientFrontend> }) =>
      patientsApi.updatePatient(patientId, data),
    onSuccess: (updatedPatient) => {
      // Invalidate and refetch patients list
      queryClient.invalidateQueries({ queryKey: PATIENTS_QUERY_KEYS.lists() })
      
      // Update the patient in the cache
      queryClient.setQueryData(
        PATIENTS_QUERY_KEYS.detail(updatedPatient.id),
        updatedPatient
      )
      
      toast.success('Patient updated successfully')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update patient')
    },
  })
}

// Delete patient mutation hook
export function useDeletePatient() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (patientId: string) => patientsApi.deletePatient(patientId),
    onSuccess: (_, patientId) => {
      // Invalidate and refetch patients list
      queryClient.invalidateQueries({ queryKey: PATIENTS_QUERY_KEYS.lists() })
      
      // Remove the patient from the cache
      queryClient.removeQueries({ queryKey: PATIENTS_QUERY_KEYS.detail(patientId) })
      
      toast.success('Patient deleted successfully')
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete patient')
    },
  })
}
