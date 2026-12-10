import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../api'
import type { Employee } from '../types'

interface EmployeeContextValue {
  employees: Employee[]
  employee: Employee | null
  isLoggedIn: boolean
  login: (id: number) => void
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

  const login = (id: number) => {
    setEmployeeId(id)
    setIsLoggedIn(true)
    localStorage.setItem('c360_logged_in', '1')
  }

  const logout = () => {
    setIsLoggedIn(false)
    localStorage.removeItem('c360_logged_in')
  }

  const employee = useMemo(
    () => employees.find((e) => e.id === employeeId) ?? null,
    [employees, employeeId],
  )

  return (
    <EmployeeContext.Provider
      value={{ employees, employee, isLoggedIn, login, logout, setEmployeeId, refreshEmployees: load, loading }}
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
