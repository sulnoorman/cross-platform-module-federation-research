import React from 'react'
import * as TooltipPrimitive from '@radix-ui/react-tooltip'
import { Trash2 } from 'lucide-react'
import { RemoteProvider } from '@/core/RemoteProvider'
import { getPortalContainer } from '@/core/portalContainer'

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || '?'

const DirectoryItemRow = ({ id, name, title, handleDelete }) => {
  return (
    <RemoteProvider>
      <div className="flex items-center justify-between gap-3 rounded-md border bg-card px-3 py-2 text-card-foreground">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
            {getInitials(name)}
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-medium">{name}</span>
            {title && (
              <span className="text-xs text-muted-foreground">{title}</span>
            )}
          </div>
        </div>

        {handleDelete && (
          <TooltipPrimitive.Root>
            <TooltipPrimitive.Trigger asChild>
              <button
                type="button"
                onClick={() => handleDelete(id)}
                className="cursor-pointer rounded p-1.5 text-muted-foreground transition hover:bg-muted hover:text-destructive"
                aria-label="Hapus item"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </TooltipPrimitive.Trigger>
            <TooltipPrimitive.Portal container={getPortalContainer()}>
              <TooltipPrimitive.Content
                sideOffset={6}
                className="z-50 rounded-md border bg-popover px-2.5 py-1 text-xs text-popover-foreground shadow-md"
              >
                Hapus item
              </TooltipPrimitive.Content>
            </TooltipPrimitive.Portal>
          </TooltipPrimitive.Root>
        )}
      </div>
    </RemoteProvider>
  )
}

export default DirectoryItemRow
