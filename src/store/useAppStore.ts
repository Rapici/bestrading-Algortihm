import { create } from 'zustand';
import { 
  AnalysisResult, 
  IndicatorVisibility, 
  UploadState, 
  ChartSettings 
} from '@/types';

export type LanguageCode = 'ca' | 'es' | 'en';

interface AppState {
  // Upload state
  uploadState: UploadState;
  setUploadState: (state: Partial<UploadState>) => void;
  
  // Original image
  originalImage: string | null;
  setOriginalImage: (image: string | null) => void;
  
  // Analysis state
  isAnalyzing: boolean;
  setIsAnalyzing: (analyzing: boolean) => void;
  
  // Analysis result
  analysisResult: AnalysisResult | null;
  setAnalysisResult: (result: AnalysisResult | null) => void;
  
  // Indicator visibility
  indicators: IndicatorVisibility;
  toggleIndicator: (indicator: keyof IndicatorVisibility) => void;
  setIndicators: (indicators: Partial<IndicatorVisibility>) => void;
  
  // Chart settings
  chartSettings: ChartSettings;
  setChartSettings: (settings: Partial<ChartSettings>) => void;
  
  // Moving average settings
  maSettings: {
    ema1Period: number;
    ema2Period: number;
    smaPeriod: number;
  };
  setMaSettings: (settings: Partial<AppState['maSettings']>) => void;
  
  // UI state
  showOriginalImage: boolean;
  setShowOriginalImage: (show: boolean) => void;
  
  activePanel: 'analysis' | 'indicators' | 'settings';
  setActivePanel: (panel: 'analysis' | 'indicators' | 'settings') => void;

  // Display currency for prices (EUR by default, with an option to switch to USD)
  displayCurrency: 'EUR' | 'USD';
  setDisplayCurrency: (currency: 'EUR' | 'USD') => void;

  // UI language (drives the header's language dropdown and AI analysis output language)
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => void;

  // Reset
  reset: () => void;
}

const defaultIndicators: IndicatorVisibility = {
  supportResistance: true,
  trendLines: true,
  ema20: true,
  ema50: true,
  sma200: false,
  patterns: true,
  rsi: false,
  macd: false,
  volume: true,
};

const defaultChartSettings: ChartSettings = {
  showGrid: true,
  showCrosshair: true,
  showPriceScale: true,
  showTimeScale: true,
  candleUpColor: '#26a69a',
  candleDownColor: '#ef5350',
};

const defaultMaSettings = {
  ema1Period: 20,
  ema2Period: 50,
  smaPeriod: 200,
};

export const useAppStore = create<AppState>((set) => ({
  // Upload state
  uploadState: { status: 'idle', progress: 0 },
  setUploadState: (state) => 
    set((prev) => ({ uploadState: { ...prev.uploadState, ...state } })),
  
  // Original image
  originalImage: null,
  setOriginalImage: (image) => set({ originalImage: image }),
  
  // Analysis state
  isAnalyzing: false,
  setIsAnalyzing: (analyzing) => set({ isAnalyzing: analyzing }),
  
  // Analysis result
  analysisResult: null,
  setAnalysisResult: (result) => set({ analysisResult: result }),
  
  // Indicator visibility
  indicators: defaultIndicators,
  toggleIndicator: (indicator) =>
    set((prev) => ({
      indicators: {
        ...prev.indicators,
        [indicator]: !prev.indicators[indicator],
      },
    })),
  setIndicators: (indicators) =>
    set((prev) => ({
      indicators: { ...prev.indicators, ...indicators },
    })),
  
  // Chart settings
  chartSettings: defaultChartSettings,
  setChartSettings: (settings) =>
    set((prev) => ({
      chartSettings: { ...prev.chartSettings, ...settings },
    })),
  
  // Moving average settings
  maSettings: defaultMaSettings,
  setMaSettings: (settings) =>
    set((prev) => ({
      maSettings: { ...prev.maSettings, ...settings },
    })),
  
  // UI state
  showOriginalImage: false,
  setShowOriginalImage: (show) => set({ showOriginalImage: show }),
  
  activePanel: 'analysis',
  setActivePanel: (panel) => set({ activePanel: panel }),

  // Display currency
  displayCurrency: 'EUR',
  setDisplayCurrency: (currency) => set({ displayCurrency: currency }),

  // UI language
  language: 'ca',
  setLanguage: (language) => set({ language }),

  // Reset
  reset: () =>
    set({
      uploadState: { status: 'idle', progress: 0 },
      originalImage: null,
      isAnalyzing: false,
      analysisResult: null,
      indicators: defaultIndicators,
      chartSettings: defaultChartSettings,
      maSettings: defaultMaSettings,
      showOriginalImage: false,
      activePanel: 'analysis',
      displayCurrency: 'EUR',
      language: 'ca',
    }),
}));
