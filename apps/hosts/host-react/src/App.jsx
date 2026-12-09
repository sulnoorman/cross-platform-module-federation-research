import React, { Suspense, useEffect, useState } from 'react'
import {
  BrowserRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { RemoteErrorBoundary } from './components/RemoteErrorBoundary'
import RemoteComponent from './components/RemoteComponent'
import DocsPage from './pages/DocsPage'

const RemoteFeatureRoutes = React.lazy(() =>
  import('remoteReact/FeatureRoutes')
)
const RemoteDirectoryPickerModal = React.lazy(() =>
  import('remoteReact/DirectoryPickerModal')
)
const RemoteDirectoryItemRow = React.lazy(() =>
  import('remoteReact/DirectoryItemRow')
)

const HOST_USER = {
  id: 'HOST-USR-101',
  name: 'Raka Mahendra',
  roles: ['admin', 'researcher'],
}

function ComponentsDemoPage() {
  const [eventLog, setEventLog] = useState([])
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedItems, setSelectedItems] = useState([
    { id: 'USR-001', name: 'Alya Pratama', title: 'Product Designer' },
  ])

  const pushLog = (payload) => {
    setEventLog((prev) => [payload, ...prev].slice(0, 4))
  }

  const handleDelete = (id) => {
    setSelectedItems((prev) => prev.filter((item) => item.id !== id))
  }

  return (
    <div className="space-y-6">
      {/* Remote React (Direct MF) */}
      <div className="rounded-lg border bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
              React Remote · :5174 (Direct MF)
            </span>
            <h2 className="mt-1 text-lg font-semibold text-slate-900">
              Component-Level Remote Demo
            </h2>
            <p className="text-sm text-slate-500">
              Mengonsumsi <code>remoteReact/DirectoryPickerModal</code> &amp;{' '}
              <code>remoteReact/DirectoryItemRow</code> langsung via plugin MF.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="cursor-pointer rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Pilih Anggota (Remote Modal)
          </button>
        </div>

        <div className="mt-5 space-y-2">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Item Terpilih ({selectedItems.length})
          </div>
          <RemoteErrorBoundary>
            <Suspense
              fallback={
                <div className="text-sm text-slate-400">
                  Memuat komponen remote...
                </div>
              }
            >
              {selectedItems.length === 0 ? (
                <div className="rounded border border-dashed p-4 text-center text-sm text-slate-400">
                  Belum ada item dipilih.
                </div>
              ) : (
                selectedItems.map((item) => (
                  <RemoteDirectoryItemRow
                    key={item.id}
                    id={item.id}
                    name={item.name}
                    title={item.title}
                    handleDelete={handleDelete}
                  />
                ))
              )}

              <RemoteDirectoryPickerModal
                open={modalOpen}
                handleClose={() => setModalOpen(false)}
                config={{
                  title: 'Pilih Anggota Tim',
                  selectedData: selectedItems,
                  multiple: true,
                }}
                handleSubmit={(result) => {
                  setSelectedItems(Array.isArray(result) ? result : [])
                }}
              />
            </Suspense>
          </RemoteErrorBoundary>
        </div>
      </div>

      {/* Cross-Framework Remotes: Vue 3 + Angular 19 */}
      <div className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Cross-Framework Remotes di Host React (via Universal{' '}
            <code>./mountAdapter</code>)
          </h2>
          <p className="text-xs text-slate-500">
            Kedua komponen di bawah dimuat dari server berbeda tanpa dependency
            Vue/Angular di <code>host-react</code>. Ubah jumlah anggota di modal
            React untuk melihat sync otomatis ke Vue &amp; Angular!
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <RemoteComponent
            remote="remoteVue"
            component="VueActivityCard"
            props={{
              hostName: 'host-react (:5173)',
              selectedCount: selectedItems.length,
              onPing: pushLog,
            }}
          />
          <RemoteComponent
            remote="remoteAngular"
            component="NgMetricWidget"
            props={{
              hostName: 'host-react (:5173)',
              selectedCount: selectedItems.length,
              onAction: pushLog,
            }}
          />
        </div>

        <RemoteComponent
          remote="remoteAngular12"
          component="StatusCard"
          props={{
            hostName: 'host-react (:5173)',
            selectedCount: selectedItems.length,
            onAction: pushLog,
          }}
        />

        {eventLog.length > 0 && (
          <div className="rounded-lg border bg-slate-900 p-4 text-xs text-slate-100">
            <div className="font-semibold text-emerald-400">
              Event Diterima oleh Host React dari Remote:
            </div>
            <ul className="mt-2 space-y-1 font-mono">
              {eventLog.map((ev, idx) => (
                <li key={idx}>
                  [{ev.timestamp}] <strong>{ev.source}</strong> →{' '}
                  {JSON.stringify(ev)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

function AngularRemotePage() {
  const location = useLocation()
  const navigate = useNavigate()
  const subPath = location.pathname.replace(/^\/angular-page/, '') || '/'

  return (
    <RemoteComponent
      remote="remoteAngular12"
      component="RemoteRouter"
      props={{
        routePath: subPath,
        onNavigate: (nextPath) => {
          const target =
            nextPath === '/' ? '/angular-page' : `/angular-page${nextPath}`
          if (location.pathname !== target) navigate(target)
        },
      }}
    />
  )
}

export default function App() {
  useEffect(() => {
    if (!sessionStorage.getItem('token')) {
      sessionStorage.setItem('token', 'demo-host-session-token-fase-1')
    }
  }, [])

  const navClass = ({ isActive }) =>
    `rounded-md px-3 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-slate-900 text-white'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`

  return (
    <TooltipPrimitive.Provider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50 text-slate-900">
          <header className="border-b bg-white">
            <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
              <div>
                <h1 className="text-base font-bold">
                  host-react (React 19 Host)
                </h1>
                <p className="text-xs text-slate-500">
                  Port 5173 → Remotes: React (:5174) · Vue (:5176) · Angular 19
                  (:4203) · Angular 12 (:4204)
                </p>
              </div>
              <nav className="flex items-center gap-2">
                <NavLink to="/" end className={navClass}>
                  Demo
                </NavLink>
                <NavLink to="/feature" className={navClass}>
                  Feature Routes
                </NavLink>
                <NavLink to="/angular-page" className={navClass}>
                  Angular Page
                </NavLink>
                <NavLink to="/docs" className={navClass}>
                  Docs
                </NavLink>
              </nav>
            </div>
          </header>

          <main className="mx-auto max-w-4xl px-6 py-6">
            <Routes>
              <Route path="/" element={<ComponentsDemoPage />} />
              <Route path="/angular-page/*" element={<AngularRemotePage />} />
              <Route path="/docs" element={<DocsPage />} />
              <Route
                path="/feature/*"
                element={
                  <RemoteErrorBoundary>
                    <Suspense
                      fallback={
                        <div className="text-sm text-slate-400">
                          Memuat remote FeatureRoutes...
                        </div>
                      }
                    >
                      <RemoteFeatureRoutes user={HOST_USER} />
                    </Suspense>
                  </RemoteErrorBoundary>
                }
              />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </TooltipPrimitive.Provider>
  )
}
