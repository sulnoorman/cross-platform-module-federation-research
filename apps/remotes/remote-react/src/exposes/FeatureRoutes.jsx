import React from 'react'
import { Link, Route, Routes, useParams } from 'react-router-dom'
import { RemoteProvider } from '@/core/RemoteProvider'
import { useFeatureStore } from '@/store/useFeatureStore'

const FeatureOverview = ({ user }) => {
  const { counter, notes, increment } = useFeatureStore()
  const sessionToken =
    typeof window !== 'undefined' ? sessionStorage.getItem('token') : null

  return (
    <div className="space-y-4 rounded-lg border bg-card p-6 text-card-foreground shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
            Remote: ./FeatureRoutes
          </span>
          <h2 className="mt-1 text-xl font-semibold">Feature Overview</h2>
        </div>

        <button
          type="button"
          onClick={increment}
          className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Zustand Counter: {counter}
        </button>
      </div>

      <div className="grid gap-3 rounded-md bg-muted p-4 text-sm sm:grid-cols-2">
        <div>
          <div className="text-xs text-muted-foreground">Host UserPayload</div>
          <div className="font-medium">{user?.name ?? 'Anonymous'}</div>
          <div className="text-xs text-muted-foreground">
            Roles: {user?.roles?.join(', ') || 'none'}
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">
            sessionStorage.getItem(&apos;token&apos;)
          </div>
          <div className="truncate font-mono text-xs">
            {sessionToken || '(empty)'}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">
          Nested Remote Routes (react-router-dom)
        </h3>
        <div className="grid gap-2">
          {notes.map((note) => (
            <Link
              key={note.id}
              to={`detail/${note.id}`}
              className="flex items-center justify-between rounded-md border px-4 py-2.5 text-sm transition hover:bg-accent"
            >
              <span className="font-medium">{note.title}</span>
              <span className="text-xs text-muted-foreground">
                Lihat Detail →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

const FeatureDetail = () => {
  const { id } = useParams()
  const note = useFeatureStore((state) =>
    state.notes.find((item) => item.id === id)
  )

  return (
    <div className="space-y-4 rounded-lg border bg-card p-6 text-card-foreground shadow-sm">
      <Link
        to=".."
        relative="path"
        className="inline-block text-sm text-primary hover:underline"
      >
        ← Kembali ke Overview
      </Link>
      <h2 className="text-lg font-semibold">
        Detail Item #{id}: {note?.title ?? 'Tidak ditemukan'}
      </h2>
      <p className="text-sm text-muted-foreground">
        Halaman ini dirender oleh nested route dari{' '}
        <code>remoteReact/FeatureRoutes</code> menggunakan Router context milik
        host.
      </p>
    </div>
  )
}

const FeatureRoutes = (props) => {
  return (
    <RemoteProvider>
      <Routes>
        <Route index element={<FeatureOverview user={props.user} />} />
        <Route path="detail/:id" element={<FeatureDetail />} />
      </Routes>
    </RemoteProvider>
  )
}

export default FeatureRoutes
