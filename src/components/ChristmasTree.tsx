interface ChristmasTreeProps {
  className?: string;
}

export default function ChristmasTree({ className = '' }: ChristmasTreeProps) {
  return (
    <span className={`xmas-tree ${className}`.trim()} aria-hidden="true">
      <svg viewBox="0 0 120 156" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Soft snow ground */}
        <ellipse cx="60" cy="147" rx="46" ry="6" fill="rgba(255,255,255,0.22)" />

        {/* Trunk */}
        <rect x="52" y="122" width="16" height="22" rx="3" fill="#6b3e26" />
        <rect x="52" y="122" width="6" height="22" rx="2" fill="#542e1b" />

        {/* Tree Tier 4 (Bottom) */}
        <path
          d="M60 66L14 126C12.5 128 14 131 16.5 131H103.5C106 131 107.5 128 106 126L60 66Z"
          fill="#0a4734"
        />
        <path
          d="M17 125C29 121 44 127 60 123C76 119 91 127 103 125"
          stroke="#e2f1ff"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity="0.72"
        />

        {/* Tree Tier 3 */}
        <path
          d="M60 45L21 99C19.5 101 21 104 23.5 104H96.5C99 104 100.5 101 99 99L60 45Z"
          fill="#0d5740"
        />
        <path
          d="M24 98C35 95 48 100 60 97C72 94 85 100 96 98"
          stroke="#e2f1ff"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.75"
        />

        {/* Tree Tier 2 */}
        <path
          d="M60 28L29 74C27.5 76 29 79 31.5 79H88.5C91 79 92.5 76 91 74L60 28Z"
          fill="#11694d"
        />
        <path
          d="M32 73C42 70 50 75 60 72C70 69 79 74 88 73"
          stroke="#e2f1ff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.78"
        />

        {/* Tree Tier 1 (Top) */}
        <path
          d="M60 14L38 49C36.8 51 38.2 53.5 40.5 53.5H79.5C81.8 53.5 83.2 51 82 49L60 14Z"
          fill="#157a59"
        />

        {/* Golden Garland Ribbons */}
        <path
          d="M42 47C51 54 69 54 78 47"
          stroke="#fde68a"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M33 70C46 80 74 80 87 70"
          stroke="#fde68a"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M24 95C41 107 79 107 96 95"
          stroke="#fde68a"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M17 119C38 131 82 131 103 119"
          stroke="#fde68a"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Star Topper */}
        <circle className="xmas-tree__star-glow" cx="60" cy="12" r="10" fill="rgba(253, 230, 138, 0.35)" />
        <path
          className="xmas-tree__star"
          d="M60 2L62.8 8.4L69.8 9L64.5 13.6L66.1 20.5L60 16.8L53.9 20.5L55.5 13.6L50.2 9L57.2 8.4L60 2Z"
          fill="#fbbf24"
          stroke="#fef3c7"
          strokeWidth="0.9"
        />

        {/* Ornaments */}
        <circle className="xmas-tree__ornament xmas-tree__ornament--a" cx="53" cy="40" r="3.4" fill="#ef4444" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--b" cx="67" cy="45" r="3" fill="#bae6fd" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--c" cx="44" cy="64" r="3.6" fill="#fbbf24" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--a" cx="61" cy="62" r="3.5" fill="#ef4444" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--b" cx="76" cy="67" r="3.3" fill="#bae6fd" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--c" cx="35" cy="90" r="4" fill="#ef4444" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--a" cx="53" cy="86" r="3.6" fill="#fbbf24" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--b" cx="70" cy="89" r="3.8" fill="#ef4444" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--c" cx="85" cy="92" r="3.4" fill="#bae6fd" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--b" cx="28" cy="116" r="4.1" fill="#fbbf24" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--c" cx="46" cy="113" r="4" fill="#bae6fd" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--a" cx="63" cy="116" r="4.2" fill="#ef4444" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--b" cx="80" cy="112" r="3.8" fill="#fbbf24" />
        <circle className="xmas-tree__ornament xmas-tree__ornament--c" cx="94" cy="117" r="3.7" fill="#ef4444" />

        {/* Gift Boxes Under Tree */}
        <rect x="24" y="132" width="18" height="14" rx="2" fill="#c4161c" />
        <rect x="31.5" y="132" width="3" height="14" fill="#fde68a" />
        <rect x="24" y="137.5" width="18" height="3" fill="#fde68a" />

        <rect x="76" y="134" width="16" height="12" rx="2" fill="#1d4ed8" />
        <rect x="82.5" y="134" width="3" height="12" fill="#fde68a" />
        <rect x="76" y="138.5" width="16" height="2.8" fill="#fde68a" />
      </svg>
    </span>
  );
}
