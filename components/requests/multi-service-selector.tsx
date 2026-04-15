"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { X, Plus, CheckCircle2 } from "lucide-react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

export interface ServiceSelection {
  id: string
  service_id: string
  custom_service_name: string
  useCustomService: boolean
  quantity: number
  notes: string
}

interface MultiServiceSelectorProps {
  services: ServiceSelection[]
  onChange: (services: ServiceSelection[]) => void
  availableServices: Array<{ id: string; service_name: string }>
  maxServices?: number
}

export function MultiServiceSelector({
  services,
  onChange,
  availableServices,
  maxServices = 20,
}: MultiServiceSelectorProps) {
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [showCustomInput, setShowCustomInput] = useState(false)
  const [customServiceName, setCustomServiceName] = useState("")

  const addService = (serviceId: string, serviceName: string, isCustom: boolean = false) => {
    if (services.length >= maxServices) {
      return
    }

    const newService: ServiceSelection = {
      id: crypto.randomUUID(),
      service_id: isCustom ? "" : serviceId,
      custom_service_name: isCustom ? serviceName : "",
      useCustomService: isCustom,
      quantity: 1,
      notes: "",
    }

    onChange([...services, newService])
    setOpen(false)
    setShowCustomInput(false)
    setCustomServiceName("")
    setSearchQuery("")
  }

  const removeService = (serviceId: string) => {
    onChange(services.filter((s) => s.id !== serviceId))
  }

  const updateService = (serviceId: string, field: keyof ServiceSelection, value: any) => {
    onChange(
      services.map((s) => (s.id === serviceId ? { ...s, [field]: value } : s))
    )
  }

  const handleAddCustomService = () => {
    if (!customServiceName.trim()) return
    addService("", customServiceName.trim(), true)
  }

  const selectedServiceIds = new Set(services.filter(s => !s.useCustomService).map((s) => s.service_id))
  const filteredServices = availableServices.filter(
    (service) =>
      !selectedServiceIds.has(service.id) &&
      service.service_name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="space-y-4">
      {/* Service Selector */}
      <div className="flex gap-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="flex-1 justify-start"
              disabled={services.length >= maxServices}
            >
              <Plus className="mr-2 h-4 w-4" />
              {services.length >= maxServices
                ? `Maximum ${maxServices} services reached`
                : "Add Service"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[400px] p-0" align="start">
            <Command>
              <CommandInput
                placeholder="Search services..."
                value={searchQuery}
                onValueChange={setSearchQuery}
              />
              <CommandList>
                <CommandEmpty>
                  <div className="p-4 text-center">
                    <p className="text-sm text-muted-foreground mb-3">
                      No services found
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setShowCustomInput(true)}
                    >
                      <Plus className="mr-2 h-3 w-3" />
                      Add Custom Service
                    </Button>
                  </div>
                </CommandEmpty>
                <CommandGroup>
                  {filteredServices.map((service) => (
                    <CommandItem
                      key={service.id}
                      onSelect={() => addService(service.id, service.service_name)}
                      className="cursor-pointer"
                    >
                      <CheckCircle2 className="mr-2 h-4 w-4 opacity-50" />
                      {service.service_name}
                    </CommandItem>
                  ))}
                </CommandGroup>
                {filteredServices.length > 0 && (
                  <CommandGroup>
                    <CommandItem
                      onSelect={() => setShowCustomInput(true)}
                      className="cursor-pointer border-t"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      Add Custom Service
                    </CommandItem>
                  </CommandGroup>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {/* Custom Service Input */}
      {showCustomInput && (
        <Card className="border-dashed">
          <CardContent className="pt-6">
            <div className="space-y-3">
              <Label htmlFor="customService">Custom Service Name</Label>
              <div className="flex gap-2">
                <Input
                  id="customService"
                  value={customServiceName}
                  onChange={(e) => setCustomServiceName(e.target.value)}
                  placeholder="Enter custom service name"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleAddCustomService()
                    }
                  }}
                />
                <Button onClick={handleAddCustomService} size="sm">
                  Add
                </Button>
                <Button
                  onClick={() => {
                    setShowCustomInput(false)
                    setCustomServiceName("")
                  }}
                  variant="outline"
                  size="sm"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Selected Services */}
      {services.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Selected Services ({services.length}/{maxServices})</Label>
            {services.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onChange([])}
                className="text-destructive"
              >
                Clear All
              </Button>
            )}
          </div>

          <div className="space-y-3">
            {services.map((service, index) => {
              const serviceName = service.useCustomService
                ? service.custom_service_name
                : availableServices.find((s) => s.id === service.service_id)?.service_name || "Unknown"

              return (
                <Card key={service.id} className="relative">
                  <CardContent className="pt-6">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-2 right-2 h-6 w-6 p-0"
                      onClick={() => removeService(service.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>

                    <div className="space-y-3 pr-8">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">#{index + 1}</Badge>
                        <span className="font-semibold">{serviceName}</span>
                        {service.useCustomService && (
                          <Badge variant="secondary" className="text-xs">
                            Custom
                          </Badge>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <Label htmlFor={`quantity-${service.id}`} className="text-xs">
                            Quantity
                          </Label>
                          <Input
                            id={`quantity-${service.id}`}
                            type="number"
                            min="1"
                            value={service.quantity}
                            onChange={(e) =>
                              updateService(service.id, "quantity", parseInt(e.target.value) || 1)
                            }
                            className="h-9"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`notes-${service.id}`} className="text-xs">
                          Additional Notes (Optional)
                        </Label>
                        <Textarea
                          id={`notes-${service.id}`}
                          value={service.notes}
                          onChange={(e) => updateService(service.id, "notes", e.target.value)}
                          placeholder="Any specific instructions for this service..."
                          className="min-h-[60px] resize-none"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      )}

      {services.length === 0 && (
        <div className="border-2 border-dashed rounded-lg p-8 text-center text-muted-foreground">
          <p className="text-sm">No services selected yet</p>
          <p className="text-xs mt-1">Click "Add Service" to get started</p>
        </div>
      )}
    </div>
  )
}
