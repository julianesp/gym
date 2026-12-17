// Tema de la interfaz: claro, oscuro o automático (sigue al sistema operativo).
// La preferencia se guarda en localStorage y se aplica como `data-theme` en <html>.

export type ThemeMode = "light" | "dark" | "system";

export const THEME_KEY = "gymsaas-theme";
export const THEME_EVENT = "gymsaas-theme-change";

export function getThemeMode(): ThemeMode {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark") return v;
  } catch {
    // localStorage no disponible: automático.
  }
  return "system";
}

export function resolveDark(mode: ThemeMode): boolean {
  if (mode !== "system") return mode === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyTheme(mode: ThemeMode): void {
  const dark = resolveDark(mode);
  const root = document.documentElement;
  root.setAttribute("data-theme", dark ? "dark" : "light");
  root.style.colorScheme = dark ? "dark" : "light";
}

export function setThemeMode(mode: ThemeMode): void {
  try {
    if (mode === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, mode);
  } catch {
    // Sin localStorage la preferencia no persiste, pero se aplica igual.
  }
  applyTheme(mode);
  window.dispatchEvent(new Event(THEME_EVENT));
}

// Se ejecuta en <head> antes del primer pintado para evitar el parpadeo de tema.
export const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem("${THEME_KEY}");var d=m==="dark"||(m!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.setAttribute("data-theme",d?"dark":"light");r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
