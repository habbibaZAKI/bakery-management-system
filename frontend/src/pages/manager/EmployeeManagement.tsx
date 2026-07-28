import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuth } from "@/contexts/AuthContext"
import { ApiError, employeesApi, type Employee } from "@/lib/api"
import { EmployeeFormDialog } from "@/pages/manager/EmployeeFormDialog"
import { Plus } from "lucide-react"

export function EmployeeManagement() {
  const { user } = useAuth()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null)

  async function loadEmployees() {
    setLoading(true)
    setError(null)
    try {
      setEmployees(await employeesApi.list())
    } catch {
      setError("Failed to load employees")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadEmployees()
  }, [])

  function openNew() {
    setEditingEmployee(null)
    setDialogOpen(true)
  }

  function openEdit(employee: Employee) {
    setEditingEmployee(employee)
    setDialogOpen(true)
  }

  async function toggleActive(employee: Employee) {
    setError(null)
    try {
      if (employee.is_active) {
        await employeesApi.deactivate(employee.id)
      } else {
        await employeesApi.reactivate(employee.id)
      }
      await loadEmployees()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Employees</h2>
        <Button size="sm" onClick={openNew}>
          <Plus className="size-4" />
          New employee
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  Loading…
                </TableCell>
              </TableRow>
            ) : employees.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground">
                  No employees yet
                </TableCell>
              </TableRow>
            ) : (
              employees.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell className="font-medium">{employee.name}</TableCell>
                  <TableCell>{employee.email}</TableCell>
                  <TableCell className="capitalize">{employee.role}</TableCell>
                  <TableCell>{employee.phone ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={employee.is_active ? "default" : "outline"}>
                      {employee.is_active ? "Active" : "Deactivated"}
                    </Badge>
                  </TableCell>
                  <TableCell className="flex justify-end gap-2">
                    <Button variant="outline" size="sm" onClick={() => openEdit(employee)}>
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={employee.id === user?.id}
                      onClick={() => toggleActive(employee)}
                    >
                      {employee.is_active ? "Deactivate" : "Reactivate"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <EmployeeFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        employee={editingEmployee}
        onSaved={loadEmployees}
      />
    </div>
  )
}
