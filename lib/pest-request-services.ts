import type { SupabaseClient } from "@supabase/supabase-js"

export type ServiceInput = {
  service_id?: string | number | null
  custom_service_name?: string | null
  quantity?: number | null
  notes?: string | null
}

export type NormalizedService = {
  id: string | number
  service_id: string | number | null
  custom_service_name: string | null
  quantity: number
  notes: string | null
  pest_service_types?: {
    id: string | number
    service_name: string | null
  } | null
}

type GenericSupabase = SupabaseClient<any, "public", any>

const LEGACY_TABLE = "pest_requests_services"

const isRelationMissing = (error: any) => error?.code === "42P01" || /does not exist/i.test(error?.message || "")
const isInvalidInput = (error: any) => error?.code === "22P02"

const isNumericId = (value: string | number) => {
  if (typeof value === "number") {
    return Number.isFinite(value)
  }
  return /^[0-9]+$/.test(value)
}

const normalizeLegacyRows = async (
  supabase: GenericSupabase,
  rows: Array<any>,
): Promise<NormalizedService[]> => {
  if (!rows?.length) {
    return []
  }

  const serviceIds = Array.from(
    new Set(
      rows
        .map((row) => (row.service_type_id !== null && row.service_type_id !== undefined ? Number(row.service_type_id) : null))
        .filter((id): id is number => id !== null && Number.isFinite(id)),
    ),
  )

  let serviceNameMap = new Map<number, string>()
  if (serviceIds.length > 0) {
    const { data: serviceTypes, error } = await supabase
      .from("pest_service_types")
      .select("id, service_name")
      .in("id", serviceIds)

    if (!error && serviceTypes) {
      serviceNameMap = new Map(serviceTypes.map((service: any) => [Number(service.id), service.service_name]))
    } else if (error && !isRelationMissing(error)) {
      console.error("[PestRequestServices] Failed to load service names for legacy rows", error)
    }
  }

  return rows.map((row) => {
    const legacyServiceId = row.service_type_id !== undefined && row.service_type_id !== null ? Number(row.service_type_id) : null
    return {
      id: row.id ?? `legacy-${Math.random().toString(36).slice(2)}`,
      service_id: legacyServiceId,
      custom_service_name: row.custom_service_name || null,
      quantity: row.quantity ?? 1,
      notes: row.notes || null,
      pest_service_types:
        legacyServiceId !== null
          ? {
              id: legacyServiceId,
              service_name: serviceNameMap.get(legacyServiceId) || row.service_name || null,
            }
          : null,
    }
  })
}

export async function fetchPestRequestServices(
  supabase: GenericSupabase,
  requestId: string | number,
): Promise<NormalizedService[]> {
  const normalizedId = requestId

  const { data, error } = await supabase
    .from("pest_request_services")
    .select(`id, service_id, custom_service_name, quantity, notes, pest_service_types(id, service_name)`)
    .eq("pest_request_id", normalizedId)

  if (!error && Array.isArray(data) && data.length > 0) {
    return data.map((service: any) => ({
      ...service,
      pest_service_types: Array.isArray(service.pest_service_types)
        ? service.pest_service_types[0] || null
        : service.pest_service_types || null,
    }))
  }

  if (error && !isRelationMissing(error)) {
    console.error(`[PestRequestServices] Primary table query failed for request ${requestId}`, error)
  }

  const legacyResponse = await supabase
    .from(LEGACY_TABLE)
    .select("id, pest_request_id, service_type_id, custom_service_name, quantity, notes")
    .eq("pest_request_id", normalizedId)

  if (legacyResponse.error) {
    if (!isRelationMissing(legacyResponse.error) && !(isInvalidInput(legacyResponse.error) && !isNumericId(String(requestId)))) {
      console.error(`[PestRequestServices] Legacy table query failed for request ${requestId}`, legacyResponse.error)
    }
    return []
  }

  return normalizeLegacyRows(supabase, legacyResponse.data || [])
}

const insertIntoPrimary = async (
  supabase: GenericSupabase,
  requestId: string | number,
  services: ServiceInput[],
) => {
  if (!services.length) {
    return null
  }

  const entries = services.map((service) => ({
    pest_request_id: requestId,
    service_id: service.service_id ?? null,
    custom_service_name: service.custom_service_name || null,
    quantity: service.quantity ?? 1,
    notes: service.notes || null,
  }))

  const { error } = await supabase.from("pest_request_services").insert(entries)
  return error ?? null
}

const insertIntoLegacy = async (
  supabase: GenericSupabase,
  requestId: string | number,
  services: ServiceInput[],
) => {
  if (!services.length || !isNumericId(String(requestId))) {
    return null
  }

  const entries = services.map((service) => ({
    pest_request_id: Number(requestId),
    service_type_id:
      service.service_id !== undefined && service.service_id !== null && service.service_id !== ""
        ? Number(service.service_id)
        : null,
    custom_service_name: service.custom_service_name || null,
    quantity: service.quantity ?? 1,
    notes: service.notes || null,
  }))

  const { error } = await supabase.from(LEGACY_TABLE).insert(entries)
  return error ?? null
}

export async function insertPestRequestServices(
  supabase: GenericSupabase,
  requestId: string | number,
  services: ServiceInput[],
) {
  if (!services.length) {
    return
  }

  const primaryError = await insertIntoPrimary(supabase, requestId, services)

  if (primaryError && !isRelationMissing(primaryError)) {
    console.error(`[PestRequestServices] Primary insert failed for request ${requestId}`, primaryError)
  }

  if (!primaryError) {
    return
  }

  const legacyError = await insertIntoLegacy(supabase, requestId, services)
  if (legacyError && !isRelationMissing(legacyError) && !isInvalidInput(legacyError)) {
    console.error(`[PestRequestServices] Legacy insert failed for request ${requestId}`, legacyError)
  }
}

const deletePrimary = async (supabase: GenericSupabase, requestId: string | number) => {
  const { error } = await supabase.from("pest_request_services").delete().eq("pest_request_id", requestId)
  return error ?? null
}

const deleteLegacy = async (supabase: GenericSupabase, requestId: string | number) => {
  if (!isNumericId(String(requestId))) {
    return null
  }
  const { error } = await supabase.from(LEGACY_TABLE).delete().eq("pest_request_id", Number(requestId))
  return error ?? null
}

export async function replacePestRequestServices(
  supabase: GenericSupabase,
  requestId: string | number,
  services: ServiceInput[],
) {
  const deleteError = await deletePrimary(supabase, requestId)
  if (deleteError && !isRelationMissing(deleteError)) {
    console.error(`[PestRequestServices] Failed to clear primary services for request ${requestId}`, deleteError)
  }

  const legacyDeleteError = await deleteLegacy(supabase, requestId)
  if (legacyDeleteError && !isRelationMissing(legacyDeleteError) && !isInvalidInput(legacyDeleteError)) {
    console.error(`[PestRequestServices] Failed to clear legacy services for request ${requestId}`, legacyDeleteError)
  }

  if (!services.length) {
    return
  }

  await insertPestRequestServices(supabase, requestId, services)
}
