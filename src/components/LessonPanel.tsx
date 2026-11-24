import { useEffect, useState } from 'react'
import { useAppStore } from '../store'
import { Lesson } from '@types'

interface LessonPanelProps {
  nodeId: string
}

const LessonPanel = ({ nodeId }: LessonPanelProps) => {
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [loading, setLoading] = useState(false)
  const streamingContent = useAppStore((state) => state.streamingContent)
  const isStreaming = useAppStore((state) => state.isStreaming)
  const lessons = useAppStore((state) => state.lessons)

  useEffect(() => {
    // Check if lesson is cached
    const cachedLesson = lessons.get(`lesson-${nodeId}`)
    if (cachedLesson) {
      setLesson(cachedLesson)
      return
    }

    // Fetch lesson (would call backend)
    const fetchLesson = async () => {
      setLoading(true)
      try {
        // TODO: Call backend to generate lesson via Claude API
        // This would handle streaming and store result
      } finally {
        setLoading(false)
      }
    }

    fetchLesson()
  }, [nodeId, lessons])

  return (
    <div className="lesson-panel p-4 h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="mb-4 pb-3 border-b border-gray-700">
        <h2 className="text-xl font-bold">Lesson Content</h2>
        <div className="text-sm text-gray-400 mt-1">
          {isStreaming && <span className="animate-pulse">Generating...</span>}
          {lesson && !isStreaming && (
            <span>Generated with {lesson.tokensUsed} tokens</span>
          )}
        </div>
      </div>

      {/* Loading state */}
      {loading && !streamingContent && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border border-blue-600 border-t-transparent mb-2 mx-auto"></div>
            <p className="text-sm text-gray-400">Loading lesson...</p>
          </div>
        </div>
      )}

      {/* Content area */}
      {(streamingContent || lesson?.fullContent) && (
        <div className="flex-1 overflow-y-auto text-sm leading-relaxed text-gray-100">
          <div className="prose prose-invert max-w-none">
            {isStreaming ? (
              <div>
                {streamingContent}
                <span className="inline-block w-1 h-5 bg-blue-500 ml-1 animate-pulse"></span>
              </div>
            ) : (
              <div
                dangerouslySetInnerHTML={{ __html: lesson?.fullContent || '' }}
              />
            )}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!lesson && !loading && !streamingContent && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center text-gray-400">
            <p>Select a topic to view lessons</p>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div className="mt-4 pt-3 border-t border-gray-700 flex gap-2">
        <button className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded text-sm font-medium">
          Take Test
        </button>
        <button className="flex-1 px-3 py-2 bg-green-600 hover:bg-green-700 rounded text-sm font-medium">
          Mark Complete
        </button>
      </div>
    </div>
  )
}

export default LessonPanel
