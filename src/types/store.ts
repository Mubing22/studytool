/**
 * State Store Type Definitions
 */

import type {
  LearningPath,
  TreeNode,
  Lesson,
  Progress,
  Test,
  TestResult,
  QAHistory,
  UserSettings,
  UIPreferences,
  PrivacySettings,
  DifficultyLevel,
  ProgressStatus,
} from './data';
import type {
  AIProviderType,
  AIModel,
  ModelConfig,
  ProviderConfig,
} from './ai';
import type {
  UIState,
  ViewMode,
  LearningViewMode,
  Notification,
  SearchState,
} from './views';

// Generic store base interface
export interface BaseStore {
  isLoading: boolean;
  error: string | null;
  reset: () => void;
  clear: () => void;
}

// Learning Paths Store
export interface PathsStoreState extends BaseStore {
  paths: Map<string, LearningPath>;
  currentPathId: string | null;
  recentPathIds: string[];
  favoritePathIds: string[];
  pathFilters: {
    searchQuery: string;
    sortBy: 'created' | 'updated' | 'name';
    sortOrder: 'asc' | 'desc';
  };
}

export interface PathsStoreActions {
  addPath: (path: LearningPath) => void;
  removePath: (pathId: string) => void;
  updatePath: (pathId: string, updates: Partial<LearningPath>) => void;
  getCurrentPath: () => LearningPath | null;
  setCurrentPath: (pathId: string) => void;
  getPaths: () => LearningPath[];
  addToFavorites: (pathId: string) => void;
  removeFromFavorites: (pathId: string) => void;
  getFilteredPaths: () => LearningPath[];
  setSearchQuery: (query: string) => void;
  setSortBy: (sortBy: 'created' | 'updated' | 'name') => void;
}

export type PathsStore = PathsStoreState & PathsStoreActions;

// Lessons Store
export interface LessonsStoreState extends BaseStore {
  lessons: Map<string, Lesson>;
  nodeIdToLessonIds: Map<string, string[]>;
  pathIdToLessonIds: Map<string, string[]>;
  currentLessonId: string | null;
  cacheMetadata: {
    lastUpdated: Record<string, Date>;
    size: number;
    maxSize: number;
  };
}

export interface LessonsStoreActions {
  addLesson: (lesson: Lesson) => void;
  removeLesson: (lessonId: string) => void;
  updateLesson: (lessonId: string, updates: Partial<Lesson>) => void;
  getLesson: (lessonId: string) => Lesson | null;
  getLessonsByNode: (nodeId: string) => Lesson[];
  getLessonsByPath: (pathId: string) => Lesson[];
  getCurrentLesson: () => Lesson | null;
  setCurrentLesson: (lessonId: string) => void;
  clearLessons: () => void;
  clearNodeLessons: (nodeId: string) => void;
  hasLesson: (nodeId: string) => boolean;
  getCacheSize: () => number;
  evictOldest: () => void;
}

export type LessonsStore = LessonsStoreState & LessonsStoreActions;

// Q&A Store
export interface QAStoreState extends BaseStore {
  history: QAHistory[];
  nodeIdToQAIds: Map<string, string[]>;
  pathIdToQAIds: Map<string, string[]>;
  currentSession: string | null;
  filters: {
    nodeId?: string;
    pathId?: string;
    dateFrom?: Date;
    dateTo?: Date;
  };
}

export interface QAStoreActions {
  addQA: (qa: QAHistory) => void;
  removeQA: (qaId: string) => void;
  getQA: (qaId: string) => QAHistory | null;
  getQAByLesson: (lessonId: string) => QAHistory[];
  getQAByNode: (nodeId: string) => QAHistory[];
  getQAByPath: (pathId: string) => QAHistory[];
  getHistory: () => QAHistory[];
  getFilteredHistory: () => QAHistory[];
  clearHistory: () => void;
  clearNodeHistory: (nodeId: string) => void;
  setFilter: (filter: Partial<QAStoreState['filters']>) => void;
  clearFilter: () => void;
  exportHistory: (format: 'json' | 'csv') => string;
}

export type QAStore = QAStoreState & QAStoreActions;

// Progress Store
export interface ProgressStoreState extends BaseStore {
  progress: Map<string, Progress>;
  nodeIdProgress: Map<string, Progress>;
  pathProgress: Map<string, PathProgressStats>;
}

export interface PathProgressStats {
  pathId: string;
  totalNodes: number;
  completedNodes: number;
  inProgressNodes: number;
  completionPercentage: number;
  averageScore?: number;
  lastUpdated: Date;
}

export interface ProgressStoreActions {
  updateProgress: (nodeId: string, progress: Progress) => void;
  getProgress: (nodeId: string) => Progress | null;
  getPathProgress: (pathId: string) => number; // percentage
  getPathProgressStats: (pathId: string) => PathProgressStats | null;
  markNodeCompleted: (nodeId: string, score?: number) => void;
  markNodeInProgress: (nodeId: string) => void;
  resetProgress: (nodeId: string) => void;
  resetPathProgress: (pathId: string) => void;
  getCompletedNodes: (pathId: string) => Progress[];
  getInProgressNodes: (pathId: string) => Progress[];
  getNotStartedNodes: (pathId: string) => Progress[];
  updateTimeSpent: (nodeId: string, additionalMs: number) => void;
  getTotalTimeSpent: (pathId: string) => number;
}

export type ProgressStore = ProgressStoreState & ProgressStoreActions;

// Tests Store
export interface TestsStoreState extends BaseStore {
  tests: Map<string, Test>;
  testResults: Map<string, TestResult>;
  nodeIdToTests: Map<string, string[]>;
  nodeIdToTestResults: Map<string, string[]>;
  currentTestId: string | null;
  currentResultId: string | null;
}

export interface TestsStoreActions {
  addTest: (test: Test) => void;
  getTest: (testId: string) => Test | null;
  getTestsByNode: (nodeId: string) => Test[];
  removeTest: (testId: string) => void;
  addTestResult: (result: TestResult) => void;
  getTestResult: (resultId: string) => TestResult | null;
  getTestResults: (testId: string) => TestResult[];
  getNodeTestResults: (nodeId: string) => TestResult[];
  getCurrentTest: () => Test | null;
  setCurrentTest: (testId: string) => void;
  getCurrentResult: () => TestResult | null;
  setCurrentResult: (resultId: string) => void;
  getTestStats: (testId: string) => TestStatistics | null;
  getNodeTestStats: (nodeId: string) => TestStatistics | null;
}

export interface TestStatistics {
  testId: string;
  totalAttempts: number;
  averageScore: number;
  bestScore: number;
  worstScore: number;
  passRate: number;
  averageTimeMs: number;
}

export type TestsStore = TestsStoreState & TestsStoreActions;

// Settings Store
export interface SettingsStoreState extends BaseStore {
  aiProvider: AIProviderType;
  model: AIModel;
  apiKeys: Partial<Record<AIProviderType, string>>;
  theme: 'light' | 'dark' | 'system';
  language: string;
  enableWebSearch: boolean;
  uiPreferences: UIPreferences;
  privacySettings: PrivacySettings;
  devSettings?: {
    debugMode: boolean;
    logRequests: boolean;
    mockResponses: boolean;
  };
}

export interface SettingsStoreActions {
  setAIProvider: (provider: AIProviderType) => void;
  setModel: (model: AIModel) => void;
  getAvailableModels: (provider: AIProviderType) => AIModel[];
  setAPIKey: (provider: AIProviderType, key: string) => void;
  getAPIKey: (provider: AIProviderType) => string | null;
  validateAPIKey: (provider: AIProviderType, key: string) => Promise<boolean>;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setLanguage: (language: string) => void;
  setEnableWebSearch: (enable: boolean) => void;
  updateUIPreferences: (prefs: Partial<UIPreferences>) => void;
  updatePrivacySettings: (settings: Partial<PrivacySettings>) => void;
  exportSettings: () => string;
  importSettings: (settings: string) => void;
  resetToDefaults: () => void;
  getSettings: () => SettingsStoreState;
}

export type SettingsStore = SettingsStoreState & SettingsStoreActions;

// AI Provider Store
export interface AIProviderStoreState extends BaseStore {
  currentProvider: AIProviderType;
  currentModel: AIModel;
  availableModels: ModelConfig[];
  providers: Map<AIProviderType, ProviderConfig>;
  isValidating: boolean;
  validationError: string | null;
  rateLimit: {
    remaining: number;
    resetTime: Date;
  };
}

export interface AIProviderStoreActions {
  setProvider: (provider: AIProviderType) => void;
  setModel: (model: AIModel) => void;
  validateAPIKey: (provider: AIProviderType, key: string) => Promise<boolean>;
  loadAvailableModels: (provider?: AIProviderType) => Promise<void>;
  getModelConfig: (model: AIModel) => ModelConfig | null;
  getProviderConfig: (provider: AIProviderType) => ProviderConfig | null;
  checkRateLimit: () => boolean;
  updateRateLimit: (remaining: number, resetTime: Date) => void;
  getCurrentProvider: () => ProviderConfig | null;
  getCurrentModelConfig: () => ModelConfig | null;
}

export type AIProviderStore = AIProviderStoreState & AIProviderStoreActions;

// UI Store
export interface UIStoreState extends BaseStore {
  uiState: UIState;
  notifications: Notification[];
  searchState: SearchState;
  undoStack: UIState[];
  redoStack: UIState[];
  history: UIStateSnapshot[];
  maxHistorySize: number;
}

export interface UIStateSnapshot {
  timestamp: Date;
  state: UIState;
}

export interface UIStoreActions {
  setCurrentView: (view: ViewMode) => void;
  setCurrentLearningMode: (mode: LearningViewMode) => void;
  setSelectedNode: (nodeId: string | null) => void;
  setCurrentPath: (pathId: string | null) => void;
  setCurrentLesson: (lessonId: string | null) => void;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp'>) => void;
  removeNotification: (notificationId: string) => void;
  clearNotifications: () => void;
  setError: (error: string | null) => void;
  setLoading: (isLoading: boolean) => void;
  openModal: (modalType: string, data?: Record<string, any>) => void;
  closeModal: () => void;
  showConfirmDialog: (dialog: any) => void;
  hideConfirmDialog: () => void;
  updateSearchState: (state: Partial<SearchState>) => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  captureSnapshot: () => void;
  getUIState: () => UIState;
  updateUIState: (state: Partial<UIState>) => void;
}

export type UIStore = UIStoreState & UIStoreActions;

// Combined Store Context
export interface StoreContext {
  paths: PathsStore;
  lessons: LessonsStore;
  qa: QAStore;
  progress: ProgressStore;
  tests: TestsStore;
  settings: SettingsStore;
  aiProvider: AIProviderStore;
  ui: UIStore;
}

// Store subscription type
export type StoreSubscriber<T> = (state: T) => void;
export type Unsubscribe = () => void;

// Store base class interface
export interface Store<T extends BaseStore> {
  getState: () => T;
  subscribe: (subscriber: StoreSubscriber<T>) => Unsubscribe;
  setState: (state: Partial<T>) => void;
  reset: () => void;
}
