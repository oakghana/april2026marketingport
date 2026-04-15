"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  HelpCircle,
  Search,
  ExternalLink,
  Book,
  MessageSquare,
  Lock,
  Mail,
  Phone,
  FileText,
  LayoutDashboard,
  Users,
  CreditCard,
  Bug,
  Calendar,
  Plane,
  Hotel,
  Receipt,
  CheckSquare,
  AlertCircle,
  Home,
} from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [activeSection, setActiveSection] = useState("getting-started")

  const helpCategories = [
    {
      id: "getting-started",
      title: "Getting Started",
      icon: Book,
      color: "text-blue-600",
      topics: [
        {
          question: "How do I log in to the system?",
          answer: "You can log in using either your email and password, or request an OTP (One-Time Password) to be sent to your registered email. Simply enter your email on the login page and choose your preferred method.",
        },
        {
          question: "How do I change my password?",
          answer: "To change your password:\n1. Click on your profile avatar in the top right corner\n2. Select 'Profile' from the dropdown menu\n3. Navigate to the 'Security' section\n4. Click 'Change Password' and follow the instructions\n5. Enter your current password and your new password twice\n6. Click 'Update Password' to save changes",
        },
        {
          question: "What should I do if I forget my password?",
          answer: "If you forget your password:\n1. Go to the login page\n2. Click 'Use OTP Instead' link\n3. Enter your registered email address\n4. Click 'Send OTP' to receive a one-time code\n5. Enter the OTP code from your email\n6. Once logged in, immediately change your password from your profile settings",
        },
        {
          question: "How do I navigate the dashboard?",
          answer: "The dashboard is organized by role:\n• Use the sidebar menu to access different modules\n• Click on cards to view detailed information\n• Use the search bar to quickly find what you need\n• Click your profile avatar for account settings and logout\n• Check the notification bell for important updates",
        },
      ],
    },
    {
      id: "dashboard",
      title: "Dashboard & Overview",
      icon: LayoutDashboard,
      color: "text-green-600",
      topics: [
        {
          question: "What information is displayed on my dashboard?",
          answer: "Your dashboard shows:\n• Overview of your pending requests and approvals\n• Recent activity and notifications\n• Quick stats relevant to your role (invoices, payments, requests)\n• Shortcuts to frequently used features\n• Important alerts and reminders",
        },
        {
          question: "How do I customize my dashboard view?",
          answer: "Dashboard views are automatically customized based on your role:\n• Admin: System overview and user management\n• Accounts: Financial data, invoices, and payments\n• Marketing: Requests, estimates, and approvals\n• Staff: Personal requests and status updates\nContact your administrator if you need access to additional features.",
        },
      ],
    },
    {
      id: "requests",
      title: "Managing Requests",
      icon: FileText,
      color: "text-purple-600",
      topics: [
        {
          question: "How do I submit a new request?",
          answer: "To submit a request:\n1. Navigate to the relevant request type from the sidebar (Pest, Meeting, Flight, Hotel)\n2. Click 'New Request' or the '+' button\n3. Fill in all required fields marked with *\n4. Attach any supporting documents if needed\n5. Review your information\n6. Click 'Submit Request'\n7. You'll receive a confirmation and tracking number",
        },
        {
          question: "How do I track my request status?",
          answer: "Track your requests by:\n• Viewing the 'My Requests' page from the dashboard\n• Checking your notifications for status updates\n• Looking for status badges: Pending (yellow), Approved (green), Rejected (red), In Progress (blue)\n• Clicking on any request to see detailed status and history\n• Receiving email notifications for major status changes",
        },
        {
          question: "Can I edit or cancel a submitted request?",
          answer: "Request modifications depend on status:\n• Pending requests: Can be edited or cancelled\n• Under Review: Contact your approver to discuss changes\n• Approved requests: Cannot be edited; submit a new request if needed\n• Completed requests: View only\nTo cancel: Open the request and click 'Cancel Request' button",
        },
      ],
    },
    {
      id: "pest-control",
      title: "Pest Control Requests",
      icon: Bug,
      color: "text-red-600",
      topics: [
        {
          question: "How do I request pest control services?",
          answer: "To request pest control:\n1. Click 'Pest Requests' in the sidebar\n2. Click 'New Request'\n3. Select the affected location\n4. Describe the pest problem in detail\n5. Choose urgency level (Normal, Urgent, Emergency)\n6. Add photos if possible\n7. Submit the request\n8. An estimate will be prepared and sent for approval",
        },
        {
          question: "How long does pest control approval take?",
          answer: "Approval timeline varies by urgency:\n• Emergency: 2-4 hours\n• Urgent: 24 hours\n• Normal: 48-72 hours\nYou'll receive notifications at each stage of the approval process.",
        },
      ],
    },
    {
      id: "meetings",
      title: "Meeting Requests",
      icon: Calendar,
      color: "text-yellow-600",
      topics: [
        {
          question: "How do I schedule a meeting?",
          answer: "To schedule a meeting:\n1. Navigate to 'Meeting Requests'\n2. Click 'New Meeting'\n3. Enter meeting title and purpose\n4. Select date and time\n5. Choose location or mark as virtual\n6. Add attendees\n7. Include agenda if available\n8. Submit for approval",
        },
        {
          question: "Can I reschedule an approved meeting?",
          answer: "Yes, to reschedule:\n1. Open the meeting request\n2. Click 'Reschedule'\n3. Select new date/time\n4. Add a reason for the change\n5. Notify all attendees\nThe meeting will need re-approval if it's a significant change.",
        },
      ],
    },
    {
      id: "travel",
      title: "Flight & Hotel Requests",
      icon: Plane,
      color: "text-cyan-600",
      topics: [
        {
          question: "How do I request flight booking?",
          answer: "To request a flight:\n1. Go to 'Flight Requests'\n2. Click 'New Flight Request'\n3. Enter travel dates and destinations\n4. Select class of travel (Economy/Business)\n5. Provide trip purpose and justification\n6. Submit for approval\n7. Accounts will handle booking once approved",
        },
        {
          question: "How do I request hotel accommodation?",
          answer: "To request accommodation:\n1. Navigate to 'Hotel Requests'\n2. Click 'New Hotel Request'\n3. Enter check-in/check-out dates\n4. Select location and preferred hotel category\n5. Specify number of rooms needed\n6. Provide business justification\n7. Submit for approval",
        },
        {
          question: "What is the advance booking requirement?",
          answer: "Travel requests should be submitted:\n• Domestic travel: At least 5 business days in advance\n• International travel: At least 14 business days in advance\n• Emergency travel: Contact your supervisor directly\nEarly submission helps secure better rates and availability.",
        },
      ],
    },
    {
      id: "invoices",
      title: "Invoices & Payments",
      icon: Receipt,
      color: "text-orange-600",
      topics: [
        {
          question: "How do I view my invoices?",
          answer: "To view invoices:\n1. Navigate to 'Invoices' from the sidebar\n2. Use filters to find specific invoices:\n   - By date range\n   - By status (Sent, Paid, Overdue)\n   - By client name\n3. Click on any invoice to view details\n4. Download PDF copies for your records\n5. Track payment status",
        },
        {
          question: "How do I record a payment?",
          answer: "For Accounts staff:\n1. Go to 'Payments' section\n2. Click 'Record Payment'\n3. Select the invoice\n4. Enter payment amount and date\n5. Choose payment method (Bank Transfer, Cash, Cheque, Mobile Money)\n6. Add payment reference number\n7. Upload proof of payment if available\n8. Click 'Save Payment'",
        },
        {
          question: "How do payment reminders work?",
          answer: "Payment reminders are automatically sent:\n• 7 days before due date (courtesy reminder)\n• On due date\n• 7 days after due date (overdue)\n• 14 days after due date (urgent)\n• 30 days after due date (final notice)\nAccounts staff can also send manual reminders from the Reminders page.",
        },
      ],
    },
    {
      id: "approvals",
      title: "Approvals & Workflow",
      icon: CheckSquare,
      color: "text-indigo-600",
      topics: [
        {
          question: "How do I approve or reject requests?",
          answer: "For approvers (HOD, Director, Marketing Head):\n1. Check your 'Approvals' page for pending items\n2. Click on a request to review details\n3. Read through all information and attachments\n4. Click 'Approve' or 'Reject'\n5. Add comments explaining your decision\n6. The requester will be notified automatically",
        },
        {
          question: "What is the approval hierarchy?",
          answer: "Typical approval flow:\n1. Staff Member → Submits request\n2. HOD (Head of Department) → First approval\n3. Director → Final approval for major requests\n4. Accounts → Processes approved requests\nSome requests may require additional approvals based on amount or type.",
        },
        {
          question: "Can I delegate my approval authority?",
          answer: "To delegate approvals:\n1. Contact your system administrator\n2. Specify the delegate and time period\n3. Define which types of requests can be delegated\n4. Your delegate will receive approval notifications during the delegation period\nNote: Some high-value approvals cannot be delegated.",
        },
      ],
    },
    {
      id: "account-settings",
      title: "Account & Settings",
      icon: Users,
      color: "text-pink-600",
      topics: [
        {
          question: "How do I update my profile information?",
          answer: "To update your profile:\n1. Click your avatar in the top right\n2. Select 'Profile'\n3. Update your information:\n   - Full name\n   - Phone number\n   - Department (contact admin to change)\n   - Profile photo\n4. Click 'Save Changes'\nNote: Email and role changes must be done by an administrator.",
        },
        {
          question: "How do I enable/disable notifications?",
          answer: "To manage notifications:\n1. Go to Profile → Settings\n2. Navigate to 'Notifications' tab\n3. Choose which notifications to receive:\n   - Email notifications\n   - In-app notifications\n   - SMS alerts (if enabled)\n4. Set notification frequency\n5. Save your preferences",
        },
      ],
    },
  ]

  const filteredCategories = searchQuery
    ? helpCategories
        .map((category) => ({
          ...category,
          topics: category.topics.filter(
            (topic) =>
              topic.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
              topic.answer.toLowerCase().includes(searchQuery.toLowerCase())
          ),
        }))
        .filter((category) => category.topics.length > 0)
    : helpCategories

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId)
    const element = document.getElementById(sectionId)
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 flex-shrink-0">
          <div className="sticky top-6 space-y-4">
            {/* Back to Dashboard */}
            <Link href="/dashboard">
              <Button variant="outline" className="w-full justify-start gap-2">
                <Home className="h-4 w-4" />
                Back to Dashboard
              </Button>
            </Link>

            {/* Navigation Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Book className="h-5 w-5 text-primary" />
                  Topics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-1">
                {helpCategories.map((category) => {
                  const Icon = category.icon
                  const isActive = activeSection === category.id
                  return (
                    <button
                      key={category.id}
                      onClick={() => scrollToSection(category.id)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-left",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <Icon className={cn("h-4 w-4 flex-shrink-0", !isActive && category.color)} />
                      <span className="flex-1 truncate">{category.title}</span>
                      <Badge variant={isActive ? "secondary" : "outline"} className="ml-auto">
                        {category.topics.length}
                      </Badge>
                    </button>
                  )
                })}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <a
                  href="https://request.qccapps.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                    <ExternalLink className="h-4 w-4" />
                    Help Portal
                  </Button>
                </a>
                <a href="mailto:support@qccgh.com" className="w-full">
                  <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                    <Mail className="h-4 w-4" />
                    Email Support
                  </Button>
                </a>
                <a href="tel:+233302123456" className="w-full">
                  <Button variant="outline" size="sm" className="w-full justify-start gap-2">
                    <Phone className="h-4 w-4" />
                    Call Support
                  </Button>
                </a>
              </CardContent>
            </Card>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <HelpCircle className="h-8 w-8 text-primary" />
            Help & Support Center
          </h1>
          <p className="text-muted-foreground mt-2">
            Find answers to common questions and learn how to use the QCC Marketing & Accounts Tracker
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search for help topics, features, or questions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 text-base h-12"
            />
          </div>
        </CardContent>
      </Card>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-blue-200 bg-blue-50/50">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <ExternalLink className="h-5 w-5 text-blue-600" />
              Self-Service Portal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Request technical support, report issues, or ask questions through our dedicated help desk
            </p>
            <a
              href="https://request.qccapps.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex"
            >
              <Button variant="outline" className="w-full">
                Open Help Portal
                <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            </a>
          </CardContent>
        </Card>

        <Card className="border-green-200 bg-green-50/50">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Mail className="h-5 w-5 text-green-600" />
              Email Support
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Send us an email for non-urgent queries and detailed support requests
            </p>
            <a href="mailto:support@qccgh.com">
              <Button variant="outline" className="w-full">
                support@qccgh.com
              </Button>
            </a>
          </CardContent>
        </Card>

        <Card className="border-purple-200 bg-purple-50/50">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Phone className="h-5 w-5 text-purple-600" />
              Phone Support
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Call our support team during business hours (Mon-Fri, 8am-5pm)
            </p>
            <a href="tel:+233302123456">
              <Button variant="outline" className="w-full">
                +233 (0) 302 123 456
              </Button>
            </a>
          </CardContent>
        </Card>
      </div>

      {/* Help Topics */}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Help Topics</CardTitle>
          <CardDescription>
            Browse through frequently asked questions organized by category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {filteredCategories.map((category) => {
              const Icon = category.icon
              return (
                <div key={category.id} className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Icon className={`h-6 w-6 ${category.color}`} />
                    <h3 className="text-xl font-semibold">{category.title}</h3>
                    <Badge variant="secondary">{category.topics.length}</Badge>
                  </div>

                  <Accordion type="single" collapsible className="w-full">
                    {category.topics.map((topic, index) => (
                      <AccordionItem key={index} value={`${category.id}-${index}`}>
                        <AccordionTrigger className="text-left hover:no-underline">
                          <span className="font-medium">{topic.question}</span>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="prose prose-sm max-w-none">
                            {topic.answer.split("\n").map((line, i) => (
                              <p key={i} className="mb-2 last:mb-0 whitespace-pre-wrap">
                                {line}
                              </p>
                            ))}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              )
            })}
          </div>

          {filteredCategories.length === 0 && (
            <div className="text-center py-12">
              <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No results found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search terms or browse all topics above
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Additional Resources */}
      <Card className="border-amber-200 bg-amber-50/50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Still Need Help?
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm">
            If you couldn't find the answer you're looking for, our support team is here to help:
          </p>
          <div className="space-y-2">
            <div className="flex items-start gap-3">
              <div className="bg-amber-600 text-white rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
                1
              </div>
              <div>
                <p className="font-medium">Visit the Self-Service Portal</p>
                <p className="text-sm text-muted-foreground">
                  Submit a detailed help request with screenshots at{" "}
                  <a
                    href="https://request.qccapps.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline"
                  >
                    request.qccapps.com
                  </a>
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="bg-amber-600 text-white rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
                2
              </div>
              <div>
                <p className="font-medium">Email Our Support Team</p>
                <p className="text-sm text-muted-foreground">
                  Send detailed questions to support@qccgh.com with your staff number
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="bg-amber-600 text-white rounded-full w-6 h-6 flex items-center justify-center flex-shrink-0 mt-0.5">
                3
              </div>
              <div>
                <p className="font-medium">Call for Urgent Issues</p>
                <p className="text-sm text-muted-foreground">
                  For urgent matters, call +233 (0) 302 123 456 during business hours
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
        </div>
      </div>
    </div>
  )
}
