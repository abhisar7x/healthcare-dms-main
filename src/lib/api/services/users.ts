import apiClient from '../client'
import { 
  User, 
  UserCreate, 
  UserUpdate, 
  PaginatedResponse, 
  UserFilters,
  Message 
} from '../types'

export const usersApi = {
  // Get all users with pagination and filters
  getUsers: async (filters: UserFilters = {}): Promise<PaginatedResponse<User>> => {
    const params = new URLSearchParams()
    
    if (filters.page) params.append('page', filters.page.toString())
    if (filters.size) params.append('size', filters.size.toString())
    if (filters.role) params.append('role', filters.role)
    if (filters.is_active !== undefined) params.append('is_active', filters.is_active.toString())
    if (filters.search) params.append('search', filters.search)
    
    const response = await apiClient.get<PaginatedResponse<User>>(`/users?${params}`)
    return response.data
  },

  // Get user by ID
  getUser: async (userId: string): Promise<User> => {
    const response = await apiClient.get<User>(`/users/${userId}`)
    return response.data
  },

  // Create new user
  createUser: async (userData: UserCreate): Promise<User> => {
    const response = await apiClient.post<User>('/users', userData)
    return response.data
  },

  // Update user
  updateUser: async (userId: string, userData: UserUpdate): Promise<User> => {
    const response = await apiClient.put<User>(`/users/${userId}`, userData)
    return response.data
  },

  // Delete user
  deleteUser: async (userId: string): Promise<Message> => {
    const response = await apiClient.delete<Message>(`/users/${userId}`)
    return response.data
  },

  // Get doctors list
  getDoctors: async (): Promise<User[]> => {
    const response = await apiClient.get<User[]>('/users/doctors')
    return response.data
  },

  // Activate user
  activateUser: async (userId: string): Promise<Message> => {
    const response = await apiClient.post<Message>(`/users/${userId}/activate`)
    return response.data
  },
}
