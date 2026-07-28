const API_URL = import.meta.env.VITE_API_URL

export type Role = "manager" | "employee"

export interface Employee {
  id: number
  name: string
  email: string
  role: Role
  phone: string | null
  hire_date: string | null
  is_active: boolean
}

export interface Shift {
  id: number
  employee_id: number
  employee_name: string | null
  created_by: number
  shift_date: string
  start_time: string
  end_time: string
  status: "scheduled" | "completed" | "cancelled"
}

export class ApiError extends Error {
  status: number
  body: unknown

  constructor(status: number, body: unknown) {
    const message =
      typeof body === "object" && body !== null && "error" in body
        ? String((body as { error: unknown }).error)
        : `Request failed with status ${status}`
    super(message)
    this.status = status
    this.body = body
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  })

  const body = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(response.status, body)
  }

  return body as T
}

export const authApi = {
  login: (email: string, password: string) =>
    request<Employee>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request<{ message: string }>("/api/auth/logout", { method: "POST" }),
  me: () => request<Employee>("/api/auth/me"),
}

export const employeesApi = {
  list: () => request<Employee[]>("/api/employees"),
  get: (id: number) => request<Employee>(`/api/employees/${id}`),
  create: (data: { name: string; email: string; password: string; role: Role; phone?: string }) =>
    request<Employee>("/api/employees", { method: "POST", body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Pick<Employee, "name" | "email" | "phone" | "role">>) =>
    request<Employee>(`/api/employees/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  deactivate: (id: number) => request<Employee>(`/api/employees/${id}`, { method: "DELETE" }),
  reactivate: (id: number) =>
    request<Employee>(`/api/employees/${id}/reactivate`, { method: "POST" }),
}

export const shiftsApi = {
  list: (params?: { employee_id?: number; shift_date?: string }) => {
    const query = new URLSearchParams()
    if (params?.employee_id) query.set("employee_id", String(params.employee_id))
    if (params?.shift_date) query.set("shift_date", params.shift_date)
    const qs = query.toString()
    return request<Shift[]>(`/api/shifts${qs ? `?${qs}` : ""}`)
  },
  get: (id: number) => request<Shift>(`/api/shifts/${id}`),
  create: (data: {
    employee_id: number
    shift_date: string
    start_time: string
    end_time: string
    status?: string
  }) => request<Shift>("/api/shifts", { method: "POST", body: JSON.stringify(data) }),
  update: (
    id: number,
    data: Partial<{
      employee_id: number
      shift_date: string
      start_time: string
      end_time: string
      status: string
    }>,
  ) => request<Shift>(`/api/shifts/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  delete: (id: number) => request<{ message: string }>(`/api/shifts/${id}`, { method: "DELETE" }),
}
