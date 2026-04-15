"use client"

import { useState, useEffect } from 'react'
import { PermissionManager, UserPermissions, PermissionContext } from '@/lib/permission-manager'
import { useAuth } from '@/lib/auth-context'

interface UsePermissionsOptions {
  itemType: 'request' | 'estimate' | 'invoice' | 'payment'
  itemId?: string
  itemStatus?: string
  itemData?: {
    createdBy?: string
    approvedBy?: string
    hodApproved?: boolean
    directorApproved?: boolean
    isInvoiceGenerated?: boolean
    isPaid?: boolean
    requiresApproval?: boolean
  }
}

interface UsePermissionsReturn {
  permissions: UserPermissions
  loading: boolean
  error: string | null
  canPerformAction: (action: string) => boolean
  getRestrictionMessage: () => string | null
  refresh: () => void
}

export function usePermissions(options: UsePermissionsOptions): UsePermissionsReturn {
  const { user, userProfile } = useAuth()
  const [permissions, setPermissions] = useState<UserPermissions>({
    canEdit: false,
    canView: false,
    canDelete: false,
    canApprove: false,
    canAssignTeam: false,
    canChangeStatus: false,
    canAddJCR: false,
    canViewFinancials: false,
    canEditFinancials: false,
    canGenerateInvoice: false,
    canProcessPayment: false,
    restrictions: [],
    allowedActions: []
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const calculatePermissions = () => {
    if (!user || !userProfile) {
      setLoading(false)
      return
    }

    try {
      const context: PermissionContext = {
        userRole: userProfile.role || 'staff',
        userLocation: userProfile.location || '',
        itemStatus: options.itemStatus || 'draft',
        itemType: options.itemType,
        isCreator: options.itemData?.createdBy === user.id,
        isApproved: !!options.itemData?.approvedBy,
        isInvoiceGenerated: !!options.itemData?.isInvoiceGenerated,
        isPaid: !!options.itemData?.isPaid,
        hodApproved: !!options.itemData?.hodApproved,
        directorApproved: !!options.itemData?.directorApproved,
        requiresApproval: !!options.itemData?.requiresApproval
      }

      const calculatedPermissions = PermissionManager.getPermissions(context)
      setPermissions(calculatedPermissions)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to calculate permissions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    calculatePermissions()
  }, [user, userProfile, options.itemStatus, options.itemData, options.itemType])

  const canPerformAction = (action: string): boolean => {
    return PermissionManager.canPerformAction(permissions, action)
  }

  const getRestrictionMessage = (): string | null => {
    if (permissions.restrictions.length === 0) return null
    return permissions.restrictions.join('. ')
  }

  return {
    permissions,
    loading,
    error,
    canPerformAction,
    getRestrictionMessage,
    refresh: calculatePermissions
  }
}

// Component wrapper for permission-based rendering
interface PermissionGuardProps {
  children: React.ReactNode
  fallback?: React.ReactNode
  action?: string
  permissions?: UserPermissions
  requireAll?: boolean // If multiple actions, require all to be true
  actions?: string[]
}

export function PermissionGuard({ 
  children, 
  fallback = null, 
  action, 
  actions = [], 
  permissions,
  requireAll = false 
}: PermissionGuardProps) {
  if (!permissions) return <>{fallback}</>

  const actionsToCheck = action ? [action] : actions

  if (actionsToCheck.length === 0) {
    // No specific actions - just check if user has any access
    return permissions.canView ? <>{children}</> : <>{fallback}</>
  }

  const results = actionsToCheck.map(act => PermissionManager.canPerformAction(permissions, act))
  
  const hasAccess = requireAll 
    ? results.every(Boolean)  // All must be true
    : results.some(Boolean)   // At least one must be true

  return hasAccess ? <>{children}</> : <>{fallback}</>
}

// Hook for simple permission checks without complex context
export function useSimplePermissions(userRole: string) {
  const isAdmin = userRole === 'admin'
  const isDirector = userRole === 'director' || isAdmin
  const isHOD = userRole === 'hod' || isDirector
  const isAccounts = userRole === 'regional-accounts' || isHOD
  const isMarketing = userRole?.includes('marketing') || isHOD
  const isStaff = userRole === 'staff' || isMarketing

  return {
    isAdmin,
    isDirector,
    isHOD,
    isAccounts,
    isMarketing,
    isStaff,
    hasMinimumRole: (requiredRole: string) => {
      const hierarchy = {
        'admin': 100,
        'director': 90,
        'hod': 80,
        'regional-accounts': 70,
        'marketing': 60,
        'staff': 40
      } as const

      const userLevel = hierarchy[userRole as keyof typeof hierarchy] || 0
      const requiredLevel = hierarchy[requiredRole as keyof typeof hierarchy] || 0
      return userLevel >= requiredLevel
    }
  }
}
