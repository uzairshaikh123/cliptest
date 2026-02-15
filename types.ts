
export enum Severity {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High'
}

export interface TestCase {
  id: string;
  category: string;
  description: string;
  enabled: boolean;
}

export interface IndividualTestResult {
  testId: string;
  status: 'Pass' | 'Fail' | 'Warning';
  finding: string;
  timestamp: string;
  recommendation: string;
}

export interface AdditionalFinding {
  timestamp: string;
  category: string;
  issue: string;
  severity: Severity;
  recommendation: string;
}

export interface VideoMetadata {
  title: string;
  creator: string;
  duration: string;
  description: string;
  publishedAt: string;
}

export interface AnalysisResult {
  riskScore: number;
  overallStatus: 'Safe' | 'Review Required' | 'High Risk';
  summary: string;
  videoMetadata: VideoMetadata;
  testResults: IndividualTestResult[];
  additionalFindings: AdditionalFinding[];
}

export interface GeminiConfig {
  videoUrl: string;
  testCases: TestCase[];
}
