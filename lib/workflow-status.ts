// Workflow Status Management System
// This system tracks the complete lifecycle of pest requests from submission to payment completion

export interface WorkflowStatus {
  // Core stages
  requestSubmitted: boolean
  hodApproved: boolean
  marketingAssigned: boolean
  estimateCreated: boolean
  estimateApproved: boolean
  invoiceGenerated: boolean
  invoiceSent: boolean
  paymentReceived: boolean
  paymentCompleted: boolean
  
  // Detailed status information
  currentStage: WorkflowStage
  currentStageDate: Date | null
  estimatedCompletionDate: Date | null
  
  // Stage history
  stageHistory: WorkflowStageHistory[]
  
  // Next action required
  nextAction: string | null
  nextActionBy: 'client' | 'marketing' | 'accounts' | 'hod' | null
  
  // Timeline estimates
  estimatedDays: number
  daysSinceSubmitted: number
  isOverdue: boolean
}

export interface WorkflowStageHistory {
  stage: WorkflowStage
  date: Date
  performedBy: string
  performedByName: string
  notes?: string
}

export type WorkflowStage = 
  | 'submitted'           // Request submitted by client/staff
  | 'pending_hod'         // Awaiting HOD approval
  | 'hod_approved'        // HOD approved, ready for assignment
  | 'assigned'            // Assigned to marketing staff
  | 'estimate_draft'      // Estimate being created
  | 'estimate_pending'    // Estimate awaiting approval
  | 'estimate_approved'   // Estimate approved, ready for invoicing
  | 'invoice_generated'   // Invoice created
  | 'invoice_sent'        // Invoice sent to client
  | 'payment_partial'     // Partial payment received
  | 'payment_completed'   // Payment completed
  | 'completed'           // All done

export interface WorkflowConfig {
  stage: WorkflowStage
  name: string
  description: string
  estimatedDays: number
  nextAction: string
  nextActionBy: 'client' | 'marketing' | 'accounts' | 'hod'
  clientVisible: boolean
  staffVisible: boolean
}

export const WORKFLOW_STAGES: WorkflowConfig[] = [
  {
    stage: 'submitted',
    name: 'Request Submitted',
    description: 'Your pest control request has been submitted and is under review',
    estimatedDays: 1,
    nextAction: 'HOD review and approval',
    nextActionBy: 'hod',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'pending_hod',
    name: 'Pending HOD Approval',
    description: 'Request is awaiting approval from Head of Department',
    estimatedDays: 2,
    nextAction: 'HOD approval required',
    nextActionBy: 'hod',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'hod_approved',
    name: 'HOD Approved',
    description: 'Request approved, awaiting marketing staff assignment',
    estimatedDays: 1,
    nextAction: 'Marketing staff assignment',
    nextActionBy: 'marketing',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'assigned',
    name: 'Marketing Assigned',
    description: 'Assigned to marketing staff for estimate preparation',
    estimatedDays: 3,
    nextAction: 'Estimate creation',
    nextActionBy: 'marketing',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'estimate_draft',
    name: 'Estimate Being Prepared',
    description: 'Marketing team is preparing your cost estimate',
    estimatedDays: 2,
    nextAction: 'Complete estimate',
    nextActionBy: 'marketing',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'estimate_pending',
    name: 'Estimate Pending Approval',
    description: 'Estimate created, awaiting management approval',
    estimatedDays: 2,
    nextAction: 'Estimate approval',
    nextActionBy: 'hod',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'estimate_approved',
    name: 'Estimate Approved',
    description: 'Estimate approved, ready for invoice generation',
    estimatedDays: 1,
    nextAction: 'Invoice generation',
    nextActionBy: 'accounts',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'invoice_generated',
    name: 'Invoice Generated',
    description: 'Invoice created and ready to be sent',
    estimatedDays: 1,
    nextAction: 'Send invoice to client',
    nextActionBy: 'accounts',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'invoice_sent',
    name: 'Invoice Sent',
    description: 'Invoice sent to client, awaiting payment',
    estimatedDays: 30,
    nextAction: 'Payment by client',
    nextActionBy: 'client',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'payment_partial',
    name: 'Partial Payment Received',
    description: 'Partial payment received, balance outstanding',
    estimatedDays: 15,
    nextAction: 'Complete payment',
    nextActionBy: 'client',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'payment_completed',
    name: 'Payment Completed',
    description: 'Payment completed, service can commence',
    estimatedDays: 0,
    nextAction: 'Service delivery',
    nextActionBy: 'marketing',
    clientVisible: true,
    staffVisible: true
  },
  {
    stage: 'completed',
    name: 'Completed',
    description: 'Request completed successfully',
    estimatedDays: 0,
    nextAction: 'None',
    nextActionBy: 'client',
    clientVisible: true,
    staffVisible: true
  }
]

export class WorkflowStatusManager {
  static getCurrentStage(workflowStatus: Partial<WorkflowStatus>): WorkflowStage {
    if (workflowStatus.paymentCompleted) return 'completed'
    if (workflowStatus.paymentReceived && !workflowStatus.paymentCompleted) return 'payment_partial'
    if (workflowStatus.invoiceSent) return 'invoice_sent'
    if (workflowStatus.invoiceGenerated) return 'invoice_generated'
    if (workflowStatus.estimateApproved) return 'estimate_approved'
    if (workflowStatus.estimateCreated && !workflowStatus.estimateApproved) return 'estimate_pending'
    if (workflowStatus.marketingAssigned) return 'assigned'
    if (workflowStatus.hodApproved) return 'hod_approved'
    if (workflowStatus.requestSubmitted) return 'submitted'
    
    return 'submitted'
  }

  static getStageConfig(stage: WorkflowStage): WorkflowConfig {
    return WORKFLOW_STAGES.find(s => s.stage === stage) || WORKFLOW_STAGES[0]
  }

  static calculateEstimatedCompletion(currentStage: WorkflowStage, submittedDate: Date): Date {
    const currentStageIndex = WORKFLOW_STAGES.findIndex(s => s.stage === currentStage)
    const remainingStages = WORKFLOW_STAGES.slice(currentStageIndex)
    const totalRemainingDays = remainingStages.reduce((sum, stage) => sum + stage.estimatedDays, 0)
    
    const estimatedDate = new Date(submittedDate)
    estimatedDate.setDate(estimatedDate.getDate() + totalRemainingDays)
    return estimatedDate
  }

  static isOverdue(currentStage: WorkflowStage, submittedDate: Date): boolean {
    const currentStageIndex = WORKFLOW_STAGES.findIndex(s => s.stage === currentStage)
    const completedStages = WORKFLOW_STAGES.slice(0, currentStageIndex + 1)
    const expectedDays = completedStages.reduce((sum, stage) => sum + stage.estimatedDays, 0)
    
    const daysSinceSubmitted = Math.floor((Date.now() - submittedDate.getTime()) / (1000 * 60 * 60 * 24))
    return daysSinceSubmitted > expectedDays + 2 // Allow 2-day buffer
  }

  static getProgressPercentage(currentStage: WorkflowStage): number {
    const currentStageIndex = WORKFLOW_STAGES.findIndex(s => s.stage === currentStage)
    return Math.round(((currentStageIndex + 1) / WORKFLOW_STAGES.length) * 100)
  }

  static getClientMessage(stage: WorkflowStage): string {
    const config = this.getStageConfig(stage)
    return config.description
  }

  static getNextActionMessage(stage: WorkflowStage): string {
    const config = this.getStageConfig(stage)
    return `Next: ${config.nextAction}`
  }
}

// Status update functions for API endpoints
export async function updateWorkflowStatus(
  requestId: string,
  newStage: WorkflowStage,
  performedBy: string,
  performedByName: string,
  notes?: string
) {
  // This will be implemented to update the database
  // and send notifications as needed
  
  const stageHistory = {
    stage: newStage,
    date: new Date(),
    performedBy,
    performedByName,
    notes
  }
  
  console.log(`[Workflow] ${requestId} moved to ${newStage} by ${performedByName}`)
  
  // TODO: Update database
  // TODO: Send notifications
  // TODO: Update audit trail
  
  return stageHistory
}

export function createInitialWorkflowStatus(requestId: string, submittedBy: string): WorkflowStatus {
  return {
    requestSubmitted: true,
    hodApproved: false,
    marketingAssigned: false,
    estimateCreated: false,
    estimateApproved: false,
    invoiceGenerated: false,
    invoiceSent: false,
    paymentReceived: false,
    paymentCompleted: false,
    currentStage: 'submitted',
    currentStageDate: new Date(),
    estimatedCompletionDate: WorkflowStatusManager.calculateEstimatedCompletion('submitted', new Date()),
    stageHistory: [{
      stage: 'submitted',
      date: new Date(),
      performedBy: submittedBy,
      performedByName: 'Client/Staff',
      notes: 'Initial request submitted'
    }],
    nextAction: 'HOD review and approval',
    nextActionBy: 'hod',
    estimatedDays: 7,
    daysSinceSubmitted: 0,
    isOverdue: false
  }
}
