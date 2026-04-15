"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { 
  CheckCircle2, 
  Clock, 
  Circle, 
  AlertTriangle,
  Calendar,
  User,
  FileText,
  Mail,
  Phone,
  MapPin
} from "lucide-react"
import { WorkflowStage, WorkflowStatusManager, WORKFLOW_STAGES } from "@/lib/workflow-status"
import { useAuth } from "@/lib/auth-context"

interface ClientStatusPageProps {
  requestId: string
  requestType?: 'pest_request' | 'card_request' | 'meeting_request'
}

export default function ClientStatusPage({ 
  requestId, 
  requestType = 'pest_request' 
}: ClientStatusPageProps) {
  const { user } = useAuth()
  const [requestDetails, setRequestDetails] = useState<any>(null)
  const [workflowHistory, setWorkflowHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchRequestDetails()
    fetchWorkflowHistory()
  }, [requestId])

  const fetchRequestDetails = async () => {
    try {
      const response = await fetch(`/api/${requestType.replace('_', '-')}s/${requestId}`)
      const result = await response.json()
      
      if (result.success) {
        setRequestDetails(result.data)
      }
    } catch (error) {
      console.error("[Client Status] Error fetching request details:", error)
    }
  }

  const fetchWorkflowHistory = async () => {
    try {
      const response = await fetch(`/api/${requestType.replace('_', '-')}s/${requestId}/workflow`)
      const result = await response.json()
      
      if (result.success) {
        setWorkflowHistory(result.data || [])
      }
    } catch (error) {
      console.error("[Client Status] Error fetching workflow history:", error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading request status...</p>
        </div>
      </div>
    )
  }

  if (!requestDetails) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Request Not Found</h3>
            <p className="text-gray-600">
              We couldn't find the request you're looking for. Please check your request ID and try again.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const currentStage = requestDetails.current_workflow_stage || 'submitted'
  const submittedDate = new Date(requestDetails.created_at)
  const progressPercentage = WorkflowStatusManager.getProgressPercentage(currentStage as WorkflowStage)
  const isOverdue = WorkflowStatusManager.isOverdue(currentStage as WorkflowStage, submittedDate)
  const estimatedCompletion = WorkflowStatusManager.calculateEstimatedCompletion(currentStage as WorkflowStage, submittedDate)
  const daysSinceSubmitted = Math.floor((Date.now() - submittedDate.getTime()) / (1000 * 60 * 60 * 24))
  
  const currentStageConfig = WorkflowStatusManager.getStageConfig(currentStage as WorkflowStage)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Request Status</h1>
              <p className="text-gray-600">Track your {requestType.replace('_', ' ')} request progress</p>
            </div>
            <Badge 
              variant={isOverdue ? "destructive" : "default"}
              className="text-sm"
            >
              {isOverdue && <AlertTriangle className="h-3 w-3 mr-1" />}
              {currentStageConfig.name}
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Status Card */}
          <div className="lg:col-span-2 space-y-6">
            {/* Progress Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Progress Overview
                </CardTitle>
                <CardDescription>
                  Your request is {progressPercentage}% complete
                </CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-6">
                {/* Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progress</span>
                    <span className="font-semibold">{progressPercentage}%</span>
                  </div>
                  <Progress 
                    value={progressPercentage} 
                    className={`w-full h-3 ${isOverdue ? '[&>div]:bg-red-500' : ''}`}
                  />
                </div>

                {/* Timeline */}
                <div className="space-y-4">
                  <h4 className="font-semibold">Timeline</h4>
                  
                  {WORKFLOW_STAGES.filter(stage => stage.clientVisible).map((stage, index) => {
                    const stageIndex = WORKFLOW_STAGES.findIndex(s => s.stage === stage.stage)
                    const currentStageIndex = WORKFLOW_STAGES.findIndex(s => s.stage === currentStage)
                    const isCompleted = stageIndex <= currentStageIndex
                    const isCurrent = stage.stage === currentStage
                    const historyEntry = workflowHistory.find(h => h.to_stage === stage.stage)
                    
                    return (
                      <div 
                        key={stage.stage} 
                        className={`flex items-start gap-4 p-4 rounded-lg border ${
                          isCurrent 
                            ? 'bg-blue-50 border-blue-200' 
                            : isCompleted 
                            ? 'bg-green-50 border-green-200' 
                            : 'bg-gray-50 border-gray-200'
                        }`}
                      >
                        <div className="mt-1">
                          {isCompleted ? (
                            <CheckCircle2 className={`h-6 w-6 ${
                              isCurrent ? 'text-blue-600' : 'text-green-600'
                            }`} />
                          ) : (
                            <Circle className="h-6 w-6 text-gray-400" />
                          )}
                        </div>
                        
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <h5 className={`font-medium ${
                              isCurrent ? 'text-blue-900' : isCompleted ? 'text-green-900' : 'text-gray-700'
                            }`}>
                              {stage.name}
                            </h5>
                            
                            {historyEntry && (
                              <div className="text-xs text-gray-500 flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {new Date(historyEntry.created_at).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                          
                          <p className={`text-sm ${
                            isCurrent ? 'text-blue-800' : isCompleted ? 'text-green-800' : 'text-gray-600'
                          }`}>
                            {stage.description}
                          </p>
                          
                          {historyEntry?.changed_by_name && (
                            <p className="text-xs text-gray-500 flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {historyEntry.changed_by_name}
                            </p>
                          )}
                          
                          {isCurrent && !isCompleted && (
                            <p className="text-xs text-blue-600 font-medium">
                              Expected: {stage.estimatedDays} day{stage.estimatedDays !== 1 ? 's' : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Current Status Message */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <h4 className="font-semibold text-blue-900 mb-2">What's Happening Now?</h4>
                  <p className="text-blue-800 mb-2">
                    {WorkflowStatusManager.getClientMessage(currentStage as WorkflowStage)}
                  </p>
                  <p className="text-sm text-blue-700">
                    {WorkflowStatusManager.getNextActionMessage(currentStage as WorkflowStage)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Request Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Request Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Request ID</p>
                  <p className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                    {requestDetails.id}
                  </p>
                </div>
                
                <Separator />
                
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Service Type</p>
                  <p className="text-sm">{requestDetails.service_type || 'Pest Control Service'}</p>
                </div>
                
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Location</p>
                  <p className="text-sm flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {requestDetails.location?.name || 'Not specified'}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Submitted</p>
                  <p className="text-sm flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {submittedDate.toLocaleDateString()}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">Days Elapsed</p>
                  <p className="text-sm">{daysSinceSubmitted} day{daysSinceSubmitted !== 1 ? 's' : ''}</p>
                </div>

                {!isOverdue && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700">Expected Completion</p>
                    <p className="text-sm">{estimatedCompletion.toLocaleDateString()}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Contact Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Need Help?</CardTitle>
                <CardDescription>
                  Contact us for updates or questions
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="h-4 w-4 text-gray-500" />
                  <span>support@qccgh.com</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="h-4 w-4 text-gray-500" />
                  <span>+233-571-461-114</span>
                </div>
                
                <Separator />
                
                <p className="text-xs text-gray-600">
                  Reference your Request ID ({requestDetails.id}) when contacting support.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
