/**
 * API Request and Response Types
 */

import type {
  LearningPath,
  TreeNode,
  Lesson,
  Progress,
  Test,
  TestResult,
  QAHistory,
  TestQuestion,
  PathGenerationOptions,
  LessonGenerationRequest,
  TestGenerationRequest,
  QARequest,
  NodeStatistic,
  PathStatistics,
} from './data';
import type { AIModel, AIProviderType, TokenUsage, GenerationMetadata } from './ai';
import type { SearchResult } from './views';

// ============================================
// Generic Response Types
// ============================================

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: APIError;
  timestamp: number;
  requestId?: string;
}

export interface APIError {
  code: string;
  message: string;
  status: number;
  details?: Record<string, any>;
  retryable?: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface StreamResponse<T = string> {
  id: string;
  object: string;
  created: number;
  model: AIModel;
  choices: Array<{
    index: number;
    delta?: {
      content?: T;
      role?: string;
    };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface StreamChunk {
  type: 'content' | 'done' | 'error' | 'metadata';
  content?: string;
  error?: APIError;
  metadata?: {
    tokensUsed?: TokenUsage;
    model?: AIModel;
    generationTime?: number;
  };
}

// ============================================
// Learning Path Endpoints
// ============================================

export namespace PathAPI {
  export interface CreateRequest {
    title: string;
    description: string;
    topic: string;
    depth?: number;
    topicCount?: number;
    aiProvider?: AIProviderType;
    model?: AIModel;
    metadata?: Record<string, any>;
  }

  export interface CreateResponse {
    path: LearningPath;
    generationTime: number;
    tokensUsed: TokenUsage;
  }

  export interface ListRequest {
    page?: number;
    pageSize?: number;
    sortBy?: 'created' | 'updated' | 'name';
    sortOrder?: 'asc' | 'desc';
    search?: string;
  }

  export interface ListResponse extends PaginatedResponse<LearningPath> {}

  export interface GetRequest {
    pathId: string;
  }

  export interface GetResponse {
    path: LearningPath;
    statistics?: PathStatistics;
  }

  export interface UpdateRequest {
    pathId: string;
    title?: string;
    description?: string;
    metadata?: Record<string, any>;
  }

  export interface UpdateResponse {
    path: LearningPath;
  }

  export interface DeleteRequest {
    pathId: string;
  }

  export interface DeleteResponse {
    success: boolean;
    deletedAt: Date;
  }

  export interface DuplicateRequest {
    pathId: string;
    title?: string;
  }

  export interface DuplicateResponse {
    path: LearningPath;
  }

  export interface ExportRequest {
    pathId: string;
    format: 'json' | 'markdown' | 'html';
    includeProgress?: boolean;
    includeTests?: boolean;
  }

  export interface ExportResponse {
    content: string;
    contentType: string;
    filename: string;
  }

  export interface ImportRequest {
    content: string;
    format: 'json' | 'markdown';
    title?: string;
  }

  export interface ImportResponse {
    path: LearningPath;
    nodesCreated: number;
  }
}

// ============================================
// Tree/Node Endpoints
// ============================================

export namespace TreeAPI {
  export interface GenerateRequest extends PathGenerationOptions {
    pathId?: string;
  }

  export interface GenerateResponse {
    nodes: TreeNode[];
    rootId: string;
    tokensUsed: TokenUsage;
    generationTime: number;
  }

  export interface GetNodeRequest {
    nodeId: string;
    includeChildren?: boolean;
  }

  export interface GetNodeResponse {
    node: TreeNode;
    children?: TreeNode[];
  }

  export interface UpdateNodeRequest {
    nodeId: string;
    title?: string;
    description?: string;
    contentSummary?: string;
    difficulty?: number;
    orderIndex?: number;
  }

  export interface UpdateNodeResponse {
    node: TreeNode;
  }

  export interface ReorderRequest {
    pathId: string;
    nodes: Array<{
      nodeId: string;
      orderIndex: number;
    }>;
  }

  export interface ReorderResponse {
    success: boolean;
    nodesUpdated: number;
  }

  export interface GetTreeRequest {
    pathId: string;
    depth?: number;
    includeProgress?: boolean;
  }

  export interface GetTreeResponse {
    root: TreeNode;
    totalNodes: number;
    progress?: Record<string, Progress>;
  }

  export interface GetPathRequest {
    nodeId: string;
  }

  export interface GetPathResponse {
    path: TreeNode[];
    rootNode: TreeNode;
  }
}

// ============================================
// Lesson Endpoints
// ============================================

export namespace LessonAPI {
  export interface GenerateRequest extends LessonGenerationRequest {}

  export interface GenerateResponse {
    lesson: Lesson;
    generationTime: number;
  }

  export interface GetRequest {
    lessonId: string;
  }

  export interface GetResponse {
    lesson: Lesson;
  }

  export interface ListByNodeRequest {
    nodeId: string;
  }

  export interface ListByNodeResponse {
    lessons: Lesson[];
    total: number;
  }

  export interface UpdateRequest {
    lessonId: string;
    fullContent?: string;
    contentMetadata?: Record<string, any>;
  }

  export interface UpdateResponse {
    lesson: Lesson;
  }

  export interface RegenerateRequest {
    lessonId: string;
    model?: AIModel;
  }

  export interface RegenerateResponse {
    lesson: Lesson;
    generationTime: number;
  }

  export interface StreamGenerateRequest extends LessonGenerationRequest {
    stream: true;
  }

  export interface StreamGenerateResponse {
    lessonId: string;
    nodeId: string;
  }
}

// ============================================
// Test Endpoints
// ============================================

export namespace TestAPI {
  export interface GenerateRequest extends TestGenerationRequest {}

  export interface GenerateResponse {
    test: Test;
    generationTime: number;
    tokensUsed: TokenUsage;
  }

  export interface GetRequest {
    testId: string;
  }

  export interface GetResponse {
    test: Test;
  }

  export interface ListByNodeRequest {
    nodeId: string;
  }

  export interface ListByNodeResponse {
    tests: Test[];
    total: number;
  }

  export interface SubmitAnswersRequest {
    testId: string;
    answers: (number | string)[];
    timeSpent?: number;
  }

  export interface SubmitAnswersResponse {
    result: TestResult;
    feedback?: string;
  }

  export interface GetResultRequest {
    resultId: string;
  }

  export interface GetResultResponse {
    result: TestResult;
  }

  export interface ListResultsRequest {
    testId?: string;
    nodeId?: string;
    pathId?: string;
    page?: number;
    pageSize?: number;
  }

  export interface ListResultsResponse extends PaginatedResponse<TestResult> {}

  export interface RegenerateRequest {
    testId: string;
    newDifficulty?: number;
    newQuestionCount?: number;
  }

  export interface RegenerateResponse {
    test: Test;
  }

  export interface EvaluateAnswersRequest {
    testId: string;
    answers: (number | string)[];
  }

  export interface EvaluateAnswersResponse {
    scores: Record<string, number>;
    overallScore: number;
    passed: boolean;
    feedback?: string;
    detailedFeedback?: Array<{
      questionId: string;
      isCorrect: boolean;
      explanation?: string;
    }>;
  }
}

// ============================================
// Q&A Endpoints
// ============================================

export namespace QAApi {
  export interface AskRequest extends QARequest {
    stream?: boolean;
  }

  export interface AskResponse {
    answer: string;
    tokensUsed: TokenUsage;
    model: AIModel;
    metadata?: GenerationMetadata;
  }

  export interface StreamAskResponse {
    qaId: string;
    lessonId: string;
    nodeId: string;
  }

  export interface GetHistoryRequest {
    lessonId?: string;
    nodeId?: string;
    pathId?: string;
    page?: number;
    pageSize?: number;
  }

  export interface GetHistoryResponse extends PaginatedResponse<QAHistory> {}

  export interface GetSessionRequest {
    sessionId: string;
  }

  export interface GetSessionResponse {
    messages: Array<{
      role: 'user' | 'assistant';
      content: string;
      timestamp: Date;
    }>;
    tokensUsed: TokenUsage;
  }

  export interface ClearHistoryRequest {
    lessonId?: string;
    nodeId?: string;
    pathId?: string;
  }

  export interface ClearHistoryResponse {
    success: boolean;
    deletedCount: number;
  }
}

// ============================================
// Progress Endpoints
// ============================================

export namespace ProgressAPI {
  export interface UpdateRequest {
    nodeId: string;
    status: 'not_started' | 'in_progress' | 'completed';
    timeSpentMs?: number;
    score?: number;
  }

  export interface UpdateResponse {
    progress: Progress;
  }

  export interface GetRequest {
    nodeId: string;
  }

  export interface GetResponse {
    progress: Progress | null;
  }

  export interface GetPathProgressRequest {
    pathId: string;
  }

  export interface GetPathProgressResponse {
    pathId: string;
    totalNodes: number;
    completedNodes: number;
    inProgressNodes: number;
    completionPercentage: number;
    averageScore?: number;
    nodeProgress: Array<{
      nodeId: string;
      status: string;
      score?: number;
      timeSpentMs: number;
    }>;
  }

  export interface ResetRequest {
    nodeId?: string;
    pathId?: string;
  }

  export interface ResetResponse {
    success: boolean;
    nodesReset: number;
  }
}

// ============================================
// Settings Endpoints
// ============================================

export namespace SettingsAPI {
  export interface UpdateRequest {
    aiProvider?: AIProviderType;
    model?: AIModel;
    theme?: 'light' | 'dark';
    language?: string;
    uiPreferences?: Record<string, any>;
    privacySettings?: Record<string, any>;
  }

  export interface UpdateResponse {
    settings: Record<string, any>;
  }

  export interface GetRequest {}

  export interface GetResponse {
    settings: Record<string, any>;
  }

  export interface ValidateAPIKeyRequest {
    provider: AIProviderType;
    apiKey: string;
  }

  export interface ValidateAPIKeyResponse {
    valid: boolean;
    models?: AIModel[];
    error?: string;
  }

  export interface ResetRequest {}

  export interface ResetResponse {
    success: boolean;
  }

  export interface ExportRequest {}

  export interface ExportResponse {
    content: string;
    contentType: 'application/json';
    filename: string;
  }

  export interface ImportRequest {
    content: string;
  }

  export interface ImportResponse {
    success: boolean;
    settingsImported: number;
  }
}

// ============================================
// Search Endpoints
// ============================================

export namespace SearchAPI {
  export interface SearchRequest {
    query: string;
    pathId?: string;
    type?: 'node' | 'lesson' | 'test' | 'qa';
    page?: number;
    pageSize?: number;
  }

  export interface SearchResponse extends PaginatedResponse<SearchResult> {}

  export interface SuggestionsRequest {
    query: string;
    limit?: number;
    type?: 'node' | 'lesson' | 'test';
  }

  export interface SuggestionsResponse {
    suggestions: Array<{
      text: string;
      type: string;
      frequency: number;
    }>;
  }
}

// ============================================
// Analytics Endpoints
// ============================================

export namespace AnalyticsAPI {
  export interface GetStatsRequest {
    pathId: string;
    timeRange?: 'day' | 'week' | 'month' | 'all';
  }

  export interface GetStatsResponse {
    statistics: PathStatistics;
  }

  export interface GetNodeStatsRequest {
    nodeId: string;
  }

  export interface GetNodeStatsResponse {
    statistics: NodeStatistic;
  }

  export interface GetUsageRequest {
    timeRange?: 'day' | 'week' | 'month' | 'all';
  }

  export interface GetUsageResponse {
    totalTokensUsed: number;
    tokensByProvider: Record<AIProviderType, number>;
    estimatedCost: number;
    models: Array<{
      model: AIModel;
      tokensUsed: number;
      requestCount: number;
    }>;
  }

  export interface ExportRequest {
    pathId?: string;
    format: 'json' | 'csv' | 'pdf';
    timeRange?: 'day' | 'week' | 'month' | 'all';
  }

  export interface ExportResponse {
    content: string;
    contentType: string;
    filename: string;
  }
}

// ============================================
// Error Types
// ============================================

export class APIErrorResponse extends Error {
  constructor(
    public code: string,
    public status: number,
    message: string,
    public details?: Record<string, any>,
    public retryable: boolean = false,
  ) {
    super(message);
    this.name = 'APIErrorResponse';
  }
}

export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  RATE_LIMIT = 'RATE_LIMIT',
  SERVER_ERROR = 'SERVER_ERROR',
  TIMEOUT = 'TIMEOUT',
  NETWORK_ERROR = 'NETWORK_ERROR',
  INVALID_API_KEY = 'INVALID_API_KEY',
  INSUFFICIENT_QUOTA = 'INSUFFICIENT_QUOTA',
}

// ============================================
// Request Configuration
// ============================================

export interface RequestConfig {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  headers?: Record<string, string>;
  params?: Record<string, any>;
}

export interface StreamRequestConfig extends RequestConfig {
  onChunk?: (chunk: StreamChunk) => void;
  onError?: (error: APIError) => void;
  onComplete?: () => void;
  signal?: AbortSignal;
}
