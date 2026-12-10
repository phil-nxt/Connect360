import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../api'
import type { Employee } from '../types'

interface EmployeeContextValue {
  employees: Employee[]
  employee: Employee | null
  isLoggedIn: boolean
  login: (id: number) => void
  loginWithEmail: (email: string) => Promise<Employee>
  updateEmployee: (employee: Employee) => void
  logout: () => void
  setEmployeeId: (id: number) => void
  refreshEmployees: () => void
  loading: boolean
}

const EmployeeContext = createContext<EmployeeContextValue | null>(null)

export function EmployeeProvider({ children }: { children: ReactNode }) {
  const [employees, setEmployees] = useState<Employee[]>([])
  const [employeeId, setEmployeeId] = useState<number | null>(() => {
    const stored = localStorage.getItem('c360_employee_id')
    return stored ? Number(stored) : null
  })
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => localStorage.getItem('c360_logged_in') === '1')
  const [loading, setLoading] = useState(true)

  const load = () => {
    api.get<Employee[]>('/employees').then((list) => {
      setEmployees(list)
      setLoading(false)
    })
  }

  useEffect(load, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (employeeId !== null) localStorage.setItem('c360_employee_id', String(employeeId))
  }, [employeeId])

  const updateEmployee = (updated: Employee) => {
    setEmployees((prev) => {
      const exists = prev.some((e) => e.id === updated.id)
      return exists ? prev.map((e) => (e.id === updated.id ? updated : e)) : [...prev, updated]
    })
  }

  const login = (id: number) => {
    setEmployeeId(id)
    setIsLoggedIn(true)
    localStorage.setItem('c360_logged_in', '1')
  }

  const loginWithEmail = async (email: string): Promise<Employee> => {
    const result = await api.post<Employee>('/auth/login', { email })
    updateEmployee(result)
    login(result.id)
    return result
  }

  const logout = () => {
    setIsLoggedIn(false)
    setEmployeeId(null)
    localStorage.removeItem('c360_logged_in')
    localStorage.removeItem('c360_employee_id')
  }

  const employee = useMemo(
    () => employees.find((e) => e.id === employeeId) ?? null,
    [employees, employeeId],
  )

  return (
    <EmployeeContext.Provider
      value={{
        employees,
        employee,
        isLoggedIn,
        login,
        loginWithEmail,
        updateEmployee,
        logout,
        setEmployeeId,
        refreshEmployees: load,
        loading,
      }}
    >
      {children}
    </EmployeeContext.Provider>
  )
}

export function useEmployee() {
  const ctx = useContext(EmployeeContext)
  if (!ctx) throw new Error('useEmployee must be used within EmployeeProvider')
  return ctx
}
