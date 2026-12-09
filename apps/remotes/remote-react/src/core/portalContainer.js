export function getPortalContainer() {
  if (typeof document === 'undefined') return null

  const root = document.getElementById('remote-react-root')
  if (!root) return document.body

  let portal = root.querySelector('[data-remote-portal]')
  if (!portal) {
    portal = document.createElement('div')
    portal.setAttribute('data-remote-portal', '')
    root.appendChild(portal)
  }

  return portal
}
