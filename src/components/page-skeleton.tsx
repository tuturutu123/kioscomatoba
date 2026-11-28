export function PageSkeleton({ variant = "grid" }: { variant?: "home" | "grid" | "combos" }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10" aria-busy="true" aria-label="Cargando contenido">
      <div className="skeleton mb-3 h-9 w-2/3 max-w-sm rounded-xl" />
      <div className="skeleton mb-8 h-4 w-1/2 max-w-xs rounded-lg" />
      {variant === "home" && (
        <div className="mb-10 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton h-24 rounded-2xl" />
          ))}
        </div>
      )}
      {variant === "combos" ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="skeleton h-36 rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <div className="skeleton mb-6 h-14 rounded-2xl" />
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="skeleton aspect-[4/3] rounded-2xl" />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
