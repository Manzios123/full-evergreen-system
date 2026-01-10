export interface Activity {
  id: string
  volunteerId: string
  schoolId: string
  title: string
  description?: string
  activityDate: string
  status: "pending" | "approved" | "rejected"
}
