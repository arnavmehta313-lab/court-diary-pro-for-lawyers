// Thin bridge to the Windows desktop shell (electron/preload.cjs).
// Every call is safe in a normal browser too — it simply no-ops.

interface DesktopBridge {
  isDesktop: true;
  platform: string;
  getVersion: () => Promise<string>;
  getAutoStart: () => Promise<boolean>;
  setAutoStart: (enabled: boolean) => Promise<boolean>;
  focusWindow: () => void;
  saveFile: (defaultName: string, content: string) => Promise<{ saved: boolean; path?: string }>;
  onNavigate: (cb: (tab: string) => void) => () => void;
  ecourtsLookup?: (req: { cnr: string; title: string; index: number; total: number }) => Promise<any>;
  ecourtsClose?: () => void;
}

declare global {
  interface Window {
    courtDiaryDesktop?: DesktopBridge;
  }
}

export const desktop: DesktopBridge | undefined =
  typeof window !== 'undefined' ? window.courtDiaryDesktop : undefined;

export const isDesktopApp = !!desktop?.isDesktop;

/** Save text to a file: native "Save As" dialog on desktop, browser download elsewhere. */
export async function saveTextFile(filename: string, content: string, mime = 'text/plain'): Promise<boolean> {
  if (desktop) {
    const res = await desktop.saveFile(filename, content);
    return res.saved;
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** True inside the Android app (Capacitor). */
export const isNativeMobileApp: boolean =
  typeof window !== 'undefined' && !!(window as any).Capacitor?.isNativePlatform?.();
