export type PlatformMode = "xiaohongshu" | "ecommerce";

export type ModelOptionId =
  | "glm-4-flash"
  | "glm-4.5-flash"
  | "deepseek-v3"
  | "qwen-2.5";

export type RiskCategory =
  | "广告法极限词"
  | "虚假功效承诺"
  | "小红书营销/导流词";

export interface RiskWordRule {
  id: string;
  category: RiskCategory;
  subCategory?: string;
  pattern: string;
  displayWord: string;
  riskReason: string;
  safeReplacement: string;
  autoReplaceText: string;
}

export interface RiskWordHit {
  ruleId: string;
  matchedText: string;
  category: RiskCategory;
  riskReason: string;
  safeReplacement: string;
  autoReplaceText?: string;
  count: number;
}

export interface RiskAuditReport {
  hits: RiskWordHit[];
  totalHitCount: number;
  complianceScore: number;
  scannedCharCount: number;
  disclaimer: string;
}

export interface KnowledgeFormula {
  id: string;
  mode: PlatformMode;
  name: string;
  structure: string;
  tags: string[];
  example: string;
  matchKeywords?: string[];
  defaultWeight?: number;
  matchedTerms?: string[];
  matchReason?: string;
}

export interface BenefitBreakdownItem {
  rawFeature: string;
  userBenefit: string;
  hookAngle: string;
}

export interface CopyVariant {
  id: string;
  styleName: string;
  styleTag: string;
  titles: string[];
  body: string;
  hashtags: string[];
}

export interface VisualPromptSpec {
  styleLabel: string;
  aspectRatio: string;
  coverHeadline: string;
  coverSubline: string;
  layoutTip: string;
  chinesePrompt: string;
  englishPrompt: string;
  avoidTips: string[];
}

export interface GenerateResult {
  isDemoSample: boolean;
  source?: "live_api" | "demo_sample";
  usedPlainTextFallback?: boolean;
  resolvedModelId?: string;
  mode: PlatformMode;
  modelName: string;
  ragEnabled: boolean;
  elapsedSeconds: number;
  matchedKnowledge: KnowledgeFormula[];
  step1Breakdown: BenefitBreakdownItem[];
  variants: CopyVariant[];
  visualPrompt: VisualPromptSpec;
  riskAudit: RiskAuditReport;
}

export interface GenerateApiRequest {
  mode: PlatformMode;
  sellingPoints: string;
  audience: string;
  ragEnabled: boolean;
  modelId: ModelOptionId;
  customApiKey?: string;
}

export type GenerateApiErrorCode =
  | "MISSING_KEY"
  | "VALIDATION"
  | "TIMEOUT"
  | "UPSTREAM_ERROR";

export interface GenerateApiErrorResponse {
  error: string;
  code: GenerateApiErrorCode;
}
