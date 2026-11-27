/** Leyenda obligatoria de la Ley N° 24.788 y su reglamentación. */
export const ALCOHOL_NOTICE =
  "Beber con moderación. Prohibida su venta a menores de 18 años.";

export function AlcoholNotice({ className = "" }: { className?: string }) {
  return (
    <p role="note" className={`muted-text text-[11px] font-semibold sm:text-xs ${className}`}>
      {ALCOHOL_NOTICE}
    </p>
  );
}
