"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Clock,
  CheckCircle2,
  XCircle,
  Bug,
  Calendar,
  CreditCard,
  History,
  Eye,
  User,
  MapPin,
  Building,
  AlertCircle,
} from "lucide-react"
import Link from "next/link"

interface ApprovalRecord {
  id: string
  type: "pest" | "meeting" | "card"
  request_number?: string
  status: string
  hod_approved?: boolean
  hod_approval_date?: string
  hod_comments?: string
  director_approved?: boolean
  director_approval_date?: string
  created_at: string
  updated_at: string
  requested_by_user?: {
    full_name: string
    email: string
    departments?: { name: string }
    locations?: { name: string; region: string }
  }
  description?: string
  meeting_date?: string
  purpose?: string
}

export default function ApprovalHistoryPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [approvals, setApprovals] = useState<{
    pest: ApprovalRecord[]
    meeting: ApprovalRecord[]
    card: ApprovalRecord[]
    all: ApprovalRecord[]
  }>({ pest: [], meeting: [], card: [], all: [] })
  const [meta, setMeta] = useState<any>(null)
  const [activeTab, setActiveTab] = useState<"all" | "pest" | "meeting" | "card">("all")

  useEffect(() => {
    if (user?.id) {
      fetchApprovalHistory()
    }
  }, [user])

  const fetchApprovalHistory = async () => {
    try {
      setLoading(true)
      
      // Fetch approval history (profile check is done server-side)
      const historyResponse = await fetch('/api/approval-history')
      const historyResult = await historyResponse.json()

      if (!historyResponse.ok || !historyResult.success) {
        throw new Error(historyResult.error || "Failed to fetch approval history")
      }

      setApprovals(historyResult.data)
      setMeta(historyResult.meta)
    } catch (error) {
      console.error("Error fetching approval history:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load approval history",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (record: ApprovalRecord) => {
    if (record.hod_approved === true) {
      return <Badge variant="default" className="bg-green-500">Approved</Badge>
    }
    if (record.hod_approved === false) {
      return <Badge variant="destructive">Rejected</Badge>
    }
    if (record.director_approved === true) {
      return <Badge variant="default" className="bg-blue-500">Director Approved</Badge>
    }
    if (record.director_approved === false) {
      return <Badge variant="destructive">Director Rejected</Badge>
    }
    
    switch (record.status) {
      case "approved": return <Badge variant="default" className="bg-green-500">Approved</Badge>
      case "rejected": return <Badge variant="destructive">Rejected</Badge>
      case "assigned": return <Badge variant="secondary">Assigned</Badge>
      case "in-progress": return <Badge variant="outline">In Progress</Badge>
      case "completed": return <Badge variant="default">Completed</Badge>
      default: return <Badge variant="outline">{record.status}</Badge>
    }
  }

  const getRequestIcon = (type: string) => {
    switch (type) {
      case "pest": return <Bug className="h-4 w-4 text-orange-600" />
      case "meeting": return <Calendar className="h-4 w-4 text-blue-600" />
      case "card": return <CreditCard className="h-4 w-4 text-purple-600" />
      default: return null
    }
  }

  const getRequestLink = (record: ApprovalRecord) => {
    switch (record.type) {
      case "pest": return `/dashboard/pest-requests/${record.id}`
      case "meeting": return `/dashboard/meeting-requests/${record.id}`
      case "card": return `/dashboard/card-requests/${record.id}`
      default: return "#"
    }
  }

  const renderApprovalsTable = (records: ApprovalRecord[]) => {
    if (records.length === 0) {
      return (
        <div className="py-12 text-center">
          <History className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h3 className="text-lg font-semibold mb-2">No History Found</h3>
          <p className="text-muted-foreground">
            No approval history available for this category.
          </p>
        </div>
      )
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>Request ID</TableHead>
            <TableHead>Requester</TableHead>
            <TableHead>Department</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Decision Date</TableHead>
            <TableHead>Comments</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {records.map((record) => (
            <TableRow key={`${record.type}-${record.id}`}>
              <TableCell>
                <div className="flex items-center gap-2">
                  {getRequestIcon(record.type)}
                  <span className="capitalize">{record.type}</span>
                </div>
              </TableCell>
              <TableCell className="font-medium">
                {record.request_number || `#${String(record.id).slice(0, 8)}`}
              </TableCell>
              <TableCell>
                <div>
                  <div className="font-medium">
                    {record.requested_by_user?.full_name || "N/A"}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {record.requested_by_user?.email || ""}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Building className="h-3 w-3 text-muted-foreground" />
                  {record.requested_by_user?.departments?.name || "N/A"}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-muted-foreground" />
                  <div>
                    {record.requested_by_user?.locations?.name || "N/A"}
                    {record.requested_by_user?.locations?.region && (
                      <div className="text-xs text-muted-foreground">
                        {record.requested_by_user.locations.region}
                      </div>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                {getStatusBadge(record)}
              </TableCell>
              <TableCell>
                {record.hod_approval_date ? (
                  new Date(record.hod_approval_date).toLocaleDateString()
                ) : record.director_approval_date ? (
                  new Date(record.director_approval_date).toLocaleDateString()
                ) : (
                  new Date(record.updated_at).toLocaleDateString()
                )}
              </TableCell>
              <TableCell>
                <div className="max-w-[200px] truncate text-sm text-muted-foreground">
                  {record.hod_comments || record.description || "-"}
                </div>
              </TableCell>
              <TableCell className="text-right">
                <Button
                  variant="ghost"
                  size="sm"
                  asChild
                  title="View Details"
                >
                  <Link href={getRequestLink(record)}>
                    <Eye className="h-4 w-4" />
                  </Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Clock className="h-12 w-12 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-muted-foreground">Loading approval history...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Approval History</h1>
        <p className="text-muted-foreground mt-2">
          View your past approval decisions and processed requests
        </p>
      </div>

      {/* Info card showing scope */}
      {meta && (
        <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
              <div>
                <p className="font-medium text-blue-900 dark:text-blue-100">
                  {meta.role === "hod" ? "HOD Approval History" : 
                   meta.role === "director" ? "Director Approval History" :
                   meta.isHeadOffice ? "Head Office Processing History" : "Regional Processing History"}
                </p>
                <p className="text-sm text-blue-800 dark:text-blue-200 mt-1">
                  {meta.role === "hod" 
                    ? "Showing all requests you have approved or rejected from your department staff."
                    : meta.role === "director"
                    ? "Showing all requests requiring director-level approval that you've processed."
                    : meta.isHeadOffice 
                    ? "Showing all requests you have processed across all locations."
                    : "Showing requests you have processed at your regional location."}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {approvals.all.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center">
              <History className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">No History Yet</h3>
              <p className="text-muted-foreground">
                You haven't processed any requests yet. Approval history will appear here once you start approving or rejecting requests.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Approval History</CardTitle>
            <CardDescription>
              Requests you have approved, rejected, or processed
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
              <TabsList className="grid w-full grid-cols-4 mb-4">
                <TabsTrigger value="all" className="flex items-center gap-2">
                  All
                  <Badge variant="secondary" className="ml-auto">
                    {approvals.all.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="pest" className="flex items-center gap-2">
                  <Bug className="h-4 w-4" />
                  Pest
                  <Badge variant="secondary" className="ml-auto">
                    {approvals.pest.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="meeting" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Meeting
                  <Badge variant="secondary" className="ml-auto">
                    {approvals.meeting.length}
                  </Badge>
                </TabsTrigger>
                <TabsTrigger value="card" className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4" />
                  Cards
                  <Badge variant="secondary" className="ml-auto">
                    {approvals.card.length}
                  </Badge>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="all">
                {renderApprovalsTable(approvals.all)}
              </TabsContent>

              <TabsContent value="pest">
                {renderApprovalsTable(approvals.pest)}
              </TabsContent>

              <TabsContent value="meeting">
                {renderApprovalsTable(approvals.meeting)}
              </TabsContent>

              <TabsContent value="card">
                {renderApprovalsTable(approvals.card)}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
