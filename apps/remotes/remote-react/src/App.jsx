import React, { useState } from 'react'
import { BrowserRouter } from 'react-router-dom'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import FeatureRoutes from './exposes/FeatureRoutes'
import DirectoryPickerModal from './exposes/DirectoryPickerModal'
import DirectoryItemRow from './exposes/DirectoryItemRow'
import { MOCK_DIRECTORY_ITEMS } from './store/useFeatureStore'

const DEMO_USER = {
  id: 'USR-000',
  name: 'Standalone Preview User',
  roles: ['admin', 'viewer'],
}

export default function App() {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState([MOCK_DIRECTORY_ITEMS[0]])

  return (
    <TooltipPrimitive.Provider>
      <BrowserRouter>
        <div className="mx-auto max-w-3xl space-y-6 p-6">
          <header className="border-b pb-4">
            <h1 className="text-2xl font-bold">
              remote-react (Standalone Mode)
            </h1>
            <p className="text-sm text-muted-foreground">
              Preview lokal komponen yang di-expose oleh remote-react.
            </p>
          </header>

          <FeatureRoutes user={DEMO_USER} />

          <section className="space-y-3 rounded-lg border p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Exposed UI Components</h2>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
              >
                Buka DirectoryPickerModal
              </button>
            </div>

            <div className="space-y-2">
              {selected.map((item) => (
                <DirectoryItemRow
                  key={item.id}
                  id={item.id}
                  name={item.name}
                  title={item.title}
                  handleDelete={(id) =>
                    setSelected((prev) => prev.filter((x) => x.id !== id))
                  }
                />
              ))}
            </div>
          </section>

          <DirectoryPickerModal
            open={open}
            handleClose={() => setOpen(false)}
            config={{ title: 'Pilih Anggota', selectedData: selected }}
            handleSubmit={(items) => setSelected(items)}
          />
        </div>
      </BrowserRouter>
    </TooltipPrimitive.Provider>
  )
}
