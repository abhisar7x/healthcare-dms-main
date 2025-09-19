import apiClient from '../client'
import { 
  Appointment, 
  AppointmentFrontend,
  AppointmentCreate,
  PaginatedResponse, 
  AppointmentFilters,
  Message 
} from '../types'
import {
  transformAppointmentToFrontend,
  transformAppointmentsToFrontend,
  transformAppointmentFromFrontend
} from '../transformers'

export const appointmentsApi = {
  // Get all appointments with pagination and filters
  getAppointments: async (filters: AppointmentFilters = {}): Promise<{ items: AppointmentFrontend[], total: number, page: number, size: number, pages: number }> => {
    const params = new URLSearchParams()
    
    if (filters.page) params.append('page', filters.page.toString())
    if (filters.size) params.append('size', filters.size.toString())
    if (filters.patient_id) params.append('patient_id', filters.patient_id)
    if (filters.doctor_id) params.append('doctor_id', filters.doctor_id)
    if (filters.status) params.append('status', filters.status)
    if (filters.date_from) params.append('date_from', filters.date_from)
    if (filters.date_to) params.append('date_to', filters.date_to)
    
    const response = await apiClient.get<PaginatedResponse<Appointment>>(`/appointments?${params}`)
    
    return {
      ...response.data,
      items: transformAppointmentsToFrontend(response.data.items)
    }
  },

  // Get appointment by ID
  getAppointment: async (appointmentId: string): Promise<AppointmentFrontend> => {
    const response = await apiClient.get<Appointment>(`/appointments/${appointmentId}`)
    return transformAppointmentToFrontend(response.data)
  },

  // Create new appointment
  createAppointment: async (appointmentData: AppointmentCreate): Promise<AppointmentFrontend> => {
    const response = await apiClient.post<Appointment>('/appointments', appointmentData)
    return transformAppointmentToFrontend(response.data)
  },

  // Update appointment
  updateAppointment: async (appointmentId: string, appointmentData: Partial<AppointmentFrontend>): Promise<AppointmentFrontend> => {
    const apiData = transformAppointmentFromFrontend(appointmentData)
    const response = await apiClient.put<Appointment>(`/appointments/${appointmentId}`, apiData)
    return transformAppointmentToFrontend(response.data)
  },

  // Update appointment status
  updateAppointmentStatus: async (appointmentId: string, status: string): Promise<AppointmentFrontend> => {
    const response = await apiClient.patch<Appointment>(`/appointments/${appointmentId}/status`, { status })
    return transformAppointmentToFrontend(response.data)
  },

  // Delete appointment
  deleteAppointment: async (appointmentId: string): Promise<Message> => {
    const response = await apiClient.delete<Message>(`/appointments/${appointmentId}`)
    return response.data
  },

  // Get doctor schedule
  getDoctorSchedule: async (doctorId: string, date?: string): Promise<any[]> => {
    const params = date ? `?date=${date}` : ''
    const response = await apiClient.get<any[]>(`/appointments/doctor/${doctorId}/schedule${params}`)
    return response.data
  },
}
