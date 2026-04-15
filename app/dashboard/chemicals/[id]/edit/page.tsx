"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mockChemicals } from "@/lib/mock-data"
import { useParams, useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"

export default function EditChemicalPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()

  const chemical = mockChemicals.find((c) => c.id === params.id)

  const [formData, setFormData] = useState({
    chemicalId: chemical?.chemicalId || "",
    name: chemical?.name || "",
    unit: chemical?.unit || "",
    rate: chemical?.rate || 0,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    toast({
      title: "Chemical Updated",
      description: `${formData.chemicalId} has been updated successfully.`,
    })
    router.push("/dashboard/chemicals")
  }

  if (!chemical) {
    return <div className="p-6">Chemical not found</div>
  }

  return (
    <div className="p-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-normal text-gray-600">Edit Chemical : - {chemical.name}</h1>
        </div>

        <div className="p-6">
          <form onSubmit={handleSubmit} className="space-y-6 max-w-2xl">
            <div className="space-y-2">
              <Label htmlFor="chemicalId" className="text-gray-700">
                Chemical ID
              </Label>
              <Input
                id="chemicalId"
                value={formData.chemicalId}
                onChange={(e) => setFormData({ ...formData, chemicalId: e.target.value })}
                className="bg-gray-100"
                readOnly
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="name" className="text-gray-700">
                Chemical Name
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="unit" className="text-gray-700">
                Chemical Unit
              </Label>
              <Input
                id="unit"
                value={formData.unit}
                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="rate" className="text-gray-700">
                Chemical Rate
              </Label>
              <Input
                id="rate"
                type="number"
                step="0.001"
                value={formData.rate}
                onChange={(e) => setFormData({ ...formData, rate: Number.parseFloat(e.target.value) })}
                required
              />
            </div>

            <Button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white">
              Update {formData.chemicalId}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
