/** Claves de estilo disponibles. Sin imports de servidor: seguro en componentes cliente. */
export const THEME_KEYS = [
  "default",
  "navidad",
  "ano_nuevo",
  "halloween",
  "san_valentin",
  "mundial",
  "dia_amigo",
  "primavera",
] as const;

export type ThemeKey = (typeof THEME_KEYS)[number];

/** Color del chrome del navegador para cada tema (compatible con `theme-color`). */
export const THEME_COLORS: Record<ThemeKey, string> = {
  default: "#0b0a14",
  navidad: "#0d1f16",
  ano_nuevo: "#0a0a0a",
  halloween: "#100b16",
  san_valentin: "#1a0b16",
  mundial: "#0a1430",
  dia_amigo: "#07152b",
  primavera: "#0c1b14",
};
