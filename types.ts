export interface Wallpaper {
  id: string;
  url: string; // Base64 data URL
  prompt: string;
}

export interface GenerateResult {
  success: boolean;
  images?: Wallpaper[];
  error?: string;
}