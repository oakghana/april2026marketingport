"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"

export interface SearchableSelectItem {
  id: string | number
  name: string
  description?: string
  region?: string
  [key: string]: any
}

interface SearchableSelectProps {
  items: SearchableSelectItem[]
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  allowAdd?: boolean
  addLabel?: string
  lookupType?: "departments" | "locations" | "ranks" | "roles" | "chemicals" | "clients" | "pest-services"
  onItemAdded?: () => void
  className?: string
}

export function SearchableSelect({
  items,
  value,
  onValueChange,
  placeholder = "Select item...",
  searchPlaceholder = "Search...",
  emptyText = "No item found.",
  disabled = false,
  allowAdd = false,
  addLabel = "Add new item",
  lookupType,
  onItemAdded,
  className,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false)
  const [showAddDialog, setShowAddDialog] = React.useState(false)
  const [isAdding, setIsAdding] = React.useState(false)
  const [newItemData, setNewItemData] = React.useState<Record<string, string>>({})
  const { toast } = useToast()

  // Show search if more than 10 items
  const showSearch = items.length > 10

  const selectedItem = items.find((item) => item.id.toString() === value)

  const getAddFields = () => {
    switch (lookupType) {
      case "departments":
        return [
          { name: "name", label: "Department Name", type: "text", required: true },
          { name: "description", label: "Description", type: "textarea", required: false },
        ]
      case "locations":
        return [
          { name: "name", label: "Location Name", type: "text", required: true },
          { name: "address", label: "Address", type: "text", required: false },
          { name: "region", label: "Region", type: "text", required: false },
          { name: "gps_code", label: "GPS Code", type: "text", required: false },
        ]
      case "ranks":
        return [
          { name: "name", label: "Rank Name", type: "text", required: true },
          { name: "level", label: "Level", type: "number", required: false },
        ]
      case "roles":
        return [
          { name: "name", label: "Role Name", type: "text", required: true },
          { name: "display_name", label: "Display Name", type: "text", required: true },
          { name: "description", label: "Description", type: "textarea", required: false },
        ]
      case "chemicals":
        return [
          { name: "name", label: "Chemical Name", type: "text", required: true },
          { name: "category", label: "Category", type: "text", required: false },
          { name: "unit", label: "Unit", type: "text", required: false },
          { name: "rate", label: "Rate", type: "number", required: false },
          { name: "description", label: "Description", type: "textarea", required: false },
        ]
      case "clients":
        return [
          { name: "name", label: "Client Name", type: "text", required: true },
          { name: "email", label: "Email", type: "email", required: false },
          { name: "phone", label: "Phone", type: "text", required: false },
          { name: "address", label: "Address", type: "text", required: false },
        ]
      case "pest-services":
        return [
          { name: "service_name", label: "Service Name", type: "text", required: true },
          { name: "description", label: "Description", type: "textarea", required: false },
        ]
      default:
        return [{ name: "name", label: "Name", type: "text", required: true }]
    }
  }

  const handleAddNew = async () => {
    if (!lookupType) return

    setIsAdding(true)
    try {
      const response = await fetch(`/api/admin/lookup/${lookupType}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newItemData),
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast({
          title: "Success",
          description: `${addLabel} added successfully`,
        })
        setShowAddDialog(false)
        setNewItemData({})
        onItemAdded?.()
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to add item",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("[v0] Error adding item:", error)
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      })
    } finally {
      setIsAdding(false)
    }
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className={cn("w-full justify-between", className)}
            disabled={disabled}
          >
            {selectedItem ? (
              <span className="truncate">
                {selectedItem.name}
                {selectedItem.region && ` (${selectedItem.region})`}
              </span>
            ) : (
              placeholder
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            {showSearch && <CommandInput placeholder={searchPlaceholder} />}
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              <CommandGroup>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={item.name}
                    onSelect={() => {
                      onValueChange(item.id.toString())
                      setOpen(false)
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", value === item.id.toString() ? "opacity-100" : "opacity-0")} />
                    <div className="flex flex-col">
                      <span>
                        {item.name}
                        {item.region && ` (${item.region})`}
                      </span>
                      {item.description && (
                        <span className="text-xs text-muted-foreground truncate">{item.description}</span>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
              {allowAdd && lookupType && (
                <>
                  <CommandSeparator />
                  <CommandGroup>
                    <CommandItem
                      onSelect={() => {
                        setOpen(false)
                        setShowAddDialog(true)
                      }}
                      className="text-primary"
                    >
                      <Plus className="mr-2 h-4 w-4" />
                      {addLabel}
                    </CommandItem>
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{addLabel}</DialogTitle>
            <DialogDescription>Fill in the details below to add a new item to the list.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {getAddFields().map((field) => (
              <div key={field.name} className="space-y-2">
                <Label htmlFor={field.name}>
                  {field.label}
                  {field.required && " *"}
                </Label>
                {field.type === "textarea" ? (
                  <textarea
                    id={field.name}
                    className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    value={newItemData[field.name] || ""}
                    onChange={(e) => setNewItemData({ ...newItemData, [field.name]: e.target.value })}
                    required={field.required}
                  />
                ) : (
                  <Input
                    id={field.name}
                    type={field.type}
                    value={newItemData[field.name] || ""}
                    onChange={(e) => setNewItemData({ ...newItemData, [field.name]: e.target.value })}
                    required={field.required}
                  />
                )}
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowAddDialog(false)
                setNewItemData({})
              }}
              disabled={isAdding}
            >
              Cancel
            </Button>
            <Button onClick={handleAddNew} disabled={isAdding}>
              {isAdding ? "Adding..." : "Add"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
