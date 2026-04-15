interface UserPermissions {
  canEdit: boolean
  canView: boolean
  canDelete: boolean
  canApprove: boolean
  canAssignTeam: boolean
  canChangeStatus: boolean
  canAddJCR: boolean
  canViewFinancials: boolean
  canEditFinancials: boolean
  canGenerateInvoice: boolean
  canProcessPayment: boolean
  restrictions: string[]
  allowedActions: string[]
}

interface PermissionContext {
  userRole: string
  userLocation: string
  itemStatus: string
  itemType: 'request' | 'estimate' | 'invoice' | 'payment'
  isCreator: boolean
  isApproved: boolean
  isInvoiceGenerated: boolean
  isPaid: boolean
  hodApproved: boolean
  directorApproved: boolean
  requiresApproval: boolean
}

export class PermissionManager {
  private static readonly ROLE_HIERARCHY = {
    'admin': 100,
    'director': 90,
    'hod': 80,
    'regional-accounts': 70,
    'head-office-marketing': 60,
    'regional-marketing': 50,
    'staff': 40,
    'client': 10
  } as const

  /**
   * Get comprehensive permissions for a user based on context
   */
  static getPermissions(context: PermissionContext): UserPermissions {
    const basePermissions: UserPermissions = {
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
    }

    // Admin can do everything
    if (context.userRole === 'admin') {
      return {
        ...basePermissions,
        canEdit: true,
        canView: true,
        canDelete: true,
        canApprove: true,
        canAssignTeam: true,
        canChangeStatus: true,
        canAddJCR: true,
        canViewFinancials: true,
        canEditFinancials: true,
        canGenerateInvoice: true,
        canProcessPayment: true,
        allowedActions: ['ALL_ACTIONS']
      }
    }

    // Get role-specific permissions
    const permissions = { ...basePermissions }
    
    switch (context.itemType) {
      case 'request':
        return this.getRequestPermissions(context, permissions)
      case 'estimate':
        return this.getEstimatePermissions(context, permissions)
      case 'invoice':
        return this.getInvoicePermissions(context, permissions)
      case 'payment':
        return this.getPaymentPermissions(context, permissions)
      default:
        return permissions
    }
  }

  /**
   * Pest Request Permissions
   */
  private static getRequestPermissions(context: PermissionContext, permissions: UserPermissions): UserPermissions {
    const { userRole, isCreator, hodApproved, itemStatus } = context

    // All staff can view requests
    permissions.canView = this.hasMinimumRole(userRole, 'staff')

    switch (userRole) {
      case 'director':
        permissions.canEdit = true
        permissions.canDelete = true
        permissions.canApprove = true
        permissions.canAssignTeam = true
        permissions.canChangeStatus = true
        permissions.canAddJCR = true
        permissions.allowedActions.push('FULL_ACCESS')
        break

      case 'hod':
        permissions.canEdit = !hodApproved
        permissions.canDelete = !hodApproved && itemStatus !== 'approved'
        permissions.canApprove = true
        permissions.canAssignTeam = true
        permissions.canChangeStatus = true
        permissions.canAddJCR = true
        permissions.allowedActions.push('HOD_MANAGEMENT')
        
        if (hodApproved) {
          permissions.restrictions.push('Request already approved by HOD')
        }
        break

      case 'head-office-marketing':
      case 'regional-marketing':
        permissions.canEdit = isCreator && !hodApproved
        permissions.canDelete = isCreator && !hodApproved && itemStatus === 'draft'
        permissions.canAssignTeam = hodApproved
        permissions.canChangeStatus = hodApproved
        permissions.canAddJCR = hodApproved
        permissions.allowedActions.push('POST_APPROVAL_UPDATES')
        
        if (!isCreator) {
          permissions.restrictions.push('Only request creator can edit')
        }
        if (hodApproved) {
          permissions.restrictions.push('Cannot modify HOD-approved requests')
          permissions.allowedActions.push('VIEW_ONLY_FINANCIAL_DATA')
        }
        break

      case 'regional-accounts':
        permissions.canView = true
        permissions.canAssignTeam = hodApproved
        permissions.canChangeStatus = hodApproved
        permissions.allowedActions.push('ACCOUNTS_PROCESSING')
        permissions.restrictions.push('Accounts cannot edit request details')
        break

      default:
        permissions.canView = isCreator
        permissions.canEdit = isCreator && !hodApproved
        permissions.restrictions.push('Limited to own requests only')
    }

    return permissions
  }

  /**
   * Estimate Permissions
   */
  private static getEstimatePermissions(context: PermissionContext, permissions: UserPermissions): UserPermissions {
    const { userRole, isCreator, isApproved, isInvoiceGenerated, hodApproved, directorApproved } = context

    // All staff can view estimates
    permissions.canView = this.hasMinimumRole(userRole, 'staff')
    permissions.canViewFinancials = this.hasMinimumRole(userRole, 'regional-marketing')

    switch (userRole) {
      case 'director':
        permissions.canEdit = !isInvoiceGenerated
        permissions.canDelete = !isApproved && !isInvoiceGenerated
        permissions.canApprove = true
        permissions.canEditFinancials = !isInvoiceGenerated
        permissions.canViewFinancials = true
        permissions.allowedActions.push('DIRECTOR_OVERRIDE')
        
        if (isInvoiceGenerated) {
          permissions.restrictions.push('Cannot edit - invoice already generated')
        }
        break

      case 'hod':
        permissions.canEdit = !isApproved && !isInvoiceGenerated
        permissions.canDelete = !isApproved && !isInvoiceGenerated
        permissions.canApprove = true
        permissions.canEditFinancials = !isApproved && !isInvoiceGenerated
        permissions.canViewFinancials = true
        permissions.allowedActions.push('HOD_APPROVAL')
        
        if (isApproved) {
          permissions.restrictions.push('Cannot edit approved estimates')
        }
        if (isInvoiceGenerated) {
          permissions.restrictions.push('Cannot edit - invoice generated')
        }
        break

      case 'head-office-marketing':
      case 'regional-marketing':
        permissions.canEdit = isCreator && !isApproved && !isInvoiceGenerated
        permissions.canDelete = isCreator && !isApproved && !isInvoiceGenerated
        permissions.canAddJCR = true
        permissions.canViewFinancials = true
        
        // Marketing can only edit non-financial data after approval
        if (isApproved || hodApproved) {
          permissions.canEditFinancials = false
          permissions.restrictions.push('Cannot edit financial data after approval')
          permissions.allowedActions.push('NON_FINANCIAL_UPDATES_ONLY')
        } else {
          permissions.canEditFinancials = isCreator
        }
        
        if (!isCreator) {
          permissions.restrictions.push('Only estimate creator can edit')
        }
        if (isInvoiceGenerated) {
          permissions.restrictions.push('Read-only - invoice generated')
        }
        break

      case 'regional-accounts':
        permissions.canView = true
        permissions.canViewFinancials = true
        permissions.canGenerateInvoice = isApproved
        permissions.allowedActions.push('INVOICE_GENERATION')
        permissions.restrictions.push('Accounts cannot edit estimates')
        
        if (!isApproved) {
          permissions.restrictions.push('Cannot generate invoice - not approved')
        }
        break

      default:
        permissions.canView = isCreator
        permissions.restrictions.push('Limited access')
    }

    return permissions
  }

  /**
   * Invoice Permissions
   */
  private static getInvoicePermissions(context: PermissionContext, permissions: UserPermissions): UserPermissions {
    const { userRole, isPaid } = context

    permissions.canView = this.hasMinimumRole(userRole, 'staff')
    permissions.canViewFinancials = this.hasMinimumRole(userRole, 'regional-accounts')

    switch (userRole) {
      case 'director':
        permissions.canEdit = !isPaid
        permissions.canDelete = !isPaid
        permissions.canViewFinancials = true
        permissions.canEditFinancials = !isPaid
        permissions.allowedActions.push('DIRECTOR_INVOICE_MANAGEMENT')
        break

      case 'hod':
        permissions.canView = true
        permissions.canViewFinancials = true
        permissions.allowedActions.push('HOD_INVOICE_REVIEW')
        permissions.restrictions.push('HOD cannot edit invoices')
        break

      case 'regional-accounts':
        permissions.canEdit = !isPaid
        permissions.canDelete = !isPaid
        permissions.canViewFinancials = true
        permissions.canEditFinancials = !isPaid
        permissions.canProcessPayment = true
        permissions.allowedActions.push('ACCOUNTS_INVOICE_MANAGEMENT')
        
        if (isPaid) {
          permissions.restrictions.push('Cannot edit paid invoices')
        }
        break

      case 'head-office-marketing':
      case 'regional-marketing':
        permissions.canView = true
        permissions.canViewFinancials = true
        permissions.allowedActions.push('INVOICE_VIEW_ONLY')
        permissions.restrictions.push('Marketing cannot edit invoices')
        break

      default:
        permissions.restrictions.push('No invoice access')
    }

    return permissions
  }

  /**
   * Payment Permissions
   */
  private static getPaymentPermissions(context: PermissionContext, permissions: UserPermissions): UserPermissions {
    const { userRole } = context

    permissions.canView = this.hasMinimumRole(userRole, 'regional-accounts')
    permissions.canViewFinancials = this.hasMinimumRole(userRole, 'regional-accounts')

    switch (userRole) {
      case 'director':
        permissions.canEdit = true
        permissions.canDelete = true
        permissions.canViewFinancials = true
        permissions.canProcessPayment = true
        permissions.allowedActions.push('DIRECTOR_PAYMENT_MANAGEMENT')
        break

      case 'hod':
        permissions.canView = true
        permissions.canViewFinancials = true
        permissions.allowedActions.push('PAYMENT_REVIEW')
        break

      case 'regional-accounts':
        permissions.canEdit = true
        permissions.canDelete = true
        permissions.canViewFinancials = true
        permissions.canProcessPayment = true
        permissions.allowedActions.push('ACCOUNTS_PAYMENT_PROCESSING')
        break

      default:
        permissions.restrictions.push('No payment access')
    }

    return permissions
  }

  /**
   * Check if user has minimum required role level
   */
  private static hasMinimumRole(userRole: string, requiredRole: string): boolean {
    const userLevel = this.ROLE_HIERARCHY[userRole as keyof typeof this.ROLE_HIERARCHY] || 0
    const requiredLevel = this.ROLE_HIERARCHY[requiredRole as keyof typeof this.ROLE_HIERARCHY] || 0
    return userLevel >= requiredLevel
  }

  /**
   * Get user-friendly permission summary
   */
  static getPermissionSummary(permissions: UserPermissions): string {
    if (permissions.allowedActions.includes('ALL_ACTIONS')) {
      return 'Full administrative access'
    }

    const actions = []
    if (permissions.canEdit) actions.push('edit')
    if (permissions.canApprove) actions.push('approve')
    if (permissions.canViewFinancials) actions.push('view financials')
    if (permissions.canEditFinancials) actions.push('edit financials')
    
    if (actions.length === 0) return 'View only access'
    
    let summary = `Can ${actions.join(', ')}`
    
    if (permissions.restrictions.length > 0) {
      summary += `. Restrictions: ${permissions.restrictions.join(', ')}`
    }
    
    return summary
  }

  /**
   * Check if specific action is allowed
   */
  static canPerformAction(permissions: UserPermissions, action: string): boolean {
    if (permissions.allowedActions.includes('ALL_ACTIONS')) return true
    
    const actionMap: Record<string, keyof Omit<UserPermissions, 'restrictions' | 'allowedActions'>> = {
      'edit': 'canEdit',
      'view': 'canView',
      'delete': 'canDelete',
      'approve': 'canApprove',
      'assign_team': 'canAssignTeam',
      'change_status': 'canChangeStatus',
      'add_jcr': 'canAddJCR',
      'view_financials': 'canViewFinancials',
      'edit_financials': 'canEditFinancials',
      'generate_invoice': 'canGenerateInvoice',
      'process_payment': 'canProcessPayment'
    }
    
    const permissionKey = actionMap[action]
    return permissionKey ? permissions[permissionKey] : false
  }
}

export type { UserPermissions, PermissionContext }
