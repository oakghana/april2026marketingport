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
  Eye, 
  UserCheck, 
  AlertTriangle, 
  Crown, 
  Shield, 
  Calendar,
  DollarSign,
  FileText,
  Users,
  Search,
  Filter,
  Lock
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

interface WorkItem {
  id: string
  type: 'request' | 'estimate'
  jcr_number: string
  client_name: string
  client_email: string
  business_name?: string
  status: string
  created_at: string
  assigned_to?: string
  assigned_by?: string
  assignment_date?: string
  is_top_management: boolean
  amount?: number
  requires_assignment: boolean
  can_work_on: boolean
}

interface TeamMember {
  id: string
  full_name: string
  email: string
  role: string
  location: string
  current_workload: number
}

export default function HeadOfficeMarketingDashboard() {
  const [workItems, setWorkItems] = useState<WorkItem[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedItem, setSelectedItem] = useState<WorkItem | null>(null)
  const [assignmentDialog, setAssignmentDialog] = useState(false)
  const [filterType, setFilterType] = useState<'all' | 'assigned' | 'unassigned' | 'top_management'>('all')
  const [searchTerm, setSearchTerm] = useState("")
  const { toast } = useToast()
  const { user, userProfile } = useAuth()

  const isHOD = userProfile?.role === 'hod' || userProfile?.role === 'director'

  useEffect(() => {
    fetchWorkItems()
    fetchTeamMembers()
  }, [])

  const fetchWorkItems = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/head-office-marketing/work-items')
      const result = await response.json()

      if (result.success) {
        setWorkItems(result.data || [])
      } else {
        throw new Error(result.error || 'Failed to fetch work items')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to load work items"
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchTeamMembers = async () => {
    try {
      const response = await fetch('/api/head-office-marketing/team-members')
      const result = await response.json()

      if (result.success) {
        setTeamMembers(result.data || [])
      }
    } catch (error) {
      console.error('Failed to fetch team members:', error)
    }
  }

  const handleAssignWork = async (assignedTo: string, notes: string = '') => {
    if (!selectedItem) return

    try {
      const response = await fetch('/api/head-office-marketing/assign-work', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          item_id: selectedItem.id,
          item_type: selectedItem.type,
          assigned_to: assignedTo,
          notes
        })
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Assignment Successful",
          description: `Work assigned to team member successfully`
        })
        
        setAssignmentDialog(false)
        setSelectedItem(null)
        fetchWorkItems()
      } else {
        throw new Error(result.error || 'Failed to assign work')
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Assignment Failed",
        description: error.message || "Failed to assign work"
      })
    }
  }

  const getStatusBadge = (item: WorkItem) => {
    if (item.is_top_management) {
      return <Badge className="bg-purple-100 text-purple-800 border-purple-200"><Crown className="h-3 w-3 mr-1" />Top Management</Badge>
    }
    if (!item.assigned_to) {
      return <Badge variant="destructive"><AlertTriangle className="h-3 w-3 mr-1" />Unassigned</Badge>
    }
    if (!item.can_work_on) {
      return <Badge variant="outline"><Lock className="h-3 w-3 mr-1" />View Only</Badge>
    }
    return <Badge variant="default"><UserCheck className="h-3 w-3 mr-1" />Assigned</Badge>
  }

  const filteredItems = workItems.filter(item => {
    const matchesSearch = item.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.jcr_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (item.business_name && item.business_name.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesFilter = (() => {
      switch (filterType) {
        case 'assigned': return !!item.assigned_to
        case 'unassigned': return !item.assigned_to
        case 'top_management': return item.is_top_management
        default: return true
      }
    })()

    return matchesSearch && matchesFilter
  })

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading work items...</p>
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
          <h1 className="text-3xl font-bold">Head Office Marketing Dashboard</h1>
          <p className="text-muted-foreground">
            View all estimates, requests, and assignments. {!isHOD && "Can only work on assigned items."}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline">{filteredItems.length} items</Badge>
          {isHOD && (
            <Badge className="bg-green-100 text-green-800 border-green-200">
              <Shield className="h-3 w-3 mr-1" />
              HOD Access
            </Badge>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center p-6">
            <FileText className="h-8 w-8 text-blue-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Items</p>
              <p className="text-2xl font-bold">{workItems.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <AlertTriangle className="h-8 w-8 text-red-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Unassigned</p>
              <p className="text-2xl font-bold">{workItems.filter(i => !i.assigned_to).length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <Crown className="h-8 w-8 text-purple-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Top Management</p>
              <p className="text-2xl font-bold">{workItems.filter(i => i.is_top_management).length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center p-6">
            <Users className="h-8 w-8 text-green-500 mr-4" />
            <div>
              <p className="text-sm font-medium text-muted-foreground">Team Members</p>
              <p className="text-2xl font-bold">{teamMembers.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <div className="flex items-center justify-between space-x-4">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by client, JCR number, or business..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-80"
            />
          </div>
          <Select value={filterType} onValueChange={(value: any) => setFilterType(value)}>
            <SelectTrigger className="w-48">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue placeholder="Filter items" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Items</SelectItem>
              <SelectItem value="assigned">Assigned</SelectItem>
              <SelectItem value="unassigned">Unassigned</SelectItem>
              <SelectItem value="top_management">Top Management</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Work Items List */}
      <div className="space-y-4">
        {filteredItems.length === 0 ? (
          <Card>
            <CardContent className="flex items-center justify-center py-16">
              <div className="text-center">
                <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">No Items Found</h3>
                <p className="text-muted-foreground">
                  {searchTerm || filterType !== 'all' 
                    ? "No items match your current filters" 
                    : "No work items available at this time"
                  }
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          filteredItems.map((item) => (
            <Card key={item.id} className={item.is_top_management ? 'border-purple-200 bg-purple-50/50' : ''}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div>
                      <CardTitle className="text-lg flex items-center space-x-2">
                        <span>{item.business_name || item.client_name}</span>
                        {item.is_top_management && <Crown className="h-4 w-4 text-purple-600" />}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        JCR: {item.jcr_number} • {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {getStatusBadge(item)}
                    <Badge variant="outline">{item.status}</Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Client</p>
                    <p>{item.client_name}</p>
                    <p className="text-xs text-muted-foreground">{item.client_email}</p>
                  </div>
                  
                  {item.amount && (
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Amount</p>
                      <p className="flex items-center">
                        <DollarSign className="h-4 w-4 mr-1" />
                        GHS {item.amount.toFixed(2)}
                      </p>
                    </div>
                  )}
                  
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Created</p>
                    <p className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                {item.assigned_to && (
                  <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                    <p className="text-sm font-medium text-green-800">Assignment Details</p>
                    <p className="text-sm text-green-700">
                      Assigned to: {teamMembers.find(tm => tm.id === item.assigned_to)?.full_name || 'Unknown'}
                    </p>
                    {item.assignment_date && (
                      <p className="text-xs text-green-600">
                        Assigned on: {new Date(item.assignment_date).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {!item.can_work_on && (
                      <div className="flex items-center text-amber-600 text-sm">
                        <Lock className="h-4 w-4 mr-1" />
                        {!item.assigned_to ? "Requires HOD assignment" : "View only - not assigned to you"}
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                    
                    {isHOD && !item.assigned_to && (
                      <Button 
                        size="sm"
                        onClick={() => {
                          setSelectedItem(item)
                          setAssignmentDialog(true)
                        }}
                      >
                        <UserCheck className="h-4 w-4 mr-2" />
                        Assign
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Assignment Dialog */}
      <Dialog open={assignmentDialog} onOpenChange={setAssignmentDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Assign Work</DialogTitle>
            <DialogDescription>
              Assign this {selectedItem?.type} to a team member
            </DialogDescription>
          </DialogHeader>
          
          <AssignmentForm 
            item={selectedItem}
            teamMembers={teamMembers}
            onAssign={handleAssignWork}
            onCancel={() => setAssignmentDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface AssignmentFormProps {
  item: WorkItem | null
  teamMembers: TeamMember[]
  onAssign: (assignedTo: string, notes: string) => void
  onCancel: () => void
}

function AssignmentForm({ item, teamMembers, onAssign, onCancel }: AssignmentFormProps) {
  const [assignedTo, setAssignedTo] = useState("")
  const [notes, setNotes] = useState("")

  if (!item) return null

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="assignedTo">Assign to Team Member</Label>
        <Select value={assignedTo} onValueChange={setAssignedTo}>
          <SelectTrigger>
            <SelectValue placeholder="Select team member" />
          </SelectTrigger>
          <SelectContent>
            {teamMembers.map((member) => (
              <SelectItem key={member.id} value={member.id}>
                <div className="flex items-center justify-between w-full">
                  <span>{member.full_name}</span>
                  <Badge variant="secondary" className="ml-2">
                    {member.current_workload} items
                  </Badge>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="notes">Assignment Notes (Optional)</Label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any special instructions or notes..."
          rows={3}
        />
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button 
          onClick={() => onAssign(assignedTo, notes)}
          disabled={!assignedTo}
        >
          Assign Work
        </Button>
      </DialogFooter>
    </div>
  )
}
