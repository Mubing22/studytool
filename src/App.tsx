import { useState, useEffect } from 'react'
import { useAppStore } from './store'
import KnowledgeTreeView from './components/KnowledgeTreeView'
import LessonPanel from './components/LessonPanel'
import QAPanel from './components/QAPanel'
import SettingsBar from './components/SettingsBar'
import './App.css'

function App() {
  const [loading, setLoading] = useState(false)
  const showQA = useAppStore((state) => state.showQA)
  const selectedNodeId = useAppStore((state) => state.selectedNodeId)

  useEffect(() => {
    // Initialize app - load settings, check for existing paths
    const initApp = async () => {
      setLoading(true)
      try {
        // TODO: Load persisted state from local storage or database
      } finally {
        setLoading(false)
      }
    }
    initApp()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-900">
        <div className="text-white text-xl">Loading StudyTool...</div>
      </div>
    )
  }

  return (
    <div className="app-container h-screen flex flex-col bg-gray-900 text-white">
      <SettingsBar />
      
      <div className="flex flex-1 overflow-hidden">
        {/* Main learning area */}
        <div className="flex flex-1 gap-4 p-4 overflow-hidden">
          {/* Knowledge Tree */}
          <div className="flex-1 bg-gray-800 rounded-lg overflow-hidden border border-gray-700">
            <KnowledgeTreeView />
          </div>

          {/* Lesson Panel */}
          {selectedNodeId && (
            <div className="w-96 bg-gray-800 rounded-lg overflow-hidden border border-gray-700 flex flex-col">
              <LessonPanel nodeId={selectedNodeId} />
            </div>
          )}
        </div>

        {/* Q&A Sidebar */}
        {showQA && (
          <div className="w-80 bg-gray-800 border-l border-gray-700 overflow-hidden flex flex-col">
            <QAPanel />
          </div>
        )}
      </div>
    </div>
  )
}

export default App
