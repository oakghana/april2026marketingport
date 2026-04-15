"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import Image from "next/image"

export default function PaymentSummaryPage() {
  const [dateFrom, setDateFrom] = useState("27/10/2025")
  const [dateTo, setDateTo] = useState("27/10/2025")

  const summaryData = [
    {
      invoiceId: "ET416-586-460",
      date: "04/11/23",
      client: "PBC LIMITED",
      status: "INVOICE RAISED",
      payments: "",
      region: "ASHANTI",
    },
    {
      invoiceId: "ET266-581-484",
      date: "04/11/23",
      client: "ECOBANK - KNUST BRANCH",
      status: "INVOICE RAISED",
      payments: "",
      region: "ASHANTI",
    },
    {
      invoiceId: "ET206-790-763",
      date: "04/11/23",
      client: "ECOBANK-STADIUM",
      status: "INVOICE RAISED",
      payments: "",
      region: "ASHANTI",
    },
    {
      invoiceId: "ET902-550-562",
      date: "04/11/23",
      client: "ECOBANK - Abrepo",
      status: "INVOICE RAISED",
      payments: "",
      region: "ASHANTI REGION",
    },
    {
      invoiceId: "ET607-740-520",
      date: "04/11/23",
      client: "ECOBANK - SUAME",
      status: "INVOICE RAISED",
      payments: "",
      region: "ASHANTI",
    },
    {
      invoiceId: "ET788-435-312",
      date: "04/12/23",
      client: "Mr. Boakye Antwi",
      status: "INVOICE RAISED",
      payments: "",
      region: "",
    },
    {
      invoiceId: "",
      date: "04/12/23",
      client: "Mr. Boakye Antwi",
      status: "PAYMENT EFFECTED",
      payments: "735.55",
      region: "KAASE INLAND PORT Yaw Owusu Kwarteng",
    },
    {
      invoiceId: "ET511-037-792",
      date: "04/17/23",
      client: "POKUPHARMA LIMITED",
      status: "INVOICE RAISED AND SENT TO CLIENT",
      payments: "",
      region: "Yaw Owusu Kwarteng",
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header with Logo */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Image src="/logo.png" alt="QCC Logo" width={120} height={40} className="object-contain" />
        </div>
        <Button variant="outline" className="bg-cyan-500 text-white hover:bg-cyan-600">
          Export to Excel
        </Button>
      </div>

      <div>
        <h1 className="text-2xl font-semibold text-gray-700 text-center">SELECT PAYMENT SUMMARY DATES HERE</h1>
      </div>

      <Card>
        <CardContent className="p-6">
          {/* Date Range Selector */}
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div>
              <Label className="text-sm font-semibold">From</Label>
              <Input type="text" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-sm font-semibold">To</Label>
              <Input type="text" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="mt-1" />
            </div>
            <div className="flex items-end">
              <Button className="bg-cyan-500 hover:bg-cyan-600 w-full">Export to Excel</Button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">INVOICE ID</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">DATE</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">CLIENT</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">STATUS</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">PAYMENTS</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">REGION/BY</th>
                </tr>
              </thead>
              <tbody>
                {summaryData.map((row, index) => (
                  <tr key={index} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                    <td className="px-4 py-3 text-sm text-gray-700">{row.invoiceId}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{row.date}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{row.client}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{row.status}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{row.payments}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">{row.region}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between mt-6">
            <div className="text-sm text-gray-600">Showing 1 to 8 of 8 entries</div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled>
                Previous
              </Button>
              <Button variant="outline" size="sm" className="bg-blue-600 text-white hover:bg-blue-700">
                1
              </Button>
              <Button variant="outline" size="sm" disabled>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
