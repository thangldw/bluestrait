// Pip, the wingman: a round little bird pilot in a flight helmet and goggles. Pure SVG, no assets.
export function Pip({ mood = "happy", className = "" }) {
  const worried = mood === "worried";
  return (
    <svg className={`pip ${className}`} viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="58" rx="17" ry="3" fill="rgba(0,0,0,.25)" />
      <circle cx="32" cy="35" r="21" fill="#ffd166" />
      <ellipse cx="32" cy="43" rx="13" ry="10" fill="#fff3c4" />
      <path d="M11 30 Q32 6 53 30 Q53 22 47 17 Q32 8 17 17 Q11 22 11 30Z" fill="#38e1ff" />
      <path d="M13 29 Q32 20 51 29" stroke="#0b6f86" strokeWidth="2" fill="none" />
      <rect x="15" y="27" width="34" height="11" rx="5.5" fill="#26323f" />
      <circle cx="24" cy="32.5" r="5" fill={worried ? "#ffe0e0" : "#e8fbff"} />
      <circle cx="40" cy="32.5" r="5" fill={worried ? "#ffe0e0" : "#e8fbff"} />
      <circle cx={worried ? 24 : 25} cy="33" r="2.2" fill="#1c2430" />
      <circle cx={worried ? 40 : 41} cy="33" r="2.2" fill="#1c2430" />
      <circle cx="25.8" cy="31.8" r=".8" fill="#fff" />
      <circle cx="41.8" cy="31.8" r=".8" fill="#fff" />
      <path d={worried ? "M28 45 L32 42 L36 45 Z" : "M28 42 L32 46 L36 42 Z"} fill="#ff8a3d" />
      <circle cx="18" cy="42" r="3" fill="#ff9ab0" opacity=".7" />
      <circle cx="46" cy="42" r="3" fill="#ff9ab0" opacity=".7" />
      <path d="M11 40 Q4 44 8 50 Q12 46 14 44Z" fill="#f2b632" />
      <path d="M53 40 Q60 44 56 50 Q52 46 50 44Z" fill="#f2b632" />
    </svg>
  );
}
