/**
 * Core Data Model Types
 */

import type { AIProviderType, AIModel } from './ai';

// Difficulty level enum
export enum DifficultyLevel {
  BEGINNER = 1,
  INTERMEDIATE = 2,
  ADVANCED = 3,
}

// Node type enum
export enum NodeType {
  ROOT = 'root',
  TOPIC = 'topic',
  LESSON = 'lesson',
}

// Progress status enum
export enum ProgressStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
}

// Test question type enum
export enum TestQuestionType {
  MCQ = 'mcq',
  SHORT_ANSWER = 'short_answer',
  ESSAY = 'essay',
}

// Tree node structure
export interface TreeNode {
  id: string;
  pathId: string;
  parentId: string | null;
  title: string;
  description: string;
  depth: number;
  orderIndex: number;
  nodeType: NodeType;
  contentSummary: string;
  difficulty: DifficultyLevel;
  createdAt: Date;
  updatedAt?: Date;
  children?: TreeNode[];
}

// Learning path structure
export interface LearningPath {
  id: string;
  title: string;
  description: string;
  rootTopics: TreeNode[];
  createdAt: Date;
  updatedAt: Date;
  metadata?: Record<string, any>;
  aiProvider: AIProviderType;
  model: string;
  totalNodes?: number;
}

// Lesson structure
export interface Lesson {
  id: string;
  nodeId: string;
  pathId: string;
  fullContent: string;
  generatedAt: Date;
  generationModel: string;
  tokensUsed: number;
  provider: AIProviderType;
  contentMetadata?: {
    sections?: number;
    keywords?: string[];
    readingTimeMinutes?: number;
  };
}

// Progress tracking
export interface Progress {
  id: string;
  nodeId: string;
  pathId?: string;
  status: ProgressStatus;
  timeSpentMs: number;
  lastAccessed: Date;
  completedAt?: Date;
  score?: number;
  notes?: string;
}

// Test question
export interface TestQuestion {
  id: string;
  question: string;
  type: TestQuestionType;
  options?: string[];
  correctAnswer?: number | string;
  explanation?: string;
  difficulty?: DifficultyLevel;
  keywords?: string[];
}

// Test/Quiz structure
export interface Test {
  id: string;
  nodeId: string;
  pathId: string;
  questions: TestQuestion[];
  difficulty: DifficultyLevel;
  generatedAt: Date;
  provider: AIProviderType;
  totalPoints?: number;
  timeLimit?: number; // seconds
}

// Test result/submission
export interface TestResult {
  id: string;
  testId: string;
  nodeId: string;
  pathId: string;
  userAnswers: (number | string)[];
  scores: Record<string, number>;
  overallScore: number;
  passed: boolean;
  completedAt: Date;
  feedback?: string;
  timeSpent?: number; // milliseconds
  answers?: Array<{
    questionId: string;
    userAnswer: number | string;
    isCorrect: boolean;
    score: number;
  }>;
}

// Q&A history entry
export interface QAHistory {
  id: string;
  lessonId: string;
  nodeId: string;
  pathId: string;
  question: string;
  answer: string;
  askedAt: Date;
  provider: AIProviderType;
  tokensUsed?: number;
  helpful?: boolean;
}

// User settings
export interface UserSettings {
  aiProvider: AIProviderType;
  model: AIModel;
  apiKeys: Partial<Record<AIProviderType, string>>;
  theme: 'light' | 'dark';
  enableWebSearch: boolean;
  language: string;
  uiPreferences: UIPreferences;
  privacySettings: PrivacySettings;
}

// UI-specific preferences
export interface UIPreferences {
  treeAutoLayout: boolean;
  contentWidth: 'adaptive' | 'fixed';
  highlightMode: 'normal' | 'enhanced';
  showLessonOutline: boolean;
  compactMode: boolean;
  fontSizeMultiplier: number;
  codeHighlighting: boolean;
}

// Privacy and data settings
export interface PrivacySettings {
  trackProgress: boolean;
  saveQAHistory: boolean;
  shareAnonymousData: boolean;
  cacheResponses: boolean;
}

// Learning path generation options
export interface PathGenerationOptions {
  topic: string;
  depth?: number;
  topicCount?: number;
  difficulty?: DifficultyLevel;
  style?: 'structured' | 'exploratory';
  includeTests?: boolean;
}

// Content generation request base
export interface ContentGenerationRequest {
  topic: string;
  nodeId?: string;
  pathId?: string;
  context?: string;
}

// Lesson generation options
export interface LessonGenerationRequest extends ContentGenerationRequest {
  description: string;
  difficulty?: DifficultyLevel;
  includeExamples?: boolean;
  style?: 'detailed' | 'concise' | 'practical';
}

// Test generation options
export interface TestGenerationRequest extends ContentGenerationRequest {
  difficulty: DifficultyLevel;
  questionCount?: number;
  questionTypes?: TestQuestionType[];
  timeLimit?: number;
}

// Q&A request
export interface QARequest {
  question: string;
  lessonContent: string;
  nodeId?: string;
  pathId?: string;
  qaHistory?: Array<{ q: string; a: string }>;
  context?: string;
}

// User activity log
export interface ActivityLog {
  id: string;
  pathId: string;
  nodeId?: string;
  userId?: string;
  action: 'view' | 'edit' | 'complete' | 'test' | 'qa';
  timestamp: Date;
  metadata?: Record<string, any>;
}

// Statistics and analytics
export interface PathStatistics {
  pathId: string;
  totalNodes: number;
  completedNodes: number;
  completionPercentage: number;
  averageScore?: number;
  timeSpentMs: number;
  lastAccessed: Date;
  nodeStatistics: NodeStatistic[];
}

export interface NodeStatistic {
  nodeId: string;
  timeSpentMs: number;
  status: ProgressStatus;
  score?: number;
  testAttemppts?: number;
  qaCount?: number;
}
