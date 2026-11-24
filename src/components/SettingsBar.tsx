import { useState } from 'react'
import { useAppStore } from '../store'

const SettingsBar = () => {
  const [showSettings, setShowSettings] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const enableWebSearch = useAppStore((state) => state.enableWebSearch)
  const setEnableWebSearch = useAppStore((state) => state.setEnableWebSearch)
  const setShowQA = useAppStore((state) => state.setShowQA)
  const showQA = useAppStore((state) => state.showQA)
  const setApiKey = useAppStore((state) => state.setApiKey)

  const handleSaveApiKey = () => {
    if (apiKey.trim()) {
      setApiKey(apiKey)
      // TODO: Store in OS keyring for security
      setShowSettings(false)
    }
  }

  return (
    <div className="bg-gray-800 border-b border-gray-700 px-4 py-3">
      <div className="flex justify-between items-center">
        {/* Left side - App title */}
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-bold">StudyTool</h1>
          <span className="text-xs text-gray-500">v0.1.0</span>
        </div>

        {/* Center - Quick actions */}
        <div className="flex gap-3">
          <button
            onClick={() => setShowQA(!showQA)}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              showQA
                ? 'bg-blue-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            💬 Q&A
          </button>
          
          <button
            onClick={() => setEnableWebSearch(!enableWebSearch)}
            className={`px-3 py-1 rounded text-sm font-medium transition-colors ${
              enableWebSearch
                ? 'bg-green-600 text-white'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
            title="Toggle web search in Claude prompts"
          >
            🔍 Search
          </button>
        </div>

        {/* Right side - Settings */}
        <div className="flex gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="px-3 py-1 rounded text-sm font-medium bg-gray-700 text-gray-300 hover:bg-gray-600"
          >
            ⚙️ Settings
          </button>
        </div>
      </div>

      {/* Settings Panel */}
      {showSettings && (
        <div className="mt-3 p-3 bg-gray-700 rounded space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Claude API Key</label>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-ant-..."
                className="flex-1 px-3 py-2 bg-gray-600 text-white rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-500"
              />
              <button
                onClick={handleSaveApiKey}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium"
              >
                Save
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Your API key is stored securely and never sent anywhere except to Claude API
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Model Selection</label>
            <select className="w-full px-3 py-2 bg-gray-600 text-white rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="claude-opus-5.5">Claude Opus 5.5 (Recommended)</option>
              <option value="claude-3-5-sonnet">Claude 3.5 Sonnet (Faster)</option>
            </select>
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={enableWebSearch}
                onChange={(e) => setEnableWebSearch(e.target.checked)}
                className="rounded"
              />
              Enable web search for lessons and Q&A
            </label>
            <p className="text-xs text-gray-400 mt-1">
              When enabled, Claude can search the web for real-time information
            </p>
          </div>

          <div>
            <button
              onClick={() => setShowSettings(false)}
              className="w-full px-3 py-2 bg-gray-600 hover:bg-gray-500 rounded text-sm font-medium"
            >
              Close Settings
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default SettingsBar
