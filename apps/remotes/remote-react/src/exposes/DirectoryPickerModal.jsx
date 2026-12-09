import React, { useEffect, useState } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { Check, X } from 'lucide-react'
import { RemoteProvider } from '@/core/RemoteProvider'
import { getPortalContainer } from '@/core/portalContainer'
import { MOCK_DIRECTORY_ITEMS } from '@/store/useFeatureStore'

const toSelectedList = (selectedData) => {
  if (Array.isArray(selectedData)) return selectedData
  return selectedData ? [selectedData] : []
}

const DirectoryPickerModal = ({
  open,
  handleClose,
  config = {},
  handleSubmit,
}) => {
  const {
    title = 'Pilih Anggota',
    description = 'Komponen Radix Dialog dari remote-react (portal ke #remote-react-root).',
    selectedData = [],
    multiple = true,
  } = config

  const [selectedItems, setSelectedItems] = useState(() =>
    toSelectedList(selectedData)
  )

  useEffect(() => {
    if (open) {
      setSelectedItems(toSelectedList(selectedData))
    }
  }, [open, selectedData])

  const toggleItem = (item) => {
    setSelectedItems((prev) => {
      const exists = prev.some((s) => s.id === item.id)
      if (!multiple) return exists ? [] : [item]
      return exists ? prev.filter((s) => s.id !== item.id) : [...prev, item]
    })
  }

  const onConfirm = () => {
    const result = multiple ? selectedItems : (selectedItems[0] ?? null)
    handleSubmit?.(result, title)
    handleClose?.()
  }

  return (
    <RemoteProvider>
      <DialogPrimitive.Root
        open={open}
        onOpenChange={(isOpen) => {
          if (!isOpen) handleClose?.()
        }}
      >
        <DialogPrimitive.Portal container={getPortalContainer()}>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60" />
          <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 rounded-lg border bg-background p-6 text-foreground shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <DialogPrimitive.Title className="text-base font-semibold">
                  {title}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-xs text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              </div>
              <DialogPrimitive.Close className="cursor-pointer rounded p-1 text-muted-foreground hover:bg-muted">
                <X className="h-4 w-4" />
              </DialogPrimitive.Close>
            </div>

            <div className="my-4 space-y-2">
              {MOCK_DIRECTORY_ITEMS.map((item) => {
                const isSelected = selectedItems.some((s) => s.id === item.id)
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item)}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-left text-sm transition ${
                      isSelected
                        ? 'border-primary bg-accent text-accent-foreground'
                        : 'hover:bg-muted'
                    }`}
                  >
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {item.title} · {item.id}
                      </div>
                    </div>
                    {isSelected && <Check className="h-4 w-4 text-primary" />}
                  </button>
                )
              })}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => handleClose?.()}
                className="cursor-pointer rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className="cursor-pointer rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90"
              >
                Simpan ({selectedItems.length})
              </button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </RemoteProvider>
  )
}

export default DirectoryPickerModal
