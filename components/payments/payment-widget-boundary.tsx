"use client"

import React from "react"

interface State {
  hasError: boolean
}

export default class PaymentWidgetBoundary extends React.Component<React.PropsWithChildren, State> {
  constructor(props: React.PropsWithChildren) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error: Error) {
    console.error("[PaymentWidgetBoundary] Payment widget crashed:", error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full max-w-md rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-semibold">Payment widget is reloading</p>
          <p className="mt-1">The invoice page is available, but the interactive payment panel hit a temporary client error.</p>
        </div>
      )
    }

    return this.props.children
  }
}
