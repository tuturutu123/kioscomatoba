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
  navidad: "#08150f",
  ano_nuevo: "#080808",
  halloween: "#0d0812",
  san_valentin: "#160912",
  mundial: "#060d20",
  dia_amigo: "#061225",
  primavera: "#08170f",
};
