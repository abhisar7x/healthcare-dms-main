import apiClient from '../client'
import { 
  Patient, 
  PatientFrontend,
  PaginatedResponse, 
  PatientFilters,
  Message 
} from '../types'
import { 
  transformPatientToFrontend,
  transformPatientsToFrontend,
  transformPatientFromFrontend 
} from '../transformers'

export const patientsApi = {
  // Get all patients with pagination and filters
  getPatients: async (filters: PatientFilters = {}): Promise<{ items: PatientFrontend[], total: number, page: number, size: number, pages: number }> => {
    const params = new URLSearchParams()
    
    if (filters.page) params.append('page', filters.page.toString())
    if (filters.size) params.append('size', filters.size.toString())
    if (filters.search) params.append('search', filters.search)
    
    const response = await apiClient.get<PaginatedResponse<Patient>>(`/patients?${params}`)
    
    return {
      ...response.data,
      items: transformPatientsToFrontend(response.data.items)
    }
  },

  // Get patient by ID
  getPatient: async (patientId: string): Promise<PatientFrontend> => {
    const response = await apiClient.get<Patient>(`/patients/${patientId}`)
    return transformPatientToFrontend(response.data)
  },

  // Create new patient
  createPatient: async (patientData: Partial<PatientFrontend>): Promise<PatientFrontend> => {
    const apiData = transformPatientFromFrontend(patientData)
    const response = await apiClient.post<Patient>('/patients', apiData)
    return transformPatientToFrontend(response.data)
  },

  // Update patient
  updatePatient: async (patientId: string, patientData: Partial<PatientFrontend>): Promise<PatientFrontend> => {
    const apiData = transformPatientFromFrontend(patientData)
    const response = await apiClient.put<Patient>(`/patients/${patientId}`, apiData)
    return transformPatientToFrontend(response.data)
  },

  // Delete patient
  deletePatient: async (patientId: string): Promise<Message> => {
    const response = await apiClient.delete<Message>(`/patients/${patientId}`)
    return response.data
  },

  // Get patient appointments
  getPatientAppointments: async (patientId: string): Promise<any[]> => {
    const response = await apiClient.get<any[]>(`/patients/${patientId}/appointments`)
    return response.data
  },

  // Search patients
  searchPatients: async (searchData: { search: string }): Promise<PatientFrontend[]> => {
    const response = await apiClient.post<Patient[]>('/patients/search', searchData)
    return transformPatientsToFrontend(response.data)
  },
}
