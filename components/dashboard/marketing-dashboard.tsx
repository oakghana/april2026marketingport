import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { Bug, Calendar, Plane, Users } from "lucide-react"

export function MarketingDashboard() {
  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Marketing Staff Dashboard</h1>
        <p className="text-muted-foreground mt-1">Home › Marketing Staff Module</p>
      </div>

      {/* Stats Grid - matching the reference design */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* Yellow Card */}
        <Card className="bg-yellow-400 border-yellow-400">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <div className="text-4xl font-bold text-gray-800">580</div>
              <CardTitle className="text-sm font-normal text-gray-700 mt-2">2023/24 NUMBER OF PESTS REQUEST</CardTitle>
            </div>
            <Bug className="h-12 w-12 text-gray-600 opacity-50" />
          </CardHeader>
        </Card>

        {/* Cyan Card */}
        <Card className="bg-cyan-500 border-cyan-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <div className="text-4xl font-bold text-white">2,755</div>
              <CardTitle className="text-sm font-normal text-white mt-2">2023/24 ESTIMATES ON PESTS</CardTitle>
            </div>
            <Users className="h-12 w-12 text-white opacity-50" />
          </CardHeader>
        </Card>

        {/* Teal Card */}
        <Card className="bg-teal-600 border-teal-600">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <div className="text-4xl font-bold text-white">504</div>
              <CardTitle className="text-sm font-normal text-white mt-2">2023/24 QCC'S MEETING REQUESTS</CardTitle>
            </div>
            <Calendar className="h-12 w-12 text-white opacity-50" />
          </CardHeader>
        </Card>

        {/* Red Card */}
        <Card className="bg-red-500 border-red-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <div className="text-4xl font-bold text-white">760</div>
              <CardTitle className="text-sm font-normal text-white mt-2">PEST SERVICES FROM 2021 TO DATE</CardTitle>
            </div>
            <Bug className="h-12 w-12 text-white opacity-50" />
          </CardHeader>
        </Card>

        {/* White Card */}
        <Card className="bg-white border-gray-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <div className="text-4xl font-bold text-gray-800">754</div>
              <CardTitle className="text-sm font-normal text-gray-600 mt-2">ALL MEETING REQUESTS SINCE 2021</CardTitle>
            </div>
            <Calendar className="h-12 w-12 text-gray-400 opacity-50" />
          </CardHeader>
        </Card>

        {/* Purple Card */}
        <Card className="bg-purple-500 border-purple-500">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <div className="text-4xl font-bold text-white">67</div>
              <CardTitle className="text-sm font-normal text-white mt-2">ALL FLIGHT REQUESTS SINCE 2021</CardTitle>
            </div>
            <Plane className="h-12 w-12 text-white opacity-50" />
          </CardHeader>
        </Card>

        {/* Gray Card */}
        <Card className="bg-gray-300 border-gray-300">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <div className="text-4xl font-bold text-gray-800">61</div>
              <CardTitle className="text-sm font-normal text-gray-700 mt-2">TOTAL CARDS REQUEST ONLINE</CardTitle>
            </div>
            <Users className="h-12 w-12 text-gray-600 opacity-50" />
          </CardHeader>
        </Card>
      </div>

      {/* QCC Logo Section */}
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="relative h-32 w-32">
          <img src="/images/cocobod-logo.png" alt="COCOBOD Logo" className="object-contain" />
        </div>
        <div className="text-center">
          <h2 className="text-4xl font-bold">
            <span className="text-red-600">Quality Control</span>
          </h2>
          <p className="text-2xl text-green-700 font-medium">Company Limited.</p>
        </div>
        <p className="text-sm text-gray-600 mt-8">ALL RIGHT RESERVED TO THE IS DEPARTMENT @2021</p>
      </div>
    </div>
  )
}
