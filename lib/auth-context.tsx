"use client"

import type React from "react"

import { createContext, useContext, useEffect, useState, useRef, useMemo, useCallback } from "react"
import { usePathname, useRouter } from "next/navigation"
import { createBrowserClient } from "@supabase/ssr"
import { useToast } from "@/hooks/use-toast"

interface UserProfile {
  id: string
  email: string
  full_name: string
  phone: string
  staff_number: string
  role_id: number
  role_name: string
  role_display_name: string
  department_id: number | null
  department_name: string | null
  location_id: number | null
  location_name: string | null
  location_type: string | null
  rank: string | null
  user_type: string
  is_active: boolean
}

interface AuthContextType {
  user: UserProfile | null
  loading: boolean
  initialLoadComplete: boolean
  signOut: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  initialLoadComplete: false,
  signOut: async () => {},
  refreshUser: async () => {},
})

let pendingProfileFetch: Promise<UserProfile | null> | null = null
let abortController: AbortController | null = null

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [initialLoadComplete, setInitialLoadComplete] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const { toast } = useToast()
  const fetchAttempted = useRef(false)
  const retryCount = useRef(0)
  const maxRetries = 3
  const unsubscribeRef = useRef<(() => void) | null>(null)

  const supabase = useMemo(
    () => createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),
    [],
  )

  const fetchUserProfile = async (userId: string): Promise<UserProfile | null> => {
    if (abortController) {
      abortController.abort()
    }
    abortController = new AbortController()

    if (pendingProfileFetch) {
      console.log("[v0] Reusing pending profile fetch")
      return pendingProfileFetch
    }

    // Create a new fetch promise
    pendingProfileFetch = (async () => {
      try {
        console.log("[v0] Fetching user profile for:", userId)

        const response = await fetch("/api/auth/profile", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          cache: "no-store",
          credentials: "include",
          signal: abortController?.signal,
        })

        const contentType = response.headers.get("content-type")
        const isJson = contentType?.includes("application/json")

        if (!response.ok) {
          let errorMessage = `HTTP ${response.status}`

          try {
            if (isJson) {
              const errorData = await response.json()
              errorMessage = errorData.error || errorMessage
            } else {
              const errorText = await response.text()
              errorMessage = errorText || errorMessage
            }
          } catch (parseError) {
            console.error("[v0] Failed to parse error response:", parseError)
          }

          // Log 401 as info (expected when not logged in), others as error
          if (response.status === 401) {
            console.log("[v0] Profile fetch: Unauthorized (expected when not logged in)")
          } else {
            console.error("[v0] Profile fetch failed:", response.status, errorMessage)
          }

          if (response.status === 429) {
            retryCount.current++
            if (retryCount.current <= maxRetries) {
              const backoffDelay = Math.min(1000 * Math.pow(2, retryCount.current), 10000)
              console.log(
                `[v0] Rate limited, retrying in ${backoffDelay}ms (attempt ${retryCount.current}/${maxRetries})`,
              )

              await new Promise((resolve) => setTimeout(resolve, backoffDelay))
              pendingProfileFetch = null
              return fetchUserProfile(userId)
            } else {
              console.error("[v0] Max retries reached for rate limit")
              toast({
                title: "Too Many Requests",
                description: "Please wait a moment and refresh the page.",
                variant: "destructive",
              })
              return null
            }
          }

          if (response.status === 401) {
            console.log("[v0] Session expired or invalid, signing out")
            // Clear the session
            await supabase.auth.signOut()
            setUser(null)

            if (!fetchAttempted.current) {
              toast({
                title: "Session Expired",
                description: "Your session has expired. Please log in again.",
                variant: "destructive",
              })
            }

            // Redirect to login
            router.push("/?error=session_expired")
            return null
          }

          if (!fetchAttempted.current) {
            toast({
              title: "Profile Loading Error",
              description: "Unable to load your profile. Please refresh the page or try logging in again.",
              variant: "destructive",
            })
          }

          return null
        }

        if (!isJson) {
          console.error("[v0] Profile API returned non-JSON response:", contentType)
          throw new Error("Invalid response format from profile API")
        }

        const profileData: UserProfile = await response.json()

        // Reset retry count on success
        retryCount.current = 0

        console.log("[v0] Profile loaded successfully for:", profileData.email)
        return profileData
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          console.log("[v0] Profile fetch was cancelled (expected behavior)")
          return null
        }

        console.error("[v0] Error fetching profile:", error)
        pendingProfileFetch = null
        return null
      } finally {
        // Clear pending fetch after completion or error
        pendingProfileFetch = null
      }
    })()

    return pendingProfileFetch
  }

  const refreshUser = useCallback(async () => {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()
    if (authUser) {
      const profile = await fetchUserProfile(authUser.id)
      setUser(profile)
    }
  }, [supabase])

  useEffect(() => {
    if (pathname?.startsWith("/pay/")) {
      setLoading(false)
      setInitialLoadComplete(true)
      return
    }

    if (fetchAttempted.current) return
    fetchAttempted.current = true

    console.log("[v0] AuthContext: Starting session check...")

    // Check current session
    supabase.auth.getSession().then(async ({ data: { session }, error }) => {
      if (error) {
        console.error("[v0] Session error:", error.message)
        setLoading(false)
        setInitialLoadComplete(true)
        return
      }

      console.log("[v0] Session check result:", session ? "Session found" : "No session")

      if (session?.user) {
        console.log("[v0] Fetching profile for user:", session.user.id)

        // Validate session by trying to get user (this verifies token with server)
        const {
          data: { user: validatedUser },
          error: validationError,
        } = await supabase.auth.getUser()

        if (validationError || !validatedUser) {
          console.warn("[v0] Session validation failed, clearing stale session:", validationError?.message)
          await supabase.auth.signOut()
          setUser(null)
          setLoading(false)
          setInitialLoadComplete(true)
          toast({
            title: "Session Expired",
            description: "Please log in again.",
            variant: "destructive",
          })
          router.push("/?error=session_expired")
          return
        }

        fetchUserProfile(session.user.id).then((profile) => {
          console.log("[v0] Profile fetch complete:", profile ? "Success" : "Failed")
          setUser(profile)
          setLoading(false)
          setInitialLoadComplete(true)
        })
      } else {
        console.log("[v0] No active session, user not logged in")
        setLoading(false)
        setInitialLoadComplete(true)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log("[v0] Auth state changed:", event, session ? "Session exists" : "No session")

      if (session?.user) {
        const profile = await fetchUserProfile(session.user.id)
        setUser(profile)
      } else {
        setUser(null)
      }
      setLoading(false)
    })

    unsubscribeRef.current = () => subscription.unsubscribe()

    return () => {
      if (abortController) {
        abortController.abort()
      }
      unsubscribeRef.current?.()
    }
  }, [supabase, router, toast, pathname])

  const signOut = useCallback(async () => {
    if (abortController) {
      abortController.abort()
    }
    await supabase.auth.signOut()
    setUser(null)
    router.push("/")
  }, [supabase, router])

  return (
    <AuthContext.Provider value={{ user, loading, initialLoadComplete, signOut, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
