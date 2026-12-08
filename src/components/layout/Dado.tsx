// Un d20 dibujado a mano para las páginas de error: el número que sale es el chiste.
export function Dado({ cara, className }: { cara: string; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="dado-luz" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e3ccff" />
          <stop offset="1" stopColor="#7a3fd1" />
        </linearGradient>
      </defs>
      <path d="M60 4 108 32v56L60 116 12 88V32Z" fill="#3a1f66" />
      <path d="M60 4 108 32 60 30 12 32Z" fill="#b57bff" />
      <path d="M12 32 60 30 30 84 12 88Z" fill="#7a3fd1" />
      <path d="M108 32 60 30 90 84 108 88Z" fill="#5a2aa6" />
      <path d="M60 30 90 84H30Z" fill="url(#dado-luz)" />
      <path d="M30 84h60l18 4-48 28-48-28Z" fill="#2a1450" />
      <path
        d="M60 4 108 32v56L60 116 12 88V32Z M60 30 90 84H30Z M60 4v26 M12 32l48-2 48 2 M12 88l18-4 M108 88l-18-4 M30 84l30 32 30-32"
        fill="none"
        stroke="#0d0b14"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <text
        x="60"
        y="72"
        textAnchor="middle"
        fontFamily="var(--f-titular)"
        fontWeight="800"
        fontSize="22"
        fill="#0d0b14"
      >
        {cara}
      </text>
    </svg>
  );
}
