"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Crown, 
  Shield, 
  Plus, 
  CheckCircle, 
  XCircle, 
  Calendar,
  DollarSign,
  FileText,
  AlertTriangle,
  Eye,
  Percent,
  UserCheck,
  Clock
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"

interface TopManagementProtocol {
  id: string
  client_name: string
  client_email: string
  business_name?: string
  protocol_type: 'tax_waiver' | 'discount_protocol' | 'vip_service' | 'special_terms'
  waiver_percentage?: number
  discount_percentage?: number
  protocol_details?: any
  approved_by: string
  director_approved_by?: string
  director_approval_date?: string
  created_at: string
  expires_at?: string
  is_active: boolean
  audit_notes?: string
}

interface ProtocolApplication {
  estimate_id: string
  jcr_number: string
  client_name: string
  amount: number
  status: string
}

export default function TopManagementProtocolDashboard() {
  const [protocols, setProtocols] = useState<TopManagementProtocol[]>([])
  const [applications, setApplications] = useState<ProtocolApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [createDialog, setCreateDialog] = useState(false)
  const [approvalDialog, setApprovalDialog] = useState(false)
  const [selectedProtocol, setSelectedProtocol] = useState<TopManagementProtocol | null>(null)
  const { toast } = useToast()
  const { user, userProfile } = useAuth()

  const isDirector = userProfile?.role === 'director' || userProfile?.role === 'admin'
  const isHOD = userProfile?.role === 'hod' || isDirector

  useEffect(() => {
    fetchProtocols()
    fetchApplications()
  }, [])

  const fetchProtocols = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/top-management-protocols')
      const result = await response.json()

      if (result.success) {
        setProtocols(result.data || [])
      } else {
        throw new Error(result.error || 'Failed to fetch protocols')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load protocols"
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchApplications = async () => {
    try {
      const response = await fetch('/api/top-management-protocols/applications')
      const result = await response.json()

      if (result.success) {
        setApplications(result.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch applications:', error)
    }
  }

  const handleApproveProtocol = async (protocolId: string, approvalNotes: string = '') => {
    try {
      const response = await fetch(`/api/top-management-protocols/${protocolId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          approval_notes: approvalNotes
        })
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Protocol Approved",
          description: "Top management protocol has been approved successfully"
        })
        
        setApprovalDialog(false)
        setSelectedProtocol(null)
        fetchProtocols()
      } else {
        throw new Error(result.error || 'Failed to approve protocol')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Approval Failed",
        description: error.message || "Failed to approve protocol"
      })
    }
  }

  const getProtocolTypeIcon = (type: string) => {
    switch (type) {
      case 'tax_waiver': return <Percent className="h-4 w-4" />
      case 'discount_protocol': return <DollarSign className="h-4 w-4" />
      case 'vip_service': return <Crown className="h-4 w-4" />
      case 'special_terms': return <FileText className="h-4 w-4" />
      default: return <Shield className="h-4 w-4" />
    }
  }

  const getProtocolTypeName = (type: string) => {
    switch (type) {
      case 'tax_waiver': return 'Tax Waiver'
      case 'discount_protocol': return 'Special Discount'
      case 'vip_service': return 'VIP Service'
      case 'special_terms': return 'Special Terms'
      default: return type
    }
  }

  const getProtocolTypeColor = (type: string) => {
    switch (type) {
      case 'tax_waiver': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'discount_protocol': return 'bg-green-100 text-green-800 border-green-200'
      case 'vip_service': return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'special_terms': return 'bg-orange-100 text-orange-800 border-orange-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  const pendingApprovals = protocols.filter(p => !p.director_approved_by)
  const activeProtocols = protocols.filter(p => p.director_approved_by && p.is_active)

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading protocols...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center space-x-2">
            <Crown className="h-8 w-8 text-purple-600" />
            <span>Top Management Protocols</span>
          </h1>
          <p className="text-muted-foreground">
            Manage tax waivers, special discounts, and VIP services for top management clients
          </p>
        </div>
        <div className="flex items-center space-x-2">
          {isDirector && (
            <Badge className="bg-purple-100 text-purple-800 border-purple-200">
              <Shield className="h-3 w-3 mr-1" />
              Director Access
            </Badge>
          )}
          {isHOD && (
            <Dialog open={createDialog} onOpenChange={setCreateDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Protocol
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <CreateProtocolForm 
                  onSuccess={() => {
                    setCreateDialog(false)
                    fetchProtocols()
                  }}
                  onCancel={() => setCreateDialog(false)}
                />
              </DialogContent>
            </Dialog>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center p-6">
            <Crown className="h-8 w-8 text-purple-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Active Protocols</p>
              <p className="text-2xl font-bold">{activeProtocols.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <Clock className="h-8 w-8 text-orange-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Pending Approval</p>
              <p className="text-2xl font-bold">{pendingApprovals.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <Percent className="h-8 w-8 text-blue-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Tax Waivers</p>
              <p className="text-2xl font-bold">
                {protocols.filter(p => p.protocol_type === 'tax_waiver').length}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <DollarSign className="h-8 w-8 text-green-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Applications</p>
              <p className="text-2xl font-bold">{applications.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Protocol Tabs */}
      <Tabs defaultValue="active" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="active">Active Protocols ({activeProtocols.length})</TabsTrigger>
          <TabsTrigger value="pending">Pending Approval ({pendingApprovals.length})</TabsTrigger>
          <TabsTrigger value="applications">Applications ({applications.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="space-y-4">
          <ProtocolList 
            protocols={activeProtocols}
            showApprovalButton={false}
            isDirector={isDirector}
            onApprove={() => {}}
          />
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          <ProtocolList 
            protocols={pendingApprovals}
            showApprovalButton={isDirector}
            isDirector={isDirector}
            onApprove={(protocol) => {
              setSelectedProtocol(protocol)
              setApprovalDialog(true)
            }}
          />
        </TabsContent>

        <TabsContent value="applications" className="space-y-4">
          <ApplicationsList applications={applications} />
        </TabsContent>
      </Tabs>

      {/* Director Approval Dialog */}
      <Dialog open={approvalDialog} onOpenChange={setApprovalDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Protocol</DialogTitle>
            <DialogDescription>
              Approve this top management protocol for {selectedProtocol?.client_name}
            </DialogDescription>
          </DialogHeader>
          
          <DirectorApprovalForm 
            protocol={selectedProtocol}
            onApprove={handleApproveProtocol}
            onCancel={() => setApprovalDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface ProtocolListProps {
  protocols: TopManagementProtocol[]
  showApprovalButton: boolean
  isDirector: boolean
  onApprove: (protocol: TopManagementProtocol) => void
}

function ProtocolList({ protocols, showApprovalButton, isDirector, onApprove }: ProtocolListProps) {
  const getProtocolTypeIcon = (type: string) => {
    switch (type) {
      case 'tax_waiver': return <Percent className="h-4 w-4" />
      case 'discount_protocol': return <DollarSign className="h-4 w-4" />
      case 'vip_service': return <Crown className="h-4 w-4" />
      case 'special_terms': return <FileText className="h-4 w-4" />
      default: return <Shield className="h-4 w-4" />
    }
  }

  const getProtocolTypeName = (type: string) => {
    switch (type) {
      case 'tax_waiver': return 'Tax Waiver'
      case 'discount_protocol': return 'Special Discount'
      case 'vip_service': return 'VIP Service'
      case 'special_terms': return 'Special Terms'
      default: return type
    }
  }

  const getProtocolTypeColor = (type: string) => {
    switch (type) {
      case 'tax_waiver': return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'discount_protocol': return 'bg-green-100 text-green-800 border-green-200'
      case 'vip_service': return 'bg-purple-100 text-purple-800 border-purple-200'
      case 'special_terms': return 'bg-orange-100 text-orange-800 border-orange-200'
      default: return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }

  if (protocols.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <div className="text-center">
            <Crown className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Protocols Found</h3>
            <p className="text-muted-foreground">
              No protocols in this category yet.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {protocols.map((protocol) => (
        <Card key={protocol.id} className="border-l-4 border-l-purple-500">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-full bg-purple-100">
                  {getProtocolTypeIcon(protocol.protocol_type)}
                </div>
                <div>
                  <CardTitle className="text-lg">{protocol.business_name || protocol.client_name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{protocol.client_email}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Badge className={getProtocolTypeColor(protocol.protocol_type)}>
                  {getProtocolTypeName(protocol.protocol_type)}
                </Badge>
                {protocol.director_approved_by ? (
                  <Badge className="bg-green-100 text-green-800 border-green-200">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Approved
                  </Badge>
                ) : (
                  <Badge className="bg-orange-100 text-orange-800 border-orange-200">
                    <Clock className="h-3 w-3 mr-1" />
                    Pending
                  </Badge>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {protocol.waiver_percentage && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Tax Waiver</p>
                  <p className="text-lg font-semibold text-blue-600">
                    {protocol.waiver_percentage}%
                  </p>
                </div>
              )}
              
              {protocol.discount_percentage && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Special Discount</p>
                  <p className="text-lg font-semibold text-green-600">
                    {protocol.discount_percentage}%
                  </p>
                </div>
              )}
              
              <div>
                <p className="text-sm font-medium text-muted-foreground">Created</p>
                <p className="flex items-center">
                  <Calendar className="h-4 w-4 mr-1" />
                  {new Date(protocol.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {protocol.director_approval_date && (
              <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                <p className="text-sm font-medium text-green-800">Director Approval</p>
                <p className="text-sm text-green-700">
                  Approved on: {new Date(protocol.director_approval_date).toLocaleDateString()}
                </p>
              </div>
            )}

            {protocol.audit_notes && (
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-800">Notes</p>
                <p className="text-sm text-gray-700">{protocol.audit_notes}</p>
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {protocol.expires_at && (
                  <div className="flex items-center text-amber-600 text-sm">
                    <AlertTriangle className="h-4 w-4 mr-1" />
                    Expires: {new Date(protocol.expires_at).toLocaleDateString()}
                  </div>
                )}
              </div>
              
              <div className="flex items-center space-x-2">
                <Button variant="outline" size="sm">
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </Button>
                
                {showApprovalButton && (
                  <Button 
                    size="sm"
                    className="bg-purple-600 hover:bg-purple-700"
                    onClick={() => onApprove(protocol)}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

interface ApplicationsListProps {
  applications: ProtocolApplication[]
}

function ApplicationsList({ applications }: ApplicationsListProps) {
  if (applications.length === 0) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-16">
          <div className="text-center">
            <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Applications Found</h3>
            <p className="text-muted-foreground">
              No protocol applications yet.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {applications.map((app) => (
        <Card key={app.estimate_id}>
          <CardContent className="flex items-center justify-between p-6">
            <div className="flex items-center space-x-4">
              <FileText className="h-8 w-8 text-blue-500" />
              <div>
                <p className="font-medium">{app.client_name}</p>
                <p className="text-sm text-muted-foreground">JCR: {app.jcr_number}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="font-medium">GHS {app.amount.toFixed(2)}</p>
                <p className="text-sm text-muted-foreground">{app.status}</p>
              </div>
              <Button variant="outline" size="sm">
                <Eye className="h-4 w-4 mr-2" />
                View
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

interface CreateProtocolFormProps {
  onSuccess: () => void
  onCancel: () => void
}

function CreateProtocolForm({ onSuccess, onCancel }: CreateProtocolFormProps) {
  const [formData, setFormData] = useState({
    client_name: '',
    client_email: '',
    business_name: '',
    protocol_type: 'tax_waiver' as const,
    waiver_percentage: '',
    discount_percentage: '',
    audit_notes: '',
    expires_at: ''
  })
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await fetch('/api/top-management-protocols', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Protocol Created",
          description: "Top management protocol created and sent for director approval"
        })
        onSuccess()
      } else {
        throw new Error(result.error || 'Failed to create protocol')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Creation Failed",
        description: error.message || "Failed to create protocol"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Create Top Management Protocol</DialogTitle>
        <DialogDescription>
          Create a new protocol for top management clients (requires director approval)
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="client_name">Client Name *</Label>
          <Input
            id="client_name"
            value={formData.client_name}
            onChange={(e) => setFormData({...formData, client_name: e.target.value})}
            required
          />
        </div>
        <div>
          <Label htmlFor="client_email">Client Email *</Label>
          <Input
            id="client_email"
            type="email"
            value={formData.client_email}
            onChange={(e) => setFormData({...formData, client_email: e.target.value})}
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="business_name">Business Name</Label>
        <Input
          id="business_name"
          value={formData.business_name}
          onChange={(e) => setFormData({...formData, business_name: e.target.value})}
        />
      </div>

      <div>
        <Label htmlFor="protocol_type">Protocol Type *</Label>
        <Select value={formData.protocol_type} onValueChange={(value: any) => setFormData({...formData, protocol_type: value})}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="tax_waiver">Tax Waiver</SelectItem>
            <SelectItem value="discount_protocol">Special Discount</SelectItem>
            <SelectItem value="vip_service">VIP Service</SelectItem>
            <SelectItem value="special_terms">Special Terms</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {formData.protocol_type === 'tax_waiver' && (
          <div>
            <Label htmlFor="waiver_percentage">Tax Waiver %</Label>
            <Input
              id="waiver_percentage"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={formData.waiver_percentage}
              onChange={(e) => setFormData({...formData, waiver_percentage: e.target.value})}
            />
          </div>
        )}
        
        {formData.protocol_type === 'discount_protocol' && (
          <div>
            <Label htmlFor="discount_percentage">Discount %</Label>
            <Input
              id="discount_percentage"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={formData.discount_percentage}
              onChange={(e) => setFormData({...formData, discount_percentage: e.target.value})}
            />
          </div>
        )}

        <div>
          <Label htmlFor="expires_at">Expiration Date</Label>
          <Input
            id="expires_at"
            type="date"
            value={formData.expires_at}
            onChange={(e) => setFormData({...formData, expires_at: e.target.value})}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="audit_notes">Notes</Label>
        <Textarea
          id="audit_notes"
          value={formData.audit_notes}
          onChange={(e) => setFormData({...formData, audit_notes: e.target.value})}
          placeholder="Reason for protocol, authorization details, etc."
          rows={3}
        />
      </div>

      <DialogFooter>
        <Button variant="outline" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Create Protocol'}
        </Button>
      </DialogFooter>
    </form>
  )
}

interface DirectorApprovalFormProps {
  protocol: TopManagementProtocol | null
  onApprove: (protocolId: string, notes: string) => void
  onCancel: () => void
}

function DirectorApprovalForm({ protocol, onApprove, onCancel }: DirectorApprovalFormProps) {
  const [approvalNotes, setApprovalNotes] = useState("")

  if (!protocol) return null

  return (
    <div className="space-y-4">
      <div className="p-4 bg-purple-50 rounded-lg">
        <h4 className="font-semibold text-purple-900">Protocol Details</h4>
        <div className="mt-2 space-y-1 text-sm">
          <p><span className="font-medium">Client:</span> {protocol.client_name}</p>
          <p><span className="font-medium">Type:</span> {protocol.protocol_type}</p>
          {protocol.waiver_percentage && (
            <p><span className="font-medium">Tax Waiver:</span> {protocol.waiver_percentage}%</p>
          )}
          {protocol.discount_percentage && (
            <p><span className="font-medium">Discount:</span> {protocol.discount_percentage}%</p>
          )}
        </div>
      </div>

      <div>
        <Label htmlFor="approval_notes">Director Approval Notes</Label>
        <Textarea
          id="approval_notes"
          value={approvalNotes}
          onChange={(e) => setApprovalNotes(e.target.value)}
          placeholder="Optional approval notes or conditions..."
          rows={3}
        />
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button 
          onClick={() => onApprove(protocol.id, approvalNotes)}
          className="bg-purple-600 hover:bg-purple-700"
        >
          <CheckCircle className="h-4 w-4 mr-2" />
          Approve Protocol
        </Button>
      </DialogFooter>
    </div>
  )
}
