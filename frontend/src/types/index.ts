export type ScanType = 'email' | 'phone' | 'photo'
export type ResultStatus = 'no_match' | 'exposure_detected' | 'potential_match' | 'unable_to_verify' | 'scan_failed' | 'skipped'
export type RemovalStatus = 'not_started' | 'request_prepared' | 'awaiting_approval' | 'submitted' | 'awaiting_verification' | 'removal_confirmed' | 'rejected' | 'needs_user_action'
export interface User { id: string; name: string; email: string; emailAlerts: boolean; createdAt: string }
export interface Profile { email?: string; phone?: string; phoneCountry?: string }
export interface Finding { _id: string; source: string; sourceUrl?: string; title: string; date?: string; dataClasses: string[]; evidence?: string; verified?: boolean; removable?: boolean; optOutKey?: string; kind?: string }
export interface ScanResult { type: ScanType; status: ResultStatus; target?: string; sourcesChecked: string[]; findings: Finding[]; details?: Record<string, unknown>; message?: string; recommendations: string[] }
export interface Risk { score: number; level: 'minimal' | 'low' | 'medium' | 'high'; breakdown: { rule: string; points: number }[] }
export interface Scan { _id: string; createdAt: string; results: ScanResult[]; risk: Risk; recommendations: string[]; comparison?: { previousScore: number; scoreChange: number; newFindings: string[]; resolvedFindings: string[] } | null }
export interface Disclosure { title: string; checks: string; services: { name: string; url: string; receives: string }[]; why: string; retained: string; retention: string }
export interface Consent { _id: string; scanType: ScanType; version: string; grantedAt: string; revokedAt?: string; active: boolean }
export interface Guidance { key: string; site: string; optOutUrl: string; method: string; steps: string[] }
export interface Removal { _id: string; site: string; siteUrl?: string; optOutUrl?: string; method: string; dataTypes: string[]; evidence?: string; requestText: string; status: RemovalStatus; history: { status: string; note?: string; at: string }[]; createdAt: string; updatedAt: string; guidance?: Guidance | null; automationSupported?: boolean; scan?: string; findingId?: string; contactEmail?: string; emails?: { kind: string; to: string; at: string }[]; followUps?: number; lastCheck?: { at: string; httpStatus: number; result: string }; emailConfigured?: boolean; emailFrom?: string | null }
export interface UnresolvedFinding extends Finding { scanId: string; type: ScanType; removalStarted: boolean }
export interface Centre { risk: Risk | null; latestScanId: string | null; lastScanAt: string | null; exposureSummary: { type: ScanType; status: ResultStatus; count: number }[]; recommendations: string[]; removals: { pending: Removal[]; completed: Removal[]; rejected: Removal[] }; unresolved: UnresolvedFinding[]; checklist: { item: string; done: boolean; manual?: boolean }[]; scoreTrend: { at: string; score: number }[] }
export interface Notification { _id: string; kind: string; message: string; read: boolean; link?: string; createdAt: string }
export interface UsageLog { _id: string; scanType: string; service: string; dataSent: string; purpose: string; createdAt: string }
