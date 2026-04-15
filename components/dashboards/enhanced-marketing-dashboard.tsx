"use client"

import { useEffect, useState, useCallback, useRef } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Briefcase from "lucide-react/dist/esm/icons/briefcase"
import Clock from "lucide-react/dist/esm/icons/clock"
import CheckCircle from "lucide-react/dist/esm/icons/check-circle"
import Plane from "lucide-react/dist/esm/icons/plane"
import Hotel from "lucide-react/dist/esm/icons/hotel"
import FileText from "lucide-react/dist/esm/icons/file-text"
import TrendingUp from "lucide-react/dist/esm/icons/trending-up"
import DollarSign from "lucide-react/dist/esm/icons/dollar-sign"
import AlertCircle from "lucide-react/dist/esm/icons/alert-circle"
import Bell from "lucide-react/dist/esm/icons/bell"
import Zap from "lucide-react/dist/esm/icons/zap"
import Target from "lucide-react/dist/esm/icons/target"
import Sparkles from "lucide-react/dist/esm/icons/sparkles"
import { motion, AnimatePresence } from "framer-motion"

interface DashboardMetrics {
  requests: {
    total: number
    assigned: number
    pending: number
    inProgress: number
    completed: number
    recent: number
  }
  estimates: {
    total: number
    pending: number
    approved: number
    value: number
  }
  travel: {
    pendingFlights: number
    pendingHotels: number
    pendingCards: number
  }
}

export function EnhancedMarketingDashboard({ user }: { user: any }) {
  const router = useRouter()
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [newRequestAlert, setNewRequestAlert] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const playNotificationSound = () => {
    // Create a simple notification beep using Web Audio API
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
    const oscillator = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    oscillator.frequency.value = 800
    oscillator.type = 'sine'
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5)
    
    oscillator.start(audioContext.currentTime)
    oscillator.stop(audioContext.currentTime + 0.5)
  }

  const fetchMetrics = useCallback(async () => {
    if (!user?.id) return

    try {
      const response = await fetch(
        `/api/marketing/dashboard-metrics?userId=${user.id}&userRole=${encodeURIComponent(user.role_name || "")}`
      )

      if (response.ok) {
        const data = await response.json()
        if (data.success && data.metrics) {
          const oldPending = metrics?.requests.pending || 0
          const newPending = data.metrics.requests.pending
          
          // Play sound if new requests arrived
          if (newPending > oldPending && oldPending > 0) {
            playNotificationSound()
            setNewRequestAlert(true)
            setTimeout(() => setNewRequestAlert(false), 3000)
          }
          
          setMetrics(data.metrics)
        }
      }
    } catch (error) {
      console.error("Error fetching metrics:", error)
    } finally {
      setLoading(false)
    }
  }, [user, metrics?.requests.pending])

  useEffect(() => {
    fetchMetrics()
    // Refresh every 30 seconds
    const interval = setInterval(fetchMetrics, 30000)
    return () => clearInterval(interval)
  }, [fetchMetrics])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto mb-4" />
          <p className="text-muted-foreground">Loading your workspace...</p>
        </div>
      </div>
    )
  }

  const statCards = [
    {
      title: "Pending Requests",
      value: metrics?.requests.pending || 0,
      icon: AlertCircle,
      gradient: "from-red-500 to-orange-500",
      bgGradient: "from-red-50 to-orange-50",
      iconColor: "text-red-600",
      link: "/dashboard/pest-requests",
      pulse: (metrics?.requests.pending || 0) > 0,
      badge: "Urgent"
    },
    {
      title: "Assigned to You",
      value: metrics?.requests.assigned || 0,
      icon: Target,
      gradient: "from-blue-500 to-cyan-500",
      bgGradient: "from-blue-50 to-cyan-50",
      iconColor: "text-blue-600",
      link: "/dashboard/pest-requests",
      badge: "Active"
    },
    {
      title: "In Progress",
      value: metrics?.requests.inProgress || 0,
      icon: Clock,
      gradient: "from-amber-500 to-yellow-500",
      bgGradient: "from-amber-50 to-yellow-50",
      iconColor: "text-amber-600",
      link: "/dashboard/pest-requests"
    },
    {
      title: "Completed",
      value: metrics?.requests.completed || 0,
      icon: CheckCircle,
      gradient: "from-green-500 to-emerald-500",
      bgGradient: "from-green-50 to-emerald-50",
      iconColor: "text-green-600",
      link: "/dashboard/pest-requests",
      badge: "Success"
    },
    {
      title: "Total Estimates",
      value: metrics?.estimates.total || 0,
      icon: FileText,
      gradient: "from-purple-500 to-pink-500",
      bgGradient: "from-purple-50 to-pink-50",
      iconColor: "text-purple-600",
      link: "/dashboard/estimates"
    },
    {
      title: "Estimate Value",
      value: `GH₵ ${(metrics?.estimates.value || 0).toLocaleString()}`,
      icon: DollarSign,
      gradient: "from-indigo-500 to-purple-500",
      bgGradient: "from-indigo-50 to-purple-50",
      iconColor: "text-indigo-600",
      link: "/dashboard/estimates",
      badge: "Revenue"
    },
    {
      title: "Flight Requests",
      value: metrics?.travel.pendingFlights || 0,
      icon: Plane,
      gradient: "from-sky-500 to-blue-500",
      bgGradient: "from-sky-50 to-blue-50",
      iconColor: "text-sky-600",
      link: "/dashboard/flight-requests"
    },
    {
      title: "Hotel Requests",
      value: metrics?.travel.pendingHotels || 0,
      icon: Hotel,
      gradient: "from-teal-500 to-cyan-500",
      bgGradient: "from-teal-50 to-cyan-50",
      iconColor: "text-teal-600",
      link: "/dashboard/hotel-requests"
    }
  ]

  return (
    <div className="space-y-6">
      {/* Hero Section - Professional */}
      <div className="border-b pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {user?.full_name?.split(' ')[0] || 'Marketing Professional'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Marketing Command Center • {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* New Request Alert */}
      <AnimatePresence>
        {newRequestAlert && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-slate-50 border border-slate-200 text-slate-900 p-3 rounded-lg flex items-center gap-2"
          >
            <Bell className="h-5 w-5 text-slate-600" />
            <span className="font-medium">New request arrived. Check your pending queue.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats Grid - Enhanced with Floating Badges */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.3 }}
            whileHover={{ scale: 1.02, y: -4 }}
            className="cursor-pointer relative group"
            onClick={() => router.push(card.link)}
          >
            {/* Floating Badge */}
            {card.badge && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: index * 0.1 + 0.2 }}
                className="absolute -top-2 -right-2 z-10"
              >
                <Badge className={`bg-gradient-to-r ${card.gradient} text-white shadow-lg px-3 py-1 text-xs font-semibold border-2 border-white`}>
                  {card.badge}
                </Badge>
              </motion.div>
            )}
            
            {/* Pulse Effect for Urgent Items */}
            {card.pulse && (
              <motion.div
                className="absolute inset-0 rounded-lg"
                animate={{ 
                  boxShadow: [
                    "0 0 0 0 rgba(239, 68, 68, 0.4)",
                    "0 0 0 10px rgba(239, 68, 68, 0)",
                  ]
                }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            )}

            <Card className={`border-2 hover:border-transparent transition-all duration-300 overflow-hidden backdrop-blur-sm bg-gradient-to-br ${card.bgGradient} group-hover:shadow-xl relative`}>
              {/* Shine Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
              
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0 relative z-10">
                <CardTitle className="text-sm font-medium text-slate-700">{card.title}</CardTitle>
                <div className={`p-2 rounded-lg bg-white/80 shadow-sm group-hover:scale-110 transition-transform duration-300`}>
                  <card.icon className={`h-5 w-5 ${card.iconColor}`} />
                </div>
              </CardHeader>
              <CardContent className="relative z-10">
                <motion.div 
                  className={`text-3xl font-bold bg-gradient-to-r ${card.gradient} bg-clip-text text-transparent`}
                  whileHover={{ scale: 1.05 }}
                >
                  {card.value}
                </motion.div>
                {card.pulse && (
                  <motion.p 
                    className="text-xs text-red-600 font-semibold mt-2 flex items-center gap-1"
                    animate={{ opacity: [1, 0.5, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <Zap className="h-3 w-3" /> Needs attention
                  </motion.p>
                )}
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions - Enhanced with Glassmorphism */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card className="border-2 bg-gradient-to-br from-white to-slate-50 shadow-lg">
          <CardHeader className="border-b bg-gradient-to-r from-slate-50 to-white">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-amber-500" />
                Quick Actions
              </CardTitle>
              <Badge variant="outline" className="text-xs">
                {3} Available
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Button
                  onClick={() => router.push('/dashboard/pest-requests')}
                  variant="outline"
                  className="h-auto py-4 justify-start gap-3 w-full border-2 hover:border-blue-300 hover:bg-gradient-to-r hover:from-blue-50 hover:to-cyan-50 transition-all duration-300 group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-400/0 via-blue-400/10 to-blue-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                  <div className="p-2 rounded-lg bg-blue-100 group-hover:bg-blue-200 transition-colors">
                    <Briefcase className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-semibold text-sm">View Requests</div>
                    <div className="text-xs text-muted-foreground">Pest control requests</div>
                  </div>
                </Button>
              </motion.div>
              
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Button
                  onClick={() => router.push('/dashboard/estimates')}
                  variant="outline"
                  className="h-auto py-4 justify-start gap-3 w-full border-2 hover:border-purple-300 hover:bg-gradient-to-r hover:from-purple-50 hover:to-pink-50 transition-all duration-300 group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-400/0 via-purple-400/10 to-purple-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                  <div className="p-2 rounded-lg bg-purple-100 group-hover:bg-purple-200 transition-colors">
                    <FileText className="h-5 w-5 text-purple-600" />
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-semibold text-sm">Create Estimate</div>
                    <div className="text-xs text-muted-foreground">New quotation</div>
                  </div>
                </Button>
              </motion.div>
              
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.98 }}>
                <Button
                  onClick={() => router.push('/dashboard/certificates')}
                  variant="outline"
                  className="h-auto py-4 justify-start gap-3 w-full border-2 hover:border-green-300 hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 transition-all duration-300 group relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-green-400/0 via-green-400/10 to-green-400/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />
                  <div className="p-2 rounded-lg bg-green-100 group-hover:bg-green-200 transition-colors">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                  <div className="text-left flex-1">
                    <div className="font-semibold text-sm">Certificates</div>
                    <div className="text-xs text-muted-foreground">Service certificates</div>
                  </div>
                </Button>
              </motion.div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

    </div>
  )
}
