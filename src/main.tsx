import React, { useLayoutEffect, useSyncExternalStore } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { Squircle } from './components/Squircle'
import { squircleTile } from './lib/squircle'
import { UI_DURATION } from './lib/uiTokens'
import { flushUserData, getAppearance, getSaveError, initializeUserData, subscribe } from './lib/userData'
import './index.css'

function AppearanceSync() {
  const appearance = useSyncExternalStore(subscribe, getAppearance)
  useLayoutEffect(() => {
    const root = document.documentElement
    if (appearance !== 'system') {
      root.dataset.theme = appearance
      return
    }
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => { root.dataset.theme = system.matches ? 'dark' : 'light' }
    apply()
    system.addEventListener('change', apply)
    return () => system.removeEventListener('change', apply)
  }, [appearance])
  return null
}

function SaveError() {
  const error = useSyncExternalStore(subscribe, getSaveError)
  return error && <Squircle radius={8} role="alert" className="storage-error">
    保存失败：{error}
    <button onClick={() => void flushUserData().catch(() => {})}>重试</button>
  </Squircle>
}

document.documentElement.style.setProperty('--default-motion-duration', UI_DURATION + 's')
// Scrollbar thumbs and inline code fragments use nine-slice SVGs to keep their G2 corners.
for (const [name, radius, light, dark] of [
  ['scroll', 4, '#e2e2e2', '#56565b'],
  ['inline', 4, '#f3f3f3', '#353539'],
  ['block', 8, '#f6f6f6', '#2d2d31'],
] as const) {
  document.documentElement.style.setProperty('--' + name + '-light', squircleTile(radius, light))
  document.documentElement.style.setProperty('--' + name + '-dark', squircleTile(radius, dark))
}
const root = ReactDOM.createRoot(document.getElementById('root')!)
async function start() {
  try {
    await initializeUserData()
    root.render(<React.StrictMode><AppearanceSync /><App /><SaveError /></React.StrictMode>)
  } catch (error) {
    root.render(<Squircle as="main" radius={8} role="alert" className="storage-error">
      无法打开用户数据：{error instanceof Error ? error.message : String(error)}
      <button onClick={() => void start()}>重试</button>
    </Squircle>)
  }
}
void start()
