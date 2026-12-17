export interface LocationData {
  [state: string]: string[];
}

export type IndianWeightUnit = 'Quintal' | 'Kg' | 'Ton';

export type WorkspaceTab = 'LIVE_MARKET' | 'MSP_DIRECTORY' | 'WATCHLIST' | 'HISTORY';

export interface HomeLocation {
  state: string;
  district: string;
}

export interface MarketPriceFormData {
  state: string;
  district: string;
  cropName: string;
  quantity: string;
  unit: IndianWeightUnit;
  transportCost: string;
  marketDistance: string;
}

export interface MarketComparison {
  name: string;
  price: string;
  numericPrice?: number;
  distance: string;
  isBest: boolean;
  note: string;
}

export interface PricePoint {
  date: string;
  price: number;
}

export type TrendDuration = '30_DAYS' | '2_MONTHS' | '3_MONTHS';

export interface TrendData {
  data: PricePoint[];
  explanation: string;
}

export type AvailabilityStatus = 'In Season' | 'Limited / Cold Storage' | 'Off-Season';

export type TrendDirection = 'Rising' | 'Stable' | 'Falling' | 'Off-Season';

export interface MarketPriceResponse {
  summary: {
    crop: string;
    location: string;
    unit?: IndianWeightUnit;
    fetchedAt?: string;
    cachedAt?: string;
  };
  availability?: {
    status: AvailabilityStatus;
    peakMonths: string;
    note: string;
  };
  dataQuality?: {
    groundedWithWebSearch: boolean;
    sources: string[];
    trendAvailable: boolean;
    trendUnavailableReason?: string;
  };
  livePrice: {
    min: string;
    max: string;
    average: string;
    minNumeric?: number;
    maxNumeric?: number;
    averageNumeric?: number;
    trend: TrendDirection;
  };
  priceTrend: {
    '30_DAYS': TrendData;
    '2_MONTHS': TrendData;
    '3_MONTHS': TrendData;
  };
  marketComparison: MarketComparison[];
  recommendation: {
    action: 'Sell Now' | 'Wait' | 'Sell in Parts';
    reason: string;
    batchAdvice?: string;
    storageAdvice?: string;
    shelfLife?: string;
  };
  netProfit: {
    grossRevenue: string;
    estimatedTransport: string;
    estimatedFees: string;
    netIncome: string;
    estimatedTransportNumeric?: number;
    estimatedFeePercent?: number;
    message: string;
  };
  seasonalInsight: string;
}

export interface InterStateOption {
  destination: string;
  buyerType: string;
  priceRange: string;
  distance: string;
  transportNote: string;
}

export interface InterStateMarketResponse {
  isExportSuitable: boolean;
  suitabilityReason: string;
  options: InterStateOption[];
  bestOption?: {
    destination: string;
    reason: string;
  };
  comparison: {
    analysis: string;
    recommendation: 'Local' | 'Inter-State';
  };
  exportTip?: string;
}

export type CropSeason = 'Kharif' | 'Rabi' | 'Annual';

export interface MspRecord {
  id: string;
  crop: string;
  aliases: string[];
  season: CropSeason;
  marketingSeason: string;
  priceType?: 'MSP' | 'FRP';
  mspCurrent: number;
  mspPrevious: number;
  yoyIncrease: number;
  unit: 'Quintal';
}

export interface CropCategoryGroup {
  category: string;
  crops: string[];
}

export interface CropDictionaryEntry {
  canonical: string;
  category: string;
  localNames: string[];
}

export interface WatchlistItem {
  id: string;
  cropName: string;
  state: string;
  district: string;
  unit: IndianWeightUnit;
  targetPrice?: number;
  lastAverageNumeric?: number;
  lastAverageLabel?: string;
  lastTrend?: TrendDirection;
  lastCheckedAt?: string;
}

export interface SearchHistoryEntry {
  id: string;
  query: MarketPriceFormData;
  result: MarketPriceResponse;
  searchedAt: string;
}