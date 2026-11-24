# StudyTool Zustand Store Architecture

Complete Zustand store setup for StudyTool with 6 specialized slices, localStorage persistence, TypeScript typing, and comprehensive utilities.

## Store Structure

### 6 Slices

1. **pathsStore** - Learning paths, tree nodes, hierarchy
2. **lessonsStore** - Cached lessons, streaming state, current view
3. **qaStore** - QA message history, context, conversation state
4. **progressStore** - Per-node status, time tracking, test results, ratings
5. **settingsStore** - AI provider config, API keys (keychain refs), theme, preferences
6. **uiStore** - View modes, animations, responsive state, layout

## File Organization

```
src/store/
├── index.ts                    # Root store combining all slices
├── storeUtils.ts              # Persistence and API key utilities
├── storeHooks.ts              # Custom React hooks for components
└── slices/
    ├── pathsStore.ts          # Learning paths & tree management
    ├── lessonsStore.ts        # Lesson caching & streaming
    ├── qaStore.ts             # QA conversations
    ├── progressStore.ts       # Learning progress tracking
    ├── settingsStore.ts       # App settings & configuration
    └── uiStore.ts             # UI state & responsiveness
```

## Key Features

### localStorage Persistence
- All slices persist to localStorage automatically
- Custom serialization for Map data structures
- Deserialization on app startup

### TypeScript Support
- Full type safety with strict interfaces
- Separate State and Actions types
- Selector function typing

### API Key Security
- Keychain references only (no raw keys stored)
- Encrypted flag indicators
- Validation error tracking
- Methods for load/save to OS keychain (Tauri integration ready)

### Responsive Design
- Automatic layout detection (mobile/tablet/desktop)
- Window dimension tracking
- Breakpoint-based UI adaptation

## Usage Examples

### Basic Store Access

```typescript
import { usePathsStore } from '@/store/slices/pathsStore'

// In a component
const nodes = usePathsStore((state) => state.treeNodes)
const addNode = usePathsStore((state) => state.addTreeNode)
```

### Using Custom Hooks (Recommended)

```typescript
import {
  useCurrentPath,
  usePathsActions,
  useLearningView,
} from '@/store/storeHooks'

function LearningComponent() {
  const currentPath = useCurrentPath()
  const { setCurrentPath, addTreeNode } = usePathsActions()
  
  return <div>{currentPath?.title}</div>
}
```

### Combined View Hooks

```typescript
function LearningView() {
  const {
    currentPath,
    currentLesson,
    selectedNodeId,
    viewMode,
    pathsActions,
    lessonsActions,
    uiActions,
  } = useLearningView()
  
  // All related state and actions in one hook
}
```

## Slice Details

### pathsStore
Manages learning path structure and tree hierarchy.

**Key Actions:**
- `setCurrentPath(path)` - Set active learning path
- `setTreeNodes(nodes)` - Load entire tree structure
- `addTreeNode(node)` - Add single node
- `updateTreeNode(nodeId, updates)` - Modify node
- `deleteTreeNode(nodeId)` - Remove node

**Selectors:**
- `getNodeById(nodeId)` - Find node by ID
- `getChildNodes(parentId)` - Get direct children
- `getNodeAncestors(nodeId)` - Get path to root
- `getRootNodes()` - Get top-level nodes

### lessonsStore
Handles lesson caching and streaming content generation.

**Key Actions:**
- `addLesson(lesson)` - Cache new lesson
- `setCurrentLesson(lessonId)` - Set active lesson
- `startStreaming(lessonId)` - Begin streaming state
- `appendStreamingContent(content)` - Add chunk to stream
- `finishStreaming()` - Save streamed content and finalize

**State:**
- `lessons` - Map of cached lessons
- `isStreaming` - Streaming in progress flag
- `streamingContent` - Accumulated stream output
- `currentLessonId` - Currently viewed lesson

### qaStore
Manages Q&A conversations with message history.

**Key Actions:**
- `addMessage(message)` - Add single message
- `addMessages(messages)` - Bulk add
- `startStreaming()` - Begin streaming assistant response
- `appendStreamingResponse(content)` - Add response chunk
- `finishStreaming()` - Save response
- `clearConversation(lessonId)` - Clear history for lesson

**Selectors:**
- `getCurrentConversation()` - Get active lesson's messages
- `getConversationByLesson(lessonId)` - Get specific lesson history
- `getLastUserMessage()` - Most recent user query
- `getLastAssistantMessage()` - Most recent assistant response

**Types:**
```typescript
interface QAMessage {
  id: string
  lessonId: string
  nodeId: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}
```

### progressStore
Tracks learning progress, time spent, and test results.

**Key Actions:**
- `updateProgress(nodeId, progress)` - Update node status
- `recordTimeSpent(nodeId, milliseconds)` - Add time
- `setStars(nodeId, stars)` - Rate 1-5
- `addNote(nodeId, note)` - Add learning note
- `addTestResult(nodeId, result)` - Save test

**Selectors:**
- `getProgress(nodeId)` - Get node progress
- `getPathProgress(nodeIds)` - Aggregate stats
- `getCompletedNodes()` - Filter by status
- `getInProgressNodes()` - Filter by status
- `getTimeSpent(nodeId)` - Total time for node

**Stats Returned:**
```typescript
interface PathProgressStats {
  totalNodes: number
  completedNodes: number
  inProgressNodes: number
  averageTimePerNode: number
  totalTimeSpent: number
  completionPercentage: number
  averageDifficulty: number
}
```

### settingsStore
Configuration and preferences with keychain integration.

**Key Actions:**
- `setSelectedProvider(provider)` - Change AI provider
- `setSelectedModel(model)` - Switch model
- `setAPIKeyReference(provider, reference)` - Store keychain ref
- `setEnableWebSearch(enable)` - Toggle web search
- `setTheme(theme)` - Set light/dark/system
- `setFontSize(size)` - Adjust 12-18px
- `setAnimationsEnabled(enabled)` - Toggle animations

**API Key Handling:**
```typescript
interface APIKeyReference {
  provider: AIProvider
  keychainId: string        // OS keychain ID
  isEncrypted: boolean
  lastValidated?: Date
  validationError?: string
}
```

**Selectors:**
- `getConfigurationStatus()` - Full config snapshot
- `isAPIKeyConfigured(provider)` - Check setup status

### uiStore
Responsive UI state and view management.

**View Modes:**
- `'tree'` - Learning path tree view
- `'lesson'` - Lesson content view
- `'test'` - Test/quiz interface
- `'qa'` - Q&A panel
- `'dashboard'` - Progress dashboard

**Responsive Sizes:**
- `'mobile'` - <768px
- `'tablet'` - 768-1024px
- `'desktop'` - >1024px

**Key Actions:**
- `setViewMode(mode)` - Switch view
- `setSelectedNode(nodeId)` - Highlight node
- `setShowQAPanel(show)` - Toggle QA panel
- `updateTreeTransform(scale, position)` - Pan/zoom tree
- `setWindowDimensions(width, height)` - Track size changes
- `toggleSidebar()` - Toggle navigation panel

**Selectors:**
- `getUISnapshot()` - Current UI state
- `isMobile() / isTablet() / isDesktop()` - Layout helpers
- `getCurrentLesson()` - Active lesson ID

## Store Utilities

### Export/Import

```typescript
import { exportStoreData, importStoreData } from '@/store/storeUtils'

// Export all data
const data = exportStoreData()
localStorage.setItem('backup', JSON.stringify(data))

// Import data
const restored = JSON.parse(localStorage.getItem('backup'))
importStoreData(restored)
```

### API Key Management

```typescript
import {
  saveAPIKeyReference,
  getAPIKeyReference,
  removeAPIKeyReference,
  isAPIKeyConfigured,
  getConfigurationStatus,
} from '@/store/storeUtils'

// Save reference (actual key in OS keychain)
await saveAPIKeyReference(AIProvider.Claude, 'keychain-id-123')

// Check if configured
if (isAPIKeyConfigured(AIProvider.Claude)) {
  const ref = getAPIKeyReference(AIProvider.Claude)
  // Use ref.keychainId to fetch actual key from keychain
}

// Remove
removeAPIKeyReference(AIProvider.Claude)

// Get full status
const status = getConfigurationStatus()
// { provider, model, hasAPIKey, isValidated, error? }
```

### Store Subscriptions

```typescript
import {
  subscribeToStores,
  subscribeToSlice,
} from '@/store/storeUtils'

// Subscribe to all changes
const unsubscribe = subscribeToStores((state) => {
  console.log('Store updated:', state)
})

// Subscribe to specific slice
const unsubQA = subscribeToSlice('qa', (qaState) => {
  console.log('QA updated:', qaState)
})

// Cleanup
unsubscribe()
unsubQA()
```

## localStorage Schema

Each slice persists with its own namespace:

```
localStorage:
  - studytool-paths
  - studytool-lessons
  - studytool-qa
  - studytool-progress
  - studytool-settings
  - studytool-ui
```

Custom serialization handles Map objects:
- On save: `Map` → `Array<[key, value]>`
- On load: `Array<[key, value]>` → `Map`

## Keychain Integration (Future)

The settings store is prepared for OS keychain integration via Tauri:

```typescript
// Planned Tauri command integration
invoke('save_api_key', {
  provider: 'claude',
  key: rawApiKey,
})
// Returns keychainId stored in settings

invoke('get_api_key', {
  keychainId: 'keychain-id-123',
})
// Returns decrypted key
```

## TypeScript Patterns

### Selector Pattern (Memory-efficient)
```typescript
// Only re-renders when this specific value changes
const nodes = usePathsStore((state) => state.treeNodes)
```

### Action Hook Pattern
```typescript
const { addNode, updateNode } = usePathsActions()
// Get only needed actions in one object
```

### Callback Pattern
```typescript
const getNode = useGetNodeById()
const handleClick = useCallback(() => {
  const node = getNode(nodeId)
}, [getNode, nodeId])
```

## Performance Considerations

1. **Selector specificity** - Use granular selectors to minimize re-renders
2. **Map storage** - Efficient for large datasets (nodes, lessons)
3. **Subscriptions** - Unsubscribe to prevent memory leaks
4. **localStorage size** - Monitor Map sizes, consider archiving old data
5. **Streaming state** - Reset streaming content after finishing

## Common Patterns

### Initialize on App Start
```typescript
useEffect(() => {
  // Settings already loaded from localStorage
  const status = useSettingsStore.getState().getConfigurationStatus()
  if (!status.hasAPIKey) {
    // Show setup modal
  }
}, [])
```

### Track Node Selection
```typescript
const handleNodeSelect = useCallback((nodeId: string) => {
  useUIStore.getState().setSelectedNode(nodeId)
  useLessonsStore.getState().setCurrentLesson(null) // Clear lesson
}, [])
```

### Record Learning Time
```typescript
useEffect(() => {
  if (!nodeId) return
  
  const interval = setInterval(() => {
    useProgressStore.getState().recordTimeSpent(nodeId, 1000)
  }, 1000)
  
  return () => clearInterval(interval)
}, [nodeId])
```

## Reset and Cleanup

```typescript
import { resetAllStores } from '@/store'

// Reset all stores to initial state
resetAllStores()

// Or reset individual stores
usePathsStore.getState().reset()
useSettingsStore.getState().reset()
```
