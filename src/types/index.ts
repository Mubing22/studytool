/**
 * StudyTool Type Definitions Index
 * Central export point for all application types
 */

// AI Provider Types
export type {
  ModelConfig,
  ProviderConfig,
  StreamResponse,
  StreamChunk,
  AIAPIError,
  TokenUsage,
  GenerationMetadata,
} from './ai';
export {
  AIProvider,
  ClaudeModel,
  OpenAIModel,
  DeepseekModel,
  ModelFeature,
} from './ai';
export type { AIModel, AIProviderType } from './ai';

// Data Model Types
export type {
  TreeNode,
  LearningPath,
  Lesson,
  Progress,
  TestQuestion,
  Test,
  TestResult,
  QAHistory,
  UserSettings,
  UIPreferences,
  PrivacySettings,
  PathGenerationOptions,
  ContentGenerationRequest,
  LessonGenerationRequest,
  TestGenerationRequest,
  QARequest,
  ActivityLog,
  PathStatistics,
  NodeStatistic,
} from './data';
export {
  DifficultyLevel,
  NodeType,
  ProgressStatus,
  TestQuestionType,
} from './data';

// View and UI Types
export type {
  TreeViewState,
  LearningViewState,
  TestViewState,
  QAViewState,
  QAMessage,
  SettingsViewState,
  DashboardViewState,
  UIState,
  ConfirmDialog,
  Notification,
  Annotation,
  Breadcrumb,
  ContextMenuItem,
  TooltipConfig,
  StreamingState,
  LayoutState,
  SearchState,
  SearchResult,
  SearchFilters,
  KeyboardShortcut,
} from './views';
export {
  ViewMode,
  LearningViewMode,
  ModalType,
} from './views';

// Store Types
export type {
  BaseStore,
  PathsStore,
  PathsStoreState,
  PathsStoreActions,
  LessonsStore,
  LessonsStoreState,
  LessonsStoreActions,
  QAStore,
  QAStoreState,
  QAStoreActions,
  ProgressStore,
  ProgressStoreState,
  ProgressStoreActions,
  PathProgressStats,
  TestsStore,
  TestsStoreState,
  TestsStoreActions,
  TestStatistics,
  SettingsStore,
  SettingsStoreState,
  SettingsStoreActions,
  AIProviderStore,
  AIProviderStoreState,
  AIProviderStoreActions,
  UIStore,
  UIStoreState,
  UIStoreActions,
  UIStateSnapshot,
  StoreContext,
  Store,
} from './store';
export type { StoreSubscriber, Unsubscribe } from './store';

// API Types
export type {
  APIResponse,
  APIError,
  PaginatedResponse,
  StreamResponse as APIStreamResponse,
  StreamChunk as APIStreamChunk,
} from './api';
export {
  APIErrorResponse,
  ErrorCode,
} from './api';

// API Namespace exports
export namespace API {
  export type {
    CreateRequest as PathCreateRequest,
    CreateResponse as PathCreateResponse,
    ListRequest as PathListRequest,
    ListResponse as PathListResponse,
    GetRequest as PathGetRequest,
    GetResponse as PathGetResponse,
    UpdateRequest as PathUpdateRequest,
    UpdateResponse as PathUpdateResponse,
    DeleteRequest as PathDeleteRequest,
    DeleteResponse as PathDeleteResponse,
    DuplicateRequest as PathDuplicateRequest,
    DuplicateResponse as PathDuplicateResponse,
    ExportRequest as PathExportRequest,
    ExportResponse as PathExportResponse,
    ImportRequest as PathImportRequest,
    ImportResponse as PathImportResponse,
  } from './api';

  export type {
    GenerateRequest as TreeGenerateRequest,
    GenerateResponse as TreeGenerateResponse,
    GetNodeRequest as TreeGetNodeRequest,
    GetNodeResponse as TreeGetNodeResponse,
    UpdateNodeRequest as TreeUpdateNodeRequest,
    UpdateNodeResponse as TreeUpdateNodeResponse,
    ReorderRequest as TreeReorderRequest,
    ReorderResponse as TreeReorderResponse,
    GetTreeRequest as TreeGetTreeRequest,
    GetTreeResponse as TreeGetTreeResponse,
    GetPathRequest as TreeGetPathRequest,
    GetPathResponse as TreeGetPathResponse,
  } from './api';

  export type {
    GenerateRequest as LessonGenerateRequest,
    GenerateResponse as LessonGenerateResponse,
    GetRequest as LessonGetRequest,
    GetResponse as LessonGetResponse,
    ListByNodeRequest as LessonListByNodeRequest,
    ListByNodeResponse as LessonListByNodeResponse,
    UpdateRequest as LessonUpdateRequest,
    UpdateResponse as LessonUpdateResponse,
    RegenerateRequest as LessonRegenerateRequest,
    RegenerateResponse as LessonRegenerateResponse,
    StreamGenerateRequest as LessonStreamGenerateRequest,
    StreamGenerateResponse as LessonStreamGenerateResponse,
  } from './api';

  export type {
    GenerateRequest as TestGenerateRequest,
    GenerateResponse as TestGenerateResponse,
    GetRequest as TestGetRequest,
    GetResponse as TestGetResponse,
    ListByNodeRequest as TestListByNodeRequest,
    ListByNodeResponse as TestListByNodeResponse,
    SubmitAnswersRequest,
    SubmitAnswersResponse,
    GetResultRequest as TestGetResultRequest,
    GetResultResponse as TestGetResultResponse,
    ListResultsRequest as TestListResultsRequest,
    ListResultsResponse as TestListResultsResponse,
    RegenerateRequest as TestRegenerateRequest,
    RegenerateResponse as TestRegenerateResponse,
    EvaluateAnswersRequest,
    EvaluateAnswersResponse,
  } from './api';

  export type {
    AskRequest as QAAskRequest,
    AskResponse as QAAskResponse,
    StreamAskResponse as QAStreamAskResponse,
    GetHistoryRequest as QAGetHistoryRequest,
    GetHistoryResponse as QAGetHistoryResponse,
    GetSessionRequest as QAGetSessionRequest,
    GetSessionResponse as QAGetSessionResponse,
    ClearHistoryRequest as QAClearHistoryRequest,
    ClearHistoryResponse as QAClearHistoryResponse,
  } from './api';

  export type {
    UpdateRequest as ProgressUpdateRequest,
    UpdateResponse as ProgressUpdateResponse,
    GetRequest as ProgressGetRequest,
    GetResponse as ProgressGetResponse,
    GetPathProgressRequest,
    GetPathProgressResponse,
    ResetRequest as ProgressResetRequest,
    ResetResponse as ProgressResetResponse,
  } from './api';

  export type {
    UpdateRequest as SettingsUpdateRequest,
    UpdateResponse as SettingsUpdateResponse,
    GetRequest as SettingsGetRequest,
    GetResponse as SettingsGetResponse,
    ValidateAPIKeyRequest,
    ValidateAPIKeyResponse,
    ResetRequest as SettingsResetRequest,
    ResetResponse as SettingsResetResponse,
    ExportRequest as SettingsExportRequest,
    ExportResponse as SettingsExportResponse,
    ImportRequest as SettingsImportRequest,
    ImportResponse as SettingsImportResponse,
  } from './api';

  export type {
    SearchRequest,
    SearchResponse,
    SuggestionsRequest,
    SuggestionsResponse,
  } from './api';

  export type {
    GetStatsRequest as AnalyticsGetStatsRequest,
    GetStatsResponse as AnalyticsGetStatsResponse,
    GetNodeStatsRequest as AnalyticsGetNodeStatsRequest,
    GetNodeStatsResponse as AnalyticsGetNodeStatsResponse,
    GetUsageRequest as AnalyticsGetUsageRequest,
    GetUsageResponse as AnalyticsGetUsageResponse,
    ExportRequest as AnalyticsExportRequest,
    ExportResponse as AnalyticsExportResponse,
  } from './api';

  export type { RequestConfig, StreamRequestConfig } from './api';
}

// Re-export commonly used combinations
export type {
  PathAPI,
  TreeAPI,
  LessonAPI,
  TestAPI,
  QAApi,
  ProgressAPI,
  SettingsAPI,
  SearchAPI,
  AnalyticsAPI,
} from './api';
