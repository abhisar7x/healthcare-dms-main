import axios, { AxiosInstance, AxiosError, AxiosResponse } from 'axios'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/authStore'

// API Base URL - should come from environment variables
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().auth.accessToken
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    
    // Add request ID for tracking
    config.headers['X-Request-ID'] = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    // Log requests in development
    if (import.meta.env.VITE_ENVIRONMENT === 'development') {
      console.log(`🔥 API Request: ${config.method?.toUpperCase()} ${config.url}`, {
        headers: config.headers,
        data: config.data
      })
    }
    
    return config
  },
  (error) => {
    console.error('Request interceptor error:', error)
    return Promise.reject(error)
  }
)

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // Log successful responses in development
    if (import.meta.env.VITE_ENVIRONMENT === 'development') {
      console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url}`, {
        status: response.status,
        data: response.data
      })
    }
    return response
  },
  (error: AxiosError) => {
    // Log errors in development
    if (import.meta.env.VITE_ENVIRONMENT === 'development') {
      console.error(`❌ API Error: ${error.config?.method?.toUpperCase()} ${error.config?.url}`, {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message
      })
    }

    // Handle different error status codes
    if (error.response?.status === 401) {
      // Token expired or invalid - but be more careful about when to logout
      const authStore = useAuthStore.getState()
      if (authStore.auth.accessToken) {
        // Only logout if this is not a login/auth endpoint and we have a token
        const isAuthEndpoint = error.config?.url?.includes('/auth/') || 
                              error.config?.url?.includes('/login') ||
                              error.config?.url?.includes('/verify-2fa')
        
        if (!isAuthEndpoint) {
          console.warn('Received 401 on authenticated request')
          console.log('Request details:', {
            url: error.config?.url,
            method: error.config?.method,
            hasToken: !!authStore.auth.accessToken,
            isAuthenticated: authStore.auth.isAuthenticated()
          })
          
          // Only reset if we're truly authenticated and this is a real auth failure
          if (authStore.auth.isAuthenticated()) {
            console.warn('Logging out user due to 401 response')
            authStore.auth.reset()
            toast.error('Session expired. Please log in again.')
            // Only redirect if not already on auth page
            if (!window.location.pathname.includes('/sign-in') && 
                !window.location.pathname.includes('/otp') &&
                !window.location.pathname.includes('/forgot-password')) {
              setTimeout(() => {
                window.location.href = '/sign-in'
              }, 1000)
            }
          }
        }
      }
    } else if (error.response?.status === 403) {
      toast.error('Access forbidden. You do not have permission for this action.')
    } else if (error.response?.status === 404) {
      toast.error('Resource not found.')
    } else if (error.response?.status === 422) {
      // Handle validation errors
      const errorData = error.response.data as any
      if (errorData?.detail) {
        if (Array.isArray(errorData.detail)) {
          errorData.detail.forEach((err: any) => {
            toast.error(`${err.loc?.join(' → ')}: ${err.msg}`)
          })
        } else if (typeof errorData.detail === 'string') {
          // Check for 2FA requirement
          if (errorData.detail === '2FA required' || error.response.headers?.['x-2fa-required']) {
            return Promise.reject({ ...error, requiresTwoFA: true })
          }
          toast.error(errorData.detail)
        }
      } else {
        toast.error('Validation error occurred.')
      }
    } else if (error.response?.status === 429) {
      toast.error('Too many requests. Please wait a moment and try again.')
    } else if (error.response?.status === 500) {
      toast.error('Internal server error. Please try again later.')
    } else if (error.response?.status === 503) {
      toast.error('Service temporarily unavailable. Please try again later.')
    } else if (error.code === 'ECONNABORTED') {
      toast.error('Request timeout. Please check your connection and try again.')
    } else if (error.code === 'ERR_NETWORK') {
      toast.error('Network error. Please check your internet connection.')
    } else if (!error.response) {
      toast.error('Unable to connect to server. Please check your connection.')
    } else {
      // Generic error
      const errorMessage = (error.response?.data as any)?.detail || error.message || 'An unexpected error occurred'
      toast.error(errorMessage)
    }
    
    return Promise.reject(error)
  }
)

// Utility function to check if backend is healthy
export const checkBackendHealth = async (): Promise<boolean> => {
  try {
    const response = await axios.get(`${API_BASE_URL}/health`, { timeout: 5000 })
    return response.status === 200
  } catch (error) {
    console.warn('Backend health check failed:', error)
    return false
  }
}

// Utility function to check authentication status
export const checkAuthStatus = async (): Promise<boolean> => {
  try {
    const token = useAuthStore.getState().auth.accessToken
    if (!token) return false
    
    const response = await apiClient.get('/auth/me')
    return response.status === 200
  } catch (error) {
    return false
  }
}

export default apiClient
