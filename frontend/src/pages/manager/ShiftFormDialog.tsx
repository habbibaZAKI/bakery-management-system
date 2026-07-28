import { useEffect, useState, type FormEvent } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ApiError, shiftsApi, type Employee, type Shift } from "@/lib/api"

interface ShiftFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  employees: Employee[]
  shift: Shift | null
  defaultDate?: string
  onSaved: () => void
}

export function ShiftFormDialog({
  open,
  onOpenChange,
  employees,
  shift,
  defaultDate,
  onSaved,
}: ShiftFormDialogProps) {
  const [employeeId, setEmployeeId] = useState("")
  const [shiftDate, setShiftDate] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [status, setStatus] = useState("scheduled")
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    if (shift) {
      setEmployeeId(String(shift.employee_id))
      setShiftDate(shift.shift_date)
      setStartTime(shift.start_time.slice(0, 5))
      setEndTime(shift.end_time.slice(0, 5))
      setStatus(shift.status)
    } else {
      setEmployeeId("")
      setShiftDate(defaultDate ?? "")
      setStartTime("")
      setEndTime("")
      setStatus("scheduled")
    }
  }, [open, shift, defaultDate])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      if (shift) {
        await shiftsApi.update(shift.id, {
          employee_id: Number(employeeId),
          shift_date: shiftDate,
          start_time: startTime,
          end_time: endTime,
          status,
        })
      } else {
        await shiftsApi.create({
          employee_id: Number(employeeId),
          shift_date: shiftDate,
          start_time: startTime,
          end_time: endTime,
        })
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong")
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (!shift) return
    setSubmitting(true)
    setError(null)
    try {
      await shiftsApi.delete(shift.id)
      onSaved()
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{shift ? "Edit shift" : "New shift"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="shift-employee">Employee</Label>
            <Select
              items={employees.map((e) => ({ value: String(e.id), label: e.name }))}
              value={employeeId}
              onValueChange={(value) => setEmployeeId(value ?? "")}
            >
              <SelectTrigger id="shift-employee">
                <SelectValue placeholder="Select an employee" />
              </SelectTrigger>
              <SelectContent>
                {employees.map((employee) => (
                  <SelectItem key={employee.id} value={String(employee.id)}>
                    {employee.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="shift-date">Date</Label>
            <Input
              id="shift-date"
              type="date"
              value={shiftDate}
              onChange={(e) => setShiftDate(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="shift-start">Start time</Label>
              <Input
                id="shift-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="shift-end">End time</Label>
              <Input
                id="shift-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          {shift && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="shift-status">Status</Label>
              <Select
                items={{ scheduled: "Scheduled", completed: "Completed", cancelled: "Cancelled" }}
                value={status}
                onValueChange={(value) => setStatus(value ?? "scheduled")}
              >
                <SelectTrigger id="shift-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <DialogFooter className="gap-2 sm:justify-between">
            {shift ? (
              <Button
                type="button"
                variant="destructive"
                onClick={handleDelete}
                disabled={submitting}
              >
                Delete
              </Button>
            ) : (
              <span />
            )}
            <Button type="submit" disabled={submitting}>
              {shift ? "Save changes" : "Create shift"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
