/**
 * UI View Types and State Management
 */

import type { TreeNode, Progress, Lesson, TestResult, QAHistory } from './data';
import type { AIModel, AIProviderType } from './ai';

// View mode enum
export enum ViewMode {
  TREE = 'tree',
  LEARNING = 'learning',
  TEST = 'test',
  SETTINGS = 'settings',
  DASHBOARD = 'dashboard',
}

// Learning view submode
export enum LearningViewMode {
  CONTENT = 'content',
  OUTLINE = 'outline',
  QA = 'qa',
  NOTES = 'notes',
}

// Tree view state
export interface TreeViewState {
  scale: number; // zoom level
  position: { x: number; y: number }; // pan position
  selectedNodeId: string | null;
  expandedNodeIds: Set<string>;
  highlightedNodeIds: Set<string>;
  autoLayout: boolean;
  orientation: 'vertical' | 'horizontal';
}

// Learning content view state
export interface LearningViewState {
  nodeId: string;
  lessonId: string | null;
  currentLesson: Lesson | null;
  scrollPosition: number;
  contentWidth: 'adaptive' | 'fixed';
  highlightMode: 'normal' | 'enhanced';
  showOutline: boolean;
  showNotes: boolean;
  selectedText: string | null;
  annotations: Annotation[];
}

// Test/Quiz view state
export interface TestViewState {
  testId: string | null;
  nodeId: string | null;
  currentQuestionIndex: number;
  userAnswers: (number | string | null)[];
  timeElapsed: number;
  timeLimit?: number;
  isSubmitted: boolean;
  currentResult?: TestResult;
  showFeedback: boolean;
}

// Q&A interaction view state
export interface QAViewState {
  isOpen: boolean;
  messages: QAMessage[];
  currentQuestion: string;
  isLoading: boolean;
  error: string | null;
  history: QAHistory[];
  relatedQuestions: string[];
}

export interface QAMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  tokensUsed?: number;
  metadata?: Record<string, any>;
}

// Settings view state
export interface SettingsViewState {
  activeTab: 'general' | 'ai' | 'privacy' | 'appearance';
  theme: 'light' | 'dark' | 'system';
  aiProvider: AIProviderType;
  model: AIModel;
  apiKeyInputs: Partial<Record<AIProviderType, string>>;
  validationErrors: Record<string, string>;
  isSaving: boolean;
  saveSuccess: boolean;
  showAPIKeyHelp: boolean;
}

// Dashboard/analytics view state
export interface DashboardViewState {
  timeRange: 'day' | 'week' | 'month' | 'all';
  selectedPathId: string | null;
  statsTab: 'overview' | 'progress' | 'performance';
  showCharts: boolean;
  chartType: 'bar' | 'line' | 'pie';
}

// Comprehensive UI state
export interface UIState {
  currentView: ViewMode;
  currentLearningMode: LearningViewMode;

  // Node and path selection
  selectedNodeId: string | null;
  currentPathId: string | null;
  currentLessonId: string | null;

  // View-specific states
  treeView: TreeViewState;
  learningView: LearningViewState;
  testView: TestViewState;
  qaView: QAViewState;
  settingsView: SettingsViewState;
  dashboardView: DashboardViewState;

  // Global loading and error state
  isLoading: boolean;
  error: string | null;
  successMessage: string | null;

  // Modals and overlays
  activeModal: ModalType | null;
  modalData?: Record<string, any>;
  confirmDialog: ConfirmDialog | null;

  // Notifications
  notifications: Notification[];

  // User session
  userId?: string;
  sessionId?: string;
  isAuthenticated: boolean;
}

// Modal types
export enum ModalType {
  CREATE_PATH = 'create_path',
  EDIT_NODE = 'edit_node',
  DELETE_CONFIRMATION = 'delete_confirmation',
  SETTINGS = 'settings',
  HELP = 'help',
  SHARE = 'share',
  EXPORT = 'export',
  IMPORT = 'import',
}

// Confirmation dialog
export interface ConfirmDialog {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDangerous?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

// Notification
export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number; // milliseconds
  action?: {
    label: string;
    onClick: () => void;
  };
  timestamp: Date;
}

// Annotation for content
export interface Annotation {
  id: string;
  nodeId: string;
  lessonId: string;
  type: 'highlight' | 'note' | 'bookmark';
  startOffset: number;
  endOffset: number;
  text: string;
  color?: string;
  content?: string; // for notes
  createdAt: Date;
  updatedAt?: Date;
}

// Breadcrumb navigation
export interface Breadcrumb {
  id: string;
  label: string;
  nodeId?: string;
  pathId?: string;
  onClick: () => void;
}

// Context menu item
export interface ContextMenuItem {
  id: string;
  label: string;
  icon?: string;
  onClick: () => void;
  disabled?: boolean;
  divider?: boolean;
}

// Tooltip configuration
export interface TooltipConfig {
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
  maxWidth?: number;
}

// Streaming UI state
export interface StreamingState {
  isStreaming: boolean;
  content: string;
  tokensUsed: number;
  contentType: 'lesson' | 'qa' | 'test' | 'tree';
  startTime?: Date;
  estimatedTimeRemaining?: number;
  progress?: number; // 0-100
}

// Responsive layout state
export interface LayoutState {
  screenSize: 'mobile' | 'tablet' | 'desktop';
  sidebarOpen: boolean;
  sidebarWidth: number;
  isFullscreen: boolean;
  splitView: boolean;
}

// Search and filter state
export interface SearchState {
  query: string;
  results: SearchResult[];
  isSearching: boolean;
  filters: SearchFilters;
  sortBy: 'relevance' | 'date' | 'title';
  sortOrder: 'asc' | 'desc';
}

export interface SearchResult {
  id: string;
  type: 'node' | 'lesson' | 'test' | 'qa';
  title: string;
  snippet: string;
  relevance: number;
  metadata?: Record<string, any>;
}

export interface SearchFilters {
  nodeType?: string[];
  difficulty?: number[];
  pathId?: string;
  status?: string[];
}

// Keyboard shortcut configuration
export interface KeyboardShortcut {
  key: string; // e.g., "ctrl+s", "cmd+enter"
  description: string;
  action: () => void;
  context?: 'global' | 'editor' | 'tree' | 'test';
}
