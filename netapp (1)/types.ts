
export enum AppCategory {
  UTILITY = 'Utility',
  GAME = 'Game',
  PRODUCTIVITY = 'Productivity',
  FINANCE = 'Finance',
  ENTERTAINMENT = 'Entertainment',
  DEVELOPMENT = 'Development',
  OTHER = 'Other'
}

export type TimeUnit = 'minutes' | 'hours' | 'days' | 'months' | 'years';

export interface TimePlan {
  id: string;
  duration: number;
  unit: TimeUnit;
}

export type AppStatus = 'approved' | 'pending';
export type Language = 'en' | 'vi';

export interface User {
  id: string;
  username: string;
  email: string;
  password?: string;
  isAdmin: boolean;
  avatar?: string;
}

export interface AccessRequest {
  id: string;
  appId: string;
  requesterId: string;
  requesterName: string;
  message: string;
  contactInfo?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
}

export interface AppAccessOverride {
  id: string;
  appId: string;
  userId: string;
  username: string;
  expiresAt: number;
  isBanned: boolean;
}

export interface AppEntry {
  id: string;
  rootId: string;
  version: number;
  name: string;
  description: string;
  url: string; 
  icon: string; 
  category: AppCategory;
  createdAt: number;
  lastLaunchedAt?: number;
  lastUpdatedAt?: number;
  type: 'iframe' | 'source_code';
  sourceCode?: string; 
  status: AppStatus;
  tags?: string[];
  // Ownership
  authorId: string;
  authorName: string;
  isGlobal?: boolean; 
  // Privacy & Time Control
  isLocked: boolean; 
  isFree: boolean;
  plans: TimePlan[]; 
  unlimitedIcon?: string; // New field for custom "Unlimited" icon name
  // Ratings
  averageRating: number;
  totalRatings: number;
}

export interface UserSubscription {
  appId: string;
  expiresAt: number;
}

export interface AIAnalysisResult {
  description: string;
  category: AppCategory;
  suggestedName?: string;
  tags?: string[];
}
