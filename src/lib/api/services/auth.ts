import apiClient from '../client'
import { 
  LoginRequest, 
  LoginResponse,
  UserLoginWith2FA,
  User, 
  Message, 
  TwoFASetup 
} from '../types'

export const authApi = {
  // Simple login with email/password
  login: async (credentials: LoginRequest): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>('/auth/login', {
      email: credentials.username, // Map username field to email for backend
      password: credentials.password
    })
    return response.data
  },

  // Login with 2FA (email + password + TOTP code)
  loginWith2FA: async (credentials: UserLoginWith2FA): Promise<LoginResponse> => {
    const response = await apiClient.post<LoginResponse>('/auth/login-2fa', credentials)
    return response.data
  },

  // Setup 2FA
  setupTwoFA: async (): Promise<TwoFASetup> => {
    const response = await apiClient.post<TwoFASetup>('/auth/setup-2fa')
    return response.data
  },

  // Enable 2FA
  enableTwoFA: async (token: string): Promise<Message> => {
    const response = await apiClient.post<Message>('/auth/enable-2fa', { 
      totp_token: token 
    })
    return response.data
  },

  // Disable 2FA
  disableTwoFA: async (): Promise<Message> => {
    const response = await apiClient.post<Message>('/auth/disable-2fa')
    return response.data
  },

  // Logout
  logout: async (): Promise<Message> => {
    const response = await apiClient.post<Message>('/auth/logout')
    return response.data
  },

  // Get current user
  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get<User>('/auth/me')
    return response.data
  },

  // Change password
  changePassword: async (currentPassword: string, newPassword: string): Promise<Message> => {
    const response = await apiClient.post<Message>('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword
    })
    return response.data
  },

  // Update account information
  updateAccount: async (firstName?: string, lastName?: string): Promise<User> => {
    const updateData: any = {}
    if (firstName !== undefined) updateData.first_name = firstName
    if (lastName !== undefined) updateData.last_name = lastName
    
    const response = await apiClient.put<User>('/auth/update-account', updateData)
    return response.data
  },
}
