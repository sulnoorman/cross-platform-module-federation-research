import React, { useEffect, useRef, useState } from 'react'
import { REMOTES } from '@/config/remotes'

const adapterCache = new Map()

function loadScriptContainer(url, scope) {
  return new Promise((resolve, reject) => {
    if (window[scope]) {
      resolve(window[scope])
      return
    }
    const script = document.createElement('script')
    script.src = url
    script.type = 'text/javascript'
    script.async = true
    script.onload = () => {
      if (window[scope]) {
        resolve(window[scope])
      } else {
        reject(
          new Error(
            `Global container window["${scope}"] not found after loading ${url}`
          )
        )
      }
    }
    script.onerror = () => {
      script.remove()
      reject(new Error(`Failed to load script remote: ${url}`))
    }
    document.head.appendChild(script)
  })
}

function loadRemoteAdapter(remoteKey) {
  const entry = REMOTES[remoteKey]
  if (!entry) {
    return Promise.reject(
      new Error(
        `Unknown remote "${remoteKey}". Available: ${Object.keys(REMOTES).join(', ')}`
      )
    )
  }

  if (!adapterCache.has(entry.url)) {
    const promise = (async () => {
      const container =
        entry.type === 'script'
          ? await loadScriptContainer(entry.url, entry.scope)
          : await import(/* @vite-ignore */ entry.url)

      if (typeof container.init === 'function') {
        await container.init({})
      }
      const factory = await container.get('./mountAdapter')
      const mod = factory()
      const mountFn = mod.mount || mod.default
      if (typeof mountFn !== 'function') {
        throw new Error(`mount() not found in ${remoteKey} ./mountAdapter`)
      }
      return mountFn
    })().catch((err) => {
      adapterCache.delete(entry.url)
      throw err
    })
    adapterCache.set(entry.url, promise)
  }

  return adapterCache.get(entry.url)
}

export default function RemoteComponent({ remote, component, props = {} }) {
  const containerRef = useRef(null)
  const instanceRef = useRef(null)
  const latestPropsRef = useRef(props)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)

  latestPropsRef.current = props
  const remoteConfig = REMOTES[remote]

  useEffect(() => {
    let isDestroyed = false
    setLoading(true)
    setError(null)

    loadRemoteAdapter(remote)
      .then((mountFn) => {
        if (isDestroyed || !containerRef.current) return
        instanceRef.current = mountFn(
          containerRef.current,
          component,
          latestPropsRef.current
        )
      })
      .catch((err) => {
        if (!isDestroyed) setError(err?.message || String(err))
      })
      .finally(() => {
        if (!isDestroyed) setLoading(false)
      })

    return () => {
      isDestroyed = true
      if (instanceRef.current) {
        instanceRef.current.unmount()
        instanceRef.current = null
      }
    }
  }, [remote, component])

  useEffect(() => {
    if (instanceRef.current) {
      instanceRef.current.update(props)
    }
  }, [props])

  return (
    <div className="w-full">
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-xs text-red-800">
          <div className="font-semibold">
            Gagal memuat {remote}/{component}
          </div>
          {remoteConfig?.devCommand && (
            <p className="mt-1">
              Jalankan <code>{remoteConfig.devCommand}</code> terlebih dahulu.
            </p>
          )}
          <pre className="mt-1.5 overflow-auto rounded bg-white/80 p-2">
            {error}
          </pre>
        </div>
      )}
      {!error && loading && (
        <div className="py-2 text-xs text-slate-400">
          Memuat {remote}/{component}...
        </div>
      )}
      <div ref={containerRef} className="w-full" />
    </div>
  )
}
