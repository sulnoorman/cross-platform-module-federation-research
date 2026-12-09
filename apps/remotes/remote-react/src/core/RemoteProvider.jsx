import React, { createContext, useContext } from 'react'
import cssContent from '../index.css?inline'

const STYLE_ID = 'remote-react-styles'
const RemoteProviderContext = createContext(false)

if (typeof document !== 'undefined') {
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = cssContent
    document.head.appendChild(style)
  }
}

export function RemoteProvider({ children }) {
  const isAlreadyWrapped = useContext(RemoteProviderContext)

  // Hindari nested double-wrapping <div id="remote-react-root"> saat komponen
  // yang sudah membawa <RemoteProvider> di-mount lewat mountAdapter.
  if (isAlreadyWrapped) {
    return <>{children}</>
  }

  return (
    <RemoteProviderContext.Provider value={true}>
      <div id="remote-react-root" className="w-full">
        {children}
      </div>
    </RemoteProviderContext.Provider>
  )
}
