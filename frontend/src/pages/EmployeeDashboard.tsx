import { useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { shiftsApi, type Shift } from "@/lib/api"
import { formatTime, toISODate } from "@/lib/dates"

const statusVariant: Record<Shift["status"], "default" | "secondary" | "outline"> = {
  scheduled: "default",
  completed: "secondary",
  cancelled: "outline",
}

function ShiftRow({ shift }: { shift: Shift }) {
  return (
    <div className="flex items-center justify-between rounded-md border p-3">
      <div className="flex flex-col">
        <span className="font-medium">
          {new Date(shift.shift_date + "T00:00:00").toLocaleDateString(undefined, {
            weekday: "long",
            month: "short",
            day: "numeric",
          })}
        </span>
        <span className="text-sm text-muted-foreground">
          {formatTime(shift.start_time)} – {formatTime(shift.end_time)}
        </span>
      </div>
      <Badge variant={statusVariant[shift.status]} className="capitalize">
        {shift.status}
      </Badge>
    </div>
  )
}

export function EmployeeDashboard() {
  const [shifts, setShifts] = useState<Shift[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    shiftsApi
      .list()
      .then(setShifts)
      .catch(() => setError("Failed to load your shifts"))
      .finally(() => setLoading(false))
  }, [])

  const { upcoming, past } = useMemo(() => {
    const today = toISODate(new Date())
    const upcoming = shifts
      .filter((s) => s.shift_date >= today)
      .sort((a, b) => a.shift_date.localeCompare(b.shift_date) || a.start_time.localeCompare(b.start_time))
    const past = shifts
      .filter((s) => s.shift_date < today)
      .sort((a, b) => b.shift_date.localeCompare(a.shift_date) || b.start_time.localeCompare(a.start_time))
    return { upcoming, past }
  }, [shifts])

  if (loading) {
    return <p className="text-muted-foreground">Loading your shifts…</p>
  }

  if (error) {
    return <p className="text-destructive">{error}</p>
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">My shifts</h1>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <h2 className="font-medium">Upcoming</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming shifts scheduled.</p>
          ) : (
            upcoming.map((shift) => <ShiftRow key={shift.id} shift={shift} />)
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <h2 className="font-medium">Past</h2>
          {past.length === 0 ? (
            <p className="text-sm text-muted-foreground">No past shifts yet.</p>
          ) : (
            past.map((shift) => <ShiftRow key={shift.id} shift={shift} />)
          )}
        </CardContent>
      </Card>
    </div>
  )
}
