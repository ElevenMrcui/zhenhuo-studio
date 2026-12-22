export type WorkspaceMode = 'discover' | 'studio' | 'hub';

export type HubSection = 'assets' | 'works' | 'tools';

export type IndustryKey =
  | '全部行业'
  | '餐饮美食'
  | '丽人美业'
  | '同城探店'
  | '零售百货'
  | '生活服务';

export type CaptionStyleKey = 'viral' | 'editorial' | 'promo';

export type VoiceToneKey = 'lively' | 'humor' | 'calm';

export interface StoreProfile {
  id: string;
  name: string;
  industry: IndustryKey;
  poiAddress: string;
  signatureOffer: string;
  createdAt: number;
}

export interface TemplateScene {
  subtitle: string;
  subCaption: string;
  durationSec: number;
  bgGradient: [string, string, string];
  accentColor: string;
  shotLabel: string;
  shotGuide: string;
  motif: 'flame' | 'grill' | 'sparkle' | 'coffee' | 'ribbon' | 'care';
}

export interface VideoTemplate {
  id: string;
  category: string;
  industry: Exclude<IndustryKey, '全部行业'>;
  title: string;
  description: string;
  durationSec: number;
  aspectRatio: '9:16';
  scenarioTag: string;
  hookFormula: string;
  defaultOffer: string;
  bgmStyle: string;
  voiceTone: VoiceToneKey;
  hashtags: string[];
  scenes: TemplateScene[];
}

export interface MediaAsset {
  id: string;
  storeId: string;
  name: string;
  kind: 'image' | 'video';
  mimeType: string;
  sizeBytes: number;
  createdAt: number;
  objectUrl: string;
}

export interface GeneratedWork {
  id: string;
  storeId: string;
  storeName: string;
  templateId: string;
  templateTitle: string;
  title: string;
  offerText: string;
  subtitleLines: string[];
  poiAddress: string;
  captionStyle: CaptionStyleKey;
  accentColor: string;
  slotAssetIds: (string | null)[];
  hashtags: string[];
  createdAt: number;
  durationSec: number;
}

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'info' | 'error';
  message: string;
  action?: ToastAction;
}
