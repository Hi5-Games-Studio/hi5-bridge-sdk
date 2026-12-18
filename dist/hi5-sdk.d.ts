/** Hi5 web SDK: one API for every portal the game is packaged for. */
export interface Hi5ReadyInfo {
  /** Portal id chosen by the packager ('none' when the page has no Hi5 runtime, e.g. a dev server). */
  platform: string;
  banner: boolean;
  advancedBanner: boolean;
  adblock: boolean;
  /** True when the portal sells in-app products through the SDK (Hi5.iap works). */
  iap: boolean;
  /** True when Hi5.analytics.track reaches the portal. */
  analytics: boolean;
  /** Kind of device. From the portal when it reports one, else worked out from the browser; add ?h5device=mobile to the page URL to test. */
  device: Hi5DeviceType;
}
export type Hi5DeviceType = 'desktop' | 'mobile' | 'tablet' | 'tv';
export interface Hi5Product {
  id: string;
  title: string;
  description: string;
  /** Price as the portal shows it (with currency). Show this; never hardcode prices. */
  priceText: string;
  priceValue: number;
  priceCurrency: string;
}
export interface Hi5Purchase { id: string; }
export type Hi5PurchaseStatus = 'success' | 'cancelled' | 'unsupported' | 'error';
export interface Hi5PurchaseResult { ok: boolean; status: Hi5PurchaseStatus; id: string; }
export interface Hi5Iap {
  /** False on portals without in-app purchases: hide the shop (no greyed buttons, no external links). */
  readonly isSupported: boolean;
  /** Products with the portal's prices. [] when unsupported or on error. Never rejects. */
  getCatalog(): Promise<Hi5Product[]>;
  /** Bought but not consumed yet. Call at start-up and grant what is missing. Never rejects. */
  getPurchases(): Promise<Hi5Purchase[]>;
  /** Only from a player action. Never rejects. */
  purchase(id: string): Promise<Hi5PurchaseResult>;
  /** After granting a consumable product (never for permanent ones). Resolves true on success. */
  consume(id: string): Promise<boolean>;
}
export interface Hi5Analytics {
  readonly isSupported: boolean;
  /** Fire and forget; no-op where unsupported. name: snake_case; data: flat object of string/number/boolean. Never throws. */
  track(name: string, data?: Record<string, string | number | boolean>): void;
}
export interface Hi5InitOptions {
  /** Logs SDK activity to the console and shows the "H5 log" trace button. Use only in test builds. */
  debug?: boolean;
}
export interface Hi5Sdk {
  readonly version: string;
  readonly platform: string | null;
  readonly isReady: boolean;
  /** True while the game must be paused (ad on screen, portal pause, hidden tab). */
  readonly isPaused: boolean;
  /** True while the game must be silent (ad, portal mute, hidden tab, or setAudioMute(true)). */
  readonly isMuted: boolean;
  readonly isBannerSupported: boolean;
  readonly isAdvancedBannersSupported: boolean;
  readonly isIapSupported: boolean;
  readonly isAnalyticsSupported: boolean;
  /** Kind of device; valid once ready ('desktop' before that). Use it to hide touch controls on desktop. */
  readonly deviceType: Hi5DeviceType;
  /** True for 'mobile' and 'tablet'. */
  readonly isMobile: boolean;

  /** Connects to the portal. Safe to call more than once; every other method waits for it. */
  init(options?: Hi5InitOptions): Promise<Hi5ReadyInfo>;
  on(event: 'ready', cb: (info: Hi5ReadyInfo) => void): () => void;
  on(event: 'pause' | 'mute', cb: (flag: boolean) => void): () => void;
  off(event: 'ready' | 'pause' | 'mute', cb: (...args: any[]) => void): void;

  /** 0..1 while loading. */
  loadingProgress(progress: number): void;
  /** Once, when the first playable screen is shown. */
  gameReady(): Promise<void>;
  levelStarted(name?: string): Promise<void>;
  levelCompleted(name?: string): Promise<void>;
  levelFailed(name?: string): Promise<void>;
  levelPaused(): Promise<void>;
  levelResumed(): Promise<void>;

  /** Resolves when the ad is over (shown, skipped or failed). Never rejects. */
  showInterstitial(placement?: string): Promise<void>;
  /** Resolves true only when the reward was earned. Never rejects. */
  showRewarded(placement?: string): Promise<boolean>;
  showBanner(position?: 'top' | 'bottom'): Promise<void>;
  hideBanner(): Promise<void>;
  showAdvancedBanners(placement?: string): Promise<void>;
  hideAdvancedBanners(): Promise<void>;

  /** Saves a string (JSON.stringify objects first). Resolves true on success. */
  save(key: string, value: string): Promise<boolean>;
  /** The saved string, or null. */
  load(key: string): Promise<string | null>;
  playerName(): Promise<string>;
  /** Two-letter language code, e.g. 'en'. */
  locale(): Promise<string>;

  readonly iap: Hi5Iap;
  readonly analytics: Hi5Analytics;

  /** The game's own mute toggle (combined with portal mute in isMuted and the 'mute' event). */
  setAudioMute(muted: boolean): void;

  /** For engine plugins. */
  setTraceState(fn: () => string): void;
  qa: {
    register(name: string, fn: (arg: string) => string | Promise<string>): void;
    setStateProvider(fn: () => { timeScale?: number; audioPaused?: boolean; volume?: number }): void;
  };
}
export declare const Hi5: Hi5Sdk;
export default Hi5;
