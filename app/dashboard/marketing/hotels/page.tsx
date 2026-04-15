import type { Metadata } from "next"
import { HotelRequestsClient } from "./hotels-client"

export const metadata: Metadata = {
  title: "Hotel Requests | QCC Tracker",
  description: "Manage hotel booking requests",
}

export default function HotelRequestsPage() {
  return <HotelRequestsClient />
}
