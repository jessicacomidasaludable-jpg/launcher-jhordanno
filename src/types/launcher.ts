export type ActiveTab = 'simulator' | 'vault' | 'code' | 'gradle';

export type IconShape = 'squircle' | 'circle' | 'rounded' | 'teardrop';
export type ClockStyle = 'stacked' | 'inline' | 'minimal';
export type AppCategory = 'Work' | 'Media' | 'Tools' | 'Social' | 'System';
export type WallpaperId = 'botanical' | 'alpine' | 'sandstone' | 'slate_mesh' | 'pine_depth';

export interface GradleConfig {
  namespace: string;
  applicationId: string;
  compileSdk: number;
  minSdk: number;
  targetSdk: number;
  versionCode: number;
  versionName: string;
  jvmTarget: string;
  composeBom: string;
  activityCompose: string;
  securityCrypto: string;
  agpVersion: string;
  kotlinVersion: string;
  appLabel: string;
  includeLauncherCategory: boolean;
}

export interface AccentSeed {
  id: string;
  name: string;
  primary: string;
  primaryDark: string;
  containerLight: string;
  containerDark: string;
  onContainerLight: string;
  onContainerDark: string;
}

export interface WallpaperOption {
  id: WallpaperId;
  name: string;
  tone: 'dark' | 'light';
  imageUrl?: string;
  imageClassName?: string;
  gradientCss: string;
  scrimCss: string;
}

export interface LauncherApp {
  id: string;
  name: string;
  packageName: string;
  category: AppCategory;
  iconKey: string;
  tint: string;
  tintBg: string;
  description: string;
  defaultHidden?: boolean;
  defaultPinned?: boolean;
  defaultDock?: boolean;
}

export interface LauncherPrefs {
  wallpaperId: WallpaperId;
  accentId: string;
  iconShape: IconShape;
  clockStyle: ClockStyle;
  gridColumns: 4 | 5;
  showLabels: boolean;
  showSearchBar: boolean;
  showWeatherGlance: boolean;
  darkPhone: boolean;
  dockIds: string[];
  homeOrder: string[];
  hiddenIds: string[];
}

export interface EncryptedVaultRecord {
  keyAlias: string;
  cipherScheme: 'AES256_GCM';
  keyDerivation: 'PBKDF2-SHA256';
  iterations: number;
  saltBase64: string;
  ivBase64: string;
  ciphertextBase64: string;
  updatedAt: string;
  version: number;
  keyRotationCount: number;
}

export interface VaultPayload {
  hiddenPackages: string[];
  hiddenAppIds: string[];
  vaultTitle: string;
  autoLockSeconds: number;
  notes: string;
  notesMap?: Record<string, string>;
}

export interface GeneratedFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'yaml' | 'properties' | 'shell';
  summary: string;
  content: string;
}
