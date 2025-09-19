import apiClient from '../client'
import { 
  AuditLog, 
  AuditLogFrontend,
  PaginatedResponse, 
  AuditLogFilters 
} from '../types'
import {
  transformAuditLogToFrontend,
  transformAuditLogsToFrontend
} from '../transformers'

export const auditLogsApi = {
  // Get all audit logs with pagination and filters
  getAuditLogs: async (filters: AuditLogFilters = {}): Promise<{ items: AuditLogFrontend[], total: number, page: number, size: number, pages: number }> => {
    const params = new URLSearchParams()
    
    if (filters.page) params.append('page', filters.page.toString())
    if (filters.size) params.append('size', filters.size.toString())
    if (filters.user_id) params.append('user_id', filters.user_id)
    if (filters.action) params.append('action', filters.action)
    if (filters.entity) params.append('entity', filters.entity)  // Use 'entity' instead of 'entity_type'
    if (filters.date_from) params.append('date_from', filters.date_from)
    if (filters.date_to) params.append('date_to', filters.date_to)
    
    const response = await apiClient.get<PaginatedResponse<AuditLog>>(`/audit-logs?${params}`)
    
    return {
      ...response.data,
      items: transformAuditLogsToFrontend(response.data.items)
    }
  },

  // Get audit log by ID
  getAuditLog: async (logId: string): Promise<AuditLogFrontend> => {
    const response = await apiClient.get<AuditLog>(`/audit-logs/${logId}`)
    return transformAuditLogToFrontend(response.data)
  },

  // Get user audit logs
  getUserAuditLogs: async (userId: string, filters: AuditLogFilters = {}): Promise<{ items: AuditLogFrontend[], total: number, page: number, size: number, pages: number }> => {
    const params = new URLSearchParams()
    
    if (filters.page) params.append('page', filters.page.toString())
    if (filters.size) params.append('size', filters.size.toString())
    if (filters.action) params.append('action', filters.action)
    if (filters.entity) params.append('entity', filters.entity)  // Use 'entity' instead of 'entity_type'
    if (filters.date_from) params.append('date_from', filters.date_from)
    if (filters.date_to) params.append('date_to', filters.date_to)

    const response = await apiClient.get<PaginatedResponse<AuditLog>>(`/audit-logs/user/${userId}/logs?${params}`)

    return {
      ...response.data,
      items: transformAuditLogsToFrontend(response.data.items)
    }
  },

  // Get entity audit logs
  getEntityAuditLogs: async (entity: string, filters: AuditLogFilters = {}): Promise<{ items: AuditLogFrontend[], total: number, page: number, size: number, pages: number }> => {
    const params = new URLSearchParams()
    
    if (filters.page) params.append('page', filters.page.toString())
    if (filters.size) params.append('size', filters.size.toString())
    if (filters.action) params.append('action', filters.action)
    if (filters.date_from) params.append('date_from', filters.date_from)
    if (filters.date_to) params.append('date_to', filters.date_to)
    
    const response = await apiClient.get<PaginatedResponse<AuditLog>>(`/audit-logs/entity/${entity}?${params}`)
    
    return {
      ...response.data,
      items: transformAuditLogsToFrontend(response.data.items)
    }
  },

  // Get audit statistics
  getAuditStats: async (): Promise<any> => {
    const response = await apiClient.get<any>('/audit-logs/stats')
    return response.data
  },
}
