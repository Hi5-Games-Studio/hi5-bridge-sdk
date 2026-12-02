import type { Hi5Sdk } from './hi5-sdk';
export interface Hi5PhaserOptions {
  /** 'loop' (default) sleeps the game loop while paused; 'none' leaves it to you; or your own handler. */
  pause?: 'loop' | 'none' | ((paused: boolean, game: any) => void);
  /** true (default) sets game.sound.mute; false leaves it to you; or your own handler. */
  mute?: boolean | ((muted: boolean, game: any) => void);
  /** Suspend the WebAudio context while paused (default true). */
  suspendAudioOnPause?: boolean;
  /** Keep Phaser's sound.pauseOnBlur (default false: it leaves the game silent after ads inside portal iframes). */
  keepPauseOnBlur?: boolean;
  /** Call Hi5.init() when the plugin starts (default true). */
  init?: boolean;
  debug?: boolean;
}
/** The plugin instance, available in scenes as this.hi5. */
export interface Hi5PhaserPlugin {
  readonly sdk: Hi5Sdk;
  /** Mute state the plugin applied (game.sound.mute lags behind with WebAudio). */
  readonly muted: boolean;
  /** Reports this scene's loader progress to the portal. Call in preload(). */
  trackLoading(scene: any): void;
}
export declare function createPlugin(Phaser: any): new (pluginManager: any) => Hi5PhaserPlugin;
/** Entry for plugins.global: { key: 'Hi5', plugin, start: true, mapping: 'hi5', data: options }. */
export declare function hi5PluginConfig(Phaser: any, options?: Hi5PhaserOptions): { key: string; plugin: any; start: boolean; mapping: string; data: Hi5PhaserOptions };
export { Hi5 } from './hi5-sdk';
