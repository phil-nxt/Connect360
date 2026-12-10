import { useEffect, useState } from 'react'
import './styles.css'
import { EmployeeProvider, useEmployee } from './context/EmployeeContext'
import { Sidebar } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { CheckinDialog } from './components/CheckinDialog'
import { DailyBoostPopup } from './components/DailyBoostPopup'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ChatWidget } from './components/ChatWidget'
import { GenkiProvider, useGenki } from './genki/GenkiContext'
import { GenkiDock } from './genki/GenkiDock'
import { GenkiToast } from './genki/GenkiToast'
import { GenkiCelebration } from './genki/GenkiCelebration'
import { useIdleGenki } from './genki/useIdleGenki'
import { checkReturnAndStamp } from './genki/lastSeen'
import { GENKI_MESSAGES } from './genki/messages'
import { NAV_PAGES, type PageKey } from './nav'
import { Home } from './pages/Home'
import { People } from './pages/People'
import { Opportunities } from './pages/Opportunities'
import { Missions } from './pages/Missions'
import { HobbyClubs } from './pages/HobbyClubs'
import { Passport } from './pages/Passport'
import { PlayLearn } from './pages/PlayLearn'
import { Growth } from './pages/Growth'
import { Knowledge } from './pages/Knowledge'
import { Insights } from './pages/Insights'
import { Profile } from './pages/Profile'
import { Login } from './pages/Login'
import { Onboarding } from './pages/Onboarding'
import { Requests } from './pages/Requests'

function Shell() {
  const [page, setPage] = useState<PageKey>('home')
  const [showCheckin, setShowCheckin] = useState(false)
  const { employee, loading, isLoggedIn } = useEmployee()
  const { react } = useGenki()
  useIdleGenki()

  useEffect(() => {
    if (!employee || !employee.onboarding_completed) return
    const kind = checkReturnAndStamp(employee.id)
    if (kind === 'short') react(GENKI_MESSAGES.returningShort())
    else if (kind === 'long') react(GENKI_MESSAGES.returningLong())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employee?.id, employee?.onboarding_completed])

  if (loading) {
    return <div style={{ padding: 40 }}>Loading KONNEKT…</div>
  }

  if (!isLoggedIn || !employee) {
    return <Login />
  }

  if (!employee.onboarding_completed) {
    return <Onboarding employee={employee} />
  }

  const renderPage = () => {
    switch (page) {
      case 'home':
        return <Home employee={employee} />
      case 'people':
        return <People employee={employee} />
      case 'requests':
        return <Requests employee={employee} />
      case 'opportunities':
        return <Opportunities employee={employee} onNavigate={setPage} />
      case 'missions':
        return <Missions employee={employee} />
      case 'clubs':
        return <HobbyClubs employee={employee} />
      case 'passport':
        return <Passport employee={employee} />
      case 'play':
        return <PlayLearn employee={employee} />
      case 'growth':
        return <Growth employee={employee} />
      case 'knowledge':
        return <Knowledge />
      case 'insights':
        return <Insights employee={employee} />
      case 'profile':
        return <Profile employee={employee} />
    }
  }

  const pageTitle = NAV_PAGES.find((p) => p.key === page)?.title ?? ''

  return (
    <>
      <div className="app-shell">
        <Sidebar page={page} onNavigate={setPage} />
        <main className="main">
          <Topbar page={page} employee={employee} onCheckin={() => setShowCheckin(true)} onNavigate={setPage} />
          <div className="page-stage" key={page}>
            <ErrorBoundary label={pageTitle}>
              {renderPage()}
            </ErrorBoundary>
          </div>
        </main>
      </div>
      {showCheckin && <CheckinDialog employee={employee} onClose={() => setShowCheckin(false)} />}
      <DailyBoostPopup employeeId={employee.id} onPlay={() => setPage('play')} />
      <ChatWidget page={page} employee={employee} onNavigate={setPage} />
      <GenkiDock />
      <GenkiToast />
      <GenkiCelebration />
    </>
  )
}

export default function App() {
  return (
    <EmployeeProvider>
      <GenkiProvider>
        <Shell />
      </GenkiProvider>
    </EmployeeProvider>
  )
}
