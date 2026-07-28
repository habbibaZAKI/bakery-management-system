import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { employeesApi, shiftsApi, type Employee, type Shift } from "@/lib/api"
import { addDays, formatDayLabel, formatTime, formatWeekRangeLabel, isToday, startOfWeek, toISODate } from "@/lib/dates"
import { ShiftFormDialog } from "@/pages/manager/ShiftFormDialog"
import { Plus } from "lucide-react"

const statusVariant: Record<Shift["status"], "default" | "secondary" | "outline"> = {
  scheduled: "default",
  completed: "secondary",
  cancelled: "outline",
}

export function ShiftSchedule() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()))
  const [shifts, setShifts] = useState<Shift[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingShift, setEditingShift] = useState<Shift | null>(null)
  const [defaultDate, setDefaultDate] = useState<string | undefined>(undefined)

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart])

  async function loadData() {
    setLoading(true)
    setError(null)
    try {
      const [shiftsData, employeesData] = await Promise.all([shiftsApi.list(), employeesApi.list()])
      setShifts(shiftsData)
      setEmployees(employeesData)
    } catch {
      setError("Failed to load schedule")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const shiftsByDate = useMemo(() => {
    const map = new Map<string, Shift[]>()
    for (const shift of shifts) {
      const list = map.get(shift.shift_date) ?? []
      list.push(shift)
      map.set(shift.shift_date, list)
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.start_time.localeCompare(b.start_time))
    }
    return map
  }, [shifts])

  const activeEmployees = useMemo(() => employees.filter((e) => e.is_active), [employees])

  function openNewShift(dateStr?: string) {
    setEditingShift(null)
    setDefaultDate(dateStr)
    setDialogOpen(true)
  }

  function openEditShift(shift: Shift) {
    setEditingShift(shift)
    setDefaultDate(undefined)
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(startOfWeek(new Date()))}>
            Today
          </Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            Next
          </Button>
          <span className="ml-2 font-medium">{formatWeekRangeLabel(weekStart)}</span>
        </div>
        <Button size="sm" onClick={() => openNewShift()}>
          <Plus className="size-4" />
          New shift
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
        {weekDays.map((day) => {
          const dateStr = toISODate(day)
          const dayShifts = shiftsByDate.get(dateStr) ?? []
          return (
            <div
              key={dateStr}
              className={`flex flex-col gap-2 rounded-lg border p-3 ${isToday(day) ? "border-primary bg-primary/5" : "bg-background"}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{formatDayLabel(day)}</span>
                <button
                  type="button"
                  onClick={() => openNewShift(dateStr)}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label={`Add shift on ${dateStr}`}
                >
                  <Plus className="size-4" />
                </button>
              </div>

              {loading ? (
                <span className="text-xs text-muted-foreground">Loading…</span>
              ) : dayShifts.length === 0 ? (
                <span className="text-xs text-muted-foreground">No shifts</span>
              ) : (
                dayShifts.map((shift) => (
                  <button
                    key={shift.id}
                    type="button"
                    onClick={() => openEditShift(shift)}
                    className="flex flex-col items-start gap-1 rounded-md border p-2 text-left text-xs hover:bg-accent"
                  >
                    <span className="font-medium">{shift.employee_name}</span>
                    <span className="text-muted-foreground">
                      {formatTime(shift.start_time)} – {formatTime(shift.end_time)}
                    </span>
                    <Badge variant={statusVariant[shift.status]} className="capitalize">
                      {shift.status}
                    </Badge>
                  </button>
                ))
              )}
            </div>
          )
        })}
      </div>

      <ShiftFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        employees={activeEmployees}
        shift={editingShift}
        defaultDate={defaultDate}
        onSaved={loadData}
      />
    </div>
  )
}
