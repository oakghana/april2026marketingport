import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AlertCircle, HelpCircle, Mail, Phone } from "lucide-react"
import Link from "next/link"

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-6">
      <div className="container mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-4xl font-bold text-foreground">Welcome to QCC Tracker</h1>
          <p className="text-lg text-muted-foreground">Your account is pending activation</p>
        </div>

        <Card className="mb-6 border-warning bg-warning/5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-warning" />
              <CardTitle className="text-warning">Account Activation Required</CardTitle>
            </div>
            <CardDescription>
              Your account has been created successfully but needs to be activated by an administrator before you can
              access full services.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Please contact your system administrator to activate your account. Once activated, you'll have full access
              to all features based on your assigned role.
            </p>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <HelpCircle className="mb-2 h-8 w-8 text-primary" />
              <CardTitle>Help & Documentation</CardTitle>
              <CardDescription>Learn more about the QCC Tracker system</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-sm text-muted-foreground">
                Explore our comprehensive help documentation to understand how to use the system effectively.
              </p>
              <Button asChild className="w-full">
                <Link href="/dashboard/help">View Help Console</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Mail className="mb-2 h-8 w-8 text-primary" />
              <CardTitle>Contact Support</CardTitle>
              <CardDescription>Get in touch with our team</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>support@qccgh.com</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>+233-XX-XXX-XXXX</span>
              </div>
              <Button variant="outline" className="w-full mt-4 bg-transparent">
                Contact Administrator
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>What happens next?</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
              <li>An administrator will review your registration request</li>
              <li>Your account will be activated and assigned appropriate permissions</li>
              <li>You'll receive a notification when your account is ready</li>
              <li>You can then log in and access all features based on your role</li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
