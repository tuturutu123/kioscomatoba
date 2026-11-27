export function PlaceholderImage() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 400 400"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a855f7" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#ec4899" stopOpacity="0.08" />
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="#17152a" />
      <rect width="400" height="400" fill="url(#g)" />
      <circle cx="200" cy="172" r="58" fill="none" stroke="#a855f7" strokeOpacity="0.45" strokeWidth="3" />
      <path d="M168 172h64M200 140v64" stroke="#ec4899" strokeOpacity="0.5" strokeWidth="3" />
      <text
        x="200"
        y="290"
        textAnchor="middle"
        fill="#f8f7ff"
        fillOpacity="0.7"
        fontFamily="sans-serif"
        fontSize="26"
        fontWeight="800"
      >
        MATOBA
      </text>
    </svg>
  );
}
