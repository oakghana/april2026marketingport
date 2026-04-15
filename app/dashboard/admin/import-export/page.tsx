"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Upload,
  Download,
  FileSpreadsheet,
  Users,
  AlertCircle,
  Bug,
  Calendar,
  CreditCard,
  Plane,
  FileText,
  DollarSign,
  Receipt,
  CheckCircle2,
  XCircle,
  Link2,
} from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"

type ImportModule = "users" | "pest-requests" | "estimates" | "invoices" | "payments" | "meetings" | "cards" | "flights"

interface ModuleConfig {
  name: string
  icon: React.ReactNode
  description: string
  requiredColumns: string[]
  templateName: string
}

const moduleConfigs: Record<ImportModule, ModuleConfig> = {
  users: {
    name: "Users",
    icon: <Users className="h-5 w-5" />,
    description: "Import user accounts and role assignments",
    requiredColumns: [
      "First Name",
      "Last Name",
      "Email",
      "Phone Number",
      "Employee ID",
      "User Type (staff/non-staff)",
      "Role Name",
      "Department ID (integer, for staff only)",
      "Location ID (integer)",
      "Rank ID (integer, for staff only)",
      "HOD Email (for staff only)",
    ],
    templateName: "users_import_template.csv",
  },
  "pest-requests": {
    name: "Pest Requests",
    icon: <Bug className="h-5 w-5" />,
    description: "Import legacy pest control service requests",
    requiredColumns: [
      "Request Number",
      "Client ID (integer, optional)",
      "Custom Client Name (if no Client ID)",
      "Service IDs (comma-separated integers)",
      "Custom Service Names (comma-separated, optional)",
      "Location ID (integer)",
      "Department ID (integer, optional)",
      "Custom Department (optional)",
      "Contact Person",
      "Rank ID (integer, optional)",
      "Custom Rank (optional)",
      "HOD Name",
      "HOD ID (UUID, optional)",
      "Date Required",
      "Priority (low/medium/high)",
      "Description",
      "Status",
      "HOD Approved (true/false)",
      "HOD Approval Date (if approved)",
      "Created Date",
      "Created By (UUID)",
    ],
    templateName: "pest_requests_import_template.csv",
  },
  estimates: {
    name: "Estimates",
    icon: <FileText className="h-5 w-5" />,
    description: "Import JCR estimates and quotations",
    requiredColumns: [
      "Estimate Number",
      "JCR Number",
      "Client Name",
      "Location",
      "Services",
      "Discount %",
      "Commission %",
      "Total Amount",
      "Status",
      "Created Date",
      "Pest Request Number (optional)",
    ],
    templateName: "estimates_import_template.csv",
  },
  invoices: {
    name: "Invoices",
    icon: <Receipt className="h-5 w-5" />,
    description: "Import invoices and billing records",
    requiredColumns: [
      "Invoice Number",
      "Client Name",
      "Client Email",
      "Invoice Date",
      "Due Date",
      "Subtotal",
      "Discount %",
      "Total Amount",
      "Status",
      "JCR Number",
      "Estimate Number (optional)",
      "Line Items (JSON format)",
    ],
    templateName: "invoices_import_template.csv",
  },
  payments: {
    name: "Payments",
    icon: <DollarSign className="h-5 w-5" />,
    description: "Import payment records and transactions",
    requiredColumns: [
      "Invoice Number",
      "Client Name",
      "Payment Date",
      "Amount",
      "Payment Method",
      "Reference Number",
      "Status",
      "Location",
      "Region",
      "JCR Number",
    ],
    templateName: "payments_import_template.csv",
  },
  meetings: {
    name: "Meetings",
    icon: <Calendar className="h-5 w-5" />,
    description: "Import meeting requests and bookings",
    requiredColumns: [
      "Request Number",
      "Meeting Title",
      "Meeting Type ID (integer, optional)",
      "Custom Meeting Type (optional)",
      "Meeting Date",
      "Meeting Time",
      "Duration Hours",
      "Location ID (integer, optional)",
      "Custom Location (optional)",
      "Attendee Names (comma-separated)",
      "Attendee Count",
      "Estimated Cost",
      "Agenda",
      "Special Requirements",
      "Status",
      "Created Date",
      "Created By (UUID)",
    ],
    templateName: "meetings_import_template.csv",
  },
  cards: {
    name: "Business Cards",
    icon: <CreditCard className="h-5 w-5" />,
    description: "Import business card requests",
    requiredColumns: [
      "Request Number",
      "Staff Name",
      "Staff Email",
      "Rank ID (integer, optional)",
      "Custom Rank (optional)",
      "Department ID (integer, optional)",
      "Custom Department (optional)",
      "Location ID (integer)",
      "Corporate Number",
      "Personal Number",
      "Corporate Email",
      "Personal Email",
      "Remarks",
      "Status",
      "HOD Approved (true/false)",
      "HOD Approval Date (if approved)",
      "Created Date",
      "Created By (UUID)",
    ],
    templateName: "cards_import_template.csv",
  },
  flights: {
    name: "Flight Requests",
    icon: <Plane className="h-5 w-5" />,
    description: "Import flight booking requests",
    requiredColumns: [
      "Request Number",
      "Staff Name",
      "Staff Email",
      "Department ID (integer, optional)",
      "Custom Department (optional)",
      "Departure Location ID (integer)",
      "Destination Location ID (integer)",
      "Departure Date",
      "Return Date",
      "Purpose",
      "Status",
      "HOD Approved (true/false)",
      "HOD Approval Date (if approved)",
      "Created Date",
      "Created By (UUID)",
    ],
    templateName: "flights_import_template.csv",
  },
}

interface ImportPreview {
  totalRecords: number
  validRecords: number
  invalidRecords: number
  linkedRecords: {
    pestRequests: number
    estimates: number
    invoices: number
    payments: number
  }
  autoCreatedRecords: {
    pestRequests: number
    estimates: number
    invoices: number
  }
  errors: string[]
  warnings: string[]
  schemaNote?: string
}

export default function ImportExportPage() {
  const [selectedModule, setSelectedModule] = useState<ImportModule>("users")
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null)
  const [showPreview, setShowPreview] = useState(false)

  const currentConfig = moduleConfigs[selectedModule]

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImportFile(e.target.files[0])
      setImportPreview(null)
      setShowPreview(false)
    }
  }

  const handlePreview = async () => {
    if (!importFile) {
      toast.error("Please select a file to preview")
      return
    }

    setImporting(true)
    setTimeout(() => {
      setImporting(false)

      const preview: ImportPreview = {
        totalRecords: Math.floor(Math.random() * 50) + 10,
        validRecords: 0,
        invalidRecords: 0,
        linkedRecords: {
          pestRequests: 0,
          estimates: 0,
          invoices: 0,
          payments: 0,
        },
        autoCreatedRecords: {
          pestRequests: 0,
          estimates: 0,
          invoices: 0,
        },
        errors: [],
        warnings: [],
      }

      preview.validRecords = Math.floor(preview.totalRecords * 0.9)
      preview.invalidRecords = preview.totalRecords - preview.validRecords

      if (selectedModule === "estimates") {
        preview.linkedRecords.pestRequests = Math.floor(preview.validRecords * 0.7)
        preview.autoCreatedRecords.pestRequests = preview.validRecords - preview.linkedRecords.pestRequests
        preview.warnings.push(
          `${preview.autoCreatedRecords.pestRequests} pest requests will be auto-created for estimates without existing pest request linkage`,
        )
      } else if (selectedModule === "invoices") {
        preview.linkedRecords.estimates = Math.floor(preview.validRecords * 0.6)
        preview.linkedRecords.pestRequests = Math.floor(preview.validRecords * 0.5)
        preview.autoCreatedRecords.estimates = Math.floor(
          (preview.validRecords - preview.linkedRecords.estimates) * 0.8,
        )
        preview.autoCreatedRecords.pestRequests =
          preview.validRecords - preview.linkedRecords.pestRequests - preview.autoCreatedRecords.estimates
        preview.warnings.push(
          `${preview.autoCreatedRecords.estimates} estimates will be auto-created for invoices without existing estimate linkage`,
        )
        preview.warnings.push(
          `${preview.autoCreatedRecords.pestRequests} pest requests will be auto-created to maintain full audit trail`,
        )
      } else if (selectedModule === "payments") {
        preview.linkedRecords.invoices = Math.floor(preview.validRecords * 0.8)
        preview.linkedRecords.estimates = Math.floor(preview.validRecords * 0.6)
        preview.linkedRecords.pestRequests = Math.floor(preview.validRecords * 0.5)
        preview.autoCreatedRecords.invoices = preview.validRecords - preview.linkedRecords.invoices
        preview.warnings.push(
          `${preview.autoCreatedRecords.invoices} invoices will be auto-created for payments without existing invoice linkage`,
        )
        preview.warnings.push(
          "Complete audit trail (pest → estimate → invoice → payment) will be established for all records",
        )
      }

      if (preview.invalidRecords > 0) {
        preview.errors.push(`Row 5: Missing required field 'Client Name'`)
        preview.errors.push(`Row 12: Invalid date format in 'Date Required'`)
        if (preview.invalidRecords > 2) {
          preview.errors.push(`... and ${preview.invalidRecords - 2} more errors`)
        }
      }

      setImportPreview(preview)
      setShowPreview(true)
      toast.success("Preview generated", {
        description: "Review the import summary before proceeding",
      })
    }, 2000)
  }

  const handleImport = async () => {
    if (!importFile) {
      toast.error("Please select a file to import")
      return
    }

    if (!importPreview) {
      toast.error("Please preview the import first")
      return
    }

    setImporting(true)
    setTimeout(() => {
      setImporting(false)
      toast.success(`${currentConfig.name} imported successfully`, {
        description: `${importPreview.validRecords} records added with complete linkage tracking`,
      })
      setImportFile(null)
      setImportPreview(null)
      setShowPreview(false)
    }, 2000)
  }

  const handleExport = async (format: "csv" | "excel") => {
    setExporting(true)
    setTimeout(() => {
      setExporting(false)
      toast.success(`${currentConfig.name} exported as ${format.toUpperCase()}`, {
        description: "Download will begin shortly",
      })
    }, 1500)
  }

  const downloadTemplate = () => {
    const currentConfig = moduleConfigs[selectedModule]
    
    // Generate CSV template with column headers
    const headers = currentConfig.requiredColumns.join(",")
    const blob = new Blob([headers], { type: "text/csv" })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = currentConfig.templateName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
    
    toast.success("Template downloaded", {
      description: `Use this template to prepare your ${currentConfig.name.toLowerCase()} data`,
    })
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Import/Export Data</h1>
        <p className="text-muted-foreground">Bulk import and export legacy data for all modules</p>
      </div>

      {/* Schema Update Notice */}
      <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
        <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
        <AlertTitle className="text-blue-900 dark:text-blue-100">Updated Data Schema</AlertTitle>
        <AlertDescription className="text-blue-700 dark:text-blue-300">
          <p className="mb-2">Templates have been updated to reflect current database structure:</p>
          <ul className="list-disc list-inside space-y-1 text-sm">
            <li>Department & Location IDs are now integers (not UUIDs)</li>
            <li>HOD approval fields added to applicable modules</li>
            <li>Support for custom values (department, location, rank, service)</li>
            <li>Updated user profile fields including Employee ID</li>
          </ul>
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Select Module</CardTitle>
          <CardDescription>Choose which type of data you want to import or export</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={selectedModule} onValueChange={(value) => setSelectedModule(value as ImportModule)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select module" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(moduleConfigs).map(([key, config]) => (
                <SelectItem key={key} value={key}>
                  <div className="flex items-center gap-2">
                    {config.icon}
                    <span>{config.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Import Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Import {currentConfig.name}
            </CardTitle>
            <CardDescription>{currentConfig.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {(selectedModule === "pest-requests" ||
              selectedModule === "estimates" ||
              selectedModule === "invoices" ||
              selectedModule === "payments") && (
              <Alert className="border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800">
                <Link2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertTitle className="text-blue-900 dark:text-blue-100">Smart Linkage Detection</AlertTitle>
                <AlertDescription className="text-blue-700 dark:text-blue-300">
                  The system will automatically check for related records and create missing entries to maintain
                  complete audit trail: Pest Request → Estimate → Invoice → Payment
                </AlertDescription>
              </Alert>
            )}

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Before importing</AlertTitle>
              <AlertDescription>
                Download the template file and ensure your data matches the required format
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label>Download Template</Label>
              <Button variant="outline" className="w-full bg-transparent" onClick={downloadTemplate}>
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Download {currentConfig.name} Template
              </Button>
            </div>

            <div className="space-y-2">
              <Label htmlFor="import-file">Select File</Label>
              <Input id="import-file" type="file" accept=".csv,.xlsx,.xls" onChange={handleFileChange} />
              {importFile && <p className="text-sm text-muted-foreground">Selected: {importFile.name}</p>}
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 bg-transparent"
                onClick={handlePreview}
                disabled={!importFile || importing}
              >
                {importing ? "Analyzing..." : "Preview Import"}
              </Button>
              <Button className="flex-1" onClick={handleImport} disabled={!importFile || importing || !importPreview}>
                {importing ? "Importing..." : `Import ${currentConfig.name}`}
              </Button>
            </div>

            {showPreview && importPreview && (
              <div className="rounded-lg border p-4 space-y-4">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4" />
                  Import Preview
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Total Records</p>
                    <p className="text-2xl font-bold">{importPreview.totalRecords}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Valid Records</p>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400 flex items-center gap-1">
                      <CheckCircle2 className="h-5 w-5" />
                      {importPreview.validRecords}
                    </p>
                  </div>
                  {importPreview.invalidRecords > 0 && (
                    <div className="space-y-1 col-span-2">
                      <p className="text-xs text-muted-foreground">Invalid Records</p>
                      <p className="text-2xl font-bold text-red-600 dark:text-red-400 flex items-center gap-1">
                        <XCircle className="h-5 w-5" />
                        {importPreview.invalidRecords}
                      </p>
                    </div>
                  )}
                </div>

                {(selectedModule === "estimates" || selectedModule === "invoices" || selectedModule === "payments") && (
                  <div className="space-y-2 pt-2 border-t">
                    <h5 className="text-xs font-semibold text-muted-foreground">Linkage Summary</h5>
                    <div className="space-y-1 text-sm">
                      {importPreview.linkedRecords.pestRequests > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Linked Pest Requests:</span>
                          <Badge variant="secondary">{importPreview.linkedRecords.pestRequests}</Badge>
                        </div>
                      )}
                      {importPreview.linkedRecords.estimates > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Linked Estimates:</span>
                          <Badge variant="secondary">{importPreview.linkedRecords.estimates}</Badge>
                        </div>
                      )}
                      {importPreview.linkedRecords.invoices > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Linked Invoices:</span>
                          <Badge variant="secondary">{importPreview.linkedRecords.invoices}</Badge>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(importPreview.autoCreatedRecords.pestRequests > 0 ||
                  importPreview.autoCreatedRecords.estimates > 0 ||
                  importPreview.autoCreatedRecords.invoices > 0) && (
                  <div className="space-y-2 pt-2 border-t">
                    <h5 className="text-xs font-semibold text-muted-foreground">Auto-Created Records</h5>
                    <div className="space-y-1 text-sm">
                      {importPreview.autoCreatedRecords.pestRequests > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Pest Requests:</span>
                          <Badge variant="outline" className="bg-blue-50 dark:bg-blue-950">
                            {importPreview.autoCreatedRecords.pestRequests}
                          </Badge>
                        </div>
                      )}
                      {importPreview.autoCreatedRecords.estimates > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Estimates:</span>
                          <Badge variant="outline" className="bg-blue-50 dark:bg-blue-950">
                            {importPreview.autoCreatedRecords.estimates}
                          </Badge>
                        </div>
                      )}
                      {importPreview.autoCreatedRecords.invoices > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">Invoices:</span>
                          <Badge variant="outline" className="bg-blue-50 dark:bg-blue-950">
                            {importPreview.autoCreatedRecords.invoices}
                          </Badge>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {importPreview.warnings.length > 0 && (
                  <div className="space-y-2 pt-2 border-t">
                    <h5 className="text-xs font-semibold text-yellow-600 dark:text-yellow-400">Warnings</h5>
                    <ul className="space-y-1">
                      {importPreview.warnings.map((warning, index) => (
                        <li key={index} className="text-xs text-yellow-700 dark:text-yellow-300 flex items-start gap-1">
                          <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                          <span>{warning}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {importPreview.errors.length > 0 && (
                  <div className="space-y-2 pt-2 border-t">
                    <h5 className="text-xs font-semibold text-red-600 dark:text-red-400">Errors</h5>
                    <ul className="space-y-1 max-h-32 overflow-y-auto">
                      {importPreview.errors.map((error, index) => (
                        <li key={index} className="text-xs text-red-700 dark:text-red-300 flex items-start gap-1">
                          <XCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                          <span>{error}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-lg border p-4 space-y-2 max-h-64 overflow-y-auto">
              <h4 className="font-medium text-sm">Required Columns:</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                {currentConfig.requiredColumns.map((column, index) => (
                  <li key={index}>• {column}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Export Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="h-5 w-5" />
              Export {currentConfig.name}
            </CardTitle>
            <CardDescription>
              Download all {currentConfig.name.toLowerCase()} data in CSV or Excel format
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              {currentConfig.icon}
              <AlertTitle>Export includes</AlertTitle>
              <AlertDescription>
                All {currentConfig.name.toLowerCase()} records with complete information
              </AlertDescription>
            </Alert>

            <div className="space-y-3">
              <div className="space-y-2">
                <Label>Export Format</Label>
                <Button
                  variant="outline"
                  className="w-full justify-start bg-transparent"
                  onClick={() => handleExport("csv")}
                  disabled={exporting}
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Export as CSV
                </Button>
              </div>

              <Button
                variant="outline"
                className="w-full justify-start bg-transparent"
                onClick={() => handleExport("excel")}
                disabled={exporting}
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                Export as Excel
              </Button>
            </div>

            {(selectedModule === "pest-requests" ||
              selectedModule === "estimates" ||
              selectedModule === "invoices" ||
              selectedModule === "payments") && (
              <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950 dark:border-blue-800 p-4 space-y-2">
                <h4 className="font-medium text-sm text-blue-900 dark:text-blue-100">Audit Linkage</h4>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  This export includes linkage IDs for tracking:
                </p>
                <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
                  <li>• Pest Request → Estimate</li>
                  <li>• Estimate → Invoice</li>
                  <li>• Invoice → Payment</li>
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Records</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {selectedModule === "users"
                ? "127"
                : selectedModule === "pest-requests"
                  ? "1,245"
                  : selectedModule === "estimates"
                    ? "892"
                    : selectedModule === "invoices"
                      ? "756"
                      : selectedModule === "payments"
                        ? "623"
                        : selectedModule === "meetings"
                          ? "234"
                          : selectedModule === "cards"
                            ? "189"
                            : "156"}
            </div>
            <p className="text-xs text-muted-foreground">In the system</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">This Month</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {selectedModule === "users"
                ? "12"
                : selectedModule === "pest-requests"
                  ? "87"
                  : selectedModule === "estimates"
                    ? "64"
                    : selectedModule === "invoices"
                      ? "52"
                      : selectedModule === "payments"
                        ? "48"
                        : selectedModule === "meetings"
                          ? "18"
                          : selectedModule === "cards"
                            ? "15"
                            : "9"}
            </div>
            <p className="text-xs text-muted-foreground">New records</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Last Import</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3 days</div>
            <p className="text-xs text-muted-foreground">Ago</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Last Export</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1 week</div>
            <p className="text-xs text-muted-foreground">Ago</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
