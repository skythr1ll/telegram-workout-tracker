interface TelegramThemeParams {
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  secondary_bg_color?: string;
}

interface TelegramWebApp {
  ready?: () => void;
  expand?: () => void;
  themeParams?: TelegramThemeParams;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  HapticFeedback?: {
    impactOccurred?: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
  };
}

declare global {
  interface Window {
    Telegram?: { WebApp?: TelegramWebApp };
  }
}

export function initTelegram(): void {
  const webApp = window.Telegram?.WebApp;
  if (!webApp) return;
  try {
    webApp.ready?.();
    webApp.expand?.();
    if (webApp.setHeaderColor && webApp.themeParams?.bg_color) {
      webApp.setHeaderColor(webApp.themeParams.bg_color);
    }
    if (webApp.setBackgroundColor && webApp.themeParams?.bg_color) {
      webApp.setBackgroundColor(webApp.themeParams.bg_color);
    }
  } catch {
    // Running outside Telegram (local browser preview) is fully supported.
  }
}

export function hapticLight(): void {
  try {
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred?.('light');
  } catch {
    // Ignore haptics outside Telegram.
  }
}
