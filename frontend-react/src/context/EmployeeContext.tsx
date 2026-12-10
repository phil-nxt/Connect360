import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../api'
import type { Employee } from '../types'

interface EmployeeContextValue {
  employees: Employee[]
  employee: Employee | null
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
  const [loading, setLoading] = useState(true)

  const load = () => {
    api.get<Employee[]>('/employees').then((list) => {
      setEmployees(list)
      setLoading(false)
      if (employeeId === null) {
        const ananya = list.find((e) => e.name === 'Ananya Jay') ?? list[0]
        if (ananya) setEmployeeId(ananya.id)
      }
    })
  }

  useEffect(load, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (employeeId !== null) localStorage.setItem('c360_employee_id', String(employeeId))
  }, [employeeId])

  const employee = useMemo(
    () => employees.find((e) => e.id === employeeId) ?? null,
    [employees, employeeId],
  )

  return (
    <EmployeeContext.Provider value={{ employees, employee, setEmployeeId, refreshEmployees: load, loading }}>
      {children}
    </EmployeeContext.Provider>
  )
}

export function useEmployee() {
  const ctx = useContext(EmployeeContext)
  if (!ctx) throw new Error('useEmployee must be used within EmployeeProvider')
  return ctx
}
