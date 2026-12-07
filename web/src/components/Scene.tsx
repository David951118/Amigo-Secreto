/** Paisaje nocturno de diciembre: el volcán, la colcha de retazos, el pueblo encendido y los faroles. */

const STARS: [number, number, number][] = [
  [60, 60, 1.4], [150, 130, 1], [230, 45, 1.6], [320, 150, 1.1], [410, 80, 1.3], [470, 190, 0.9],
  [560, 40, 1.5], [680, 120, 1], [760, 55, 1.2], [850, 160, 1], [930, 70, 1.6], [1010, 140, 1.1],
  [1090, 50, 1.3], [1150, 180, 1], [120, 220, 0.9], [990, 230, 0.9], [640, 200, 0.8], [280, 250, 0.8],
];

const BULBS = ['#e04a3a', '#f2b632', '#2bb3a3', '#e0458b', '#f08a24', '#7ac74f'];

const LANTERNS = [70, 180, 290, 400, 510, 620, 730, 840, 950, 1060, 1150];

export function Scene() {
  return (
    <>
    <svg
      className="scene"
      viewBox="0 0 1200 520"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1730" />
          <stop offset="0.6" stopColor="#1b3157" />
          <stop offset="1" stopColor="#3b4f7a" />
        </linearGradient>
        <radialGradient id="glow" cx="0.5" cy="1" r="0.6">
          <stop offset="0" stopColor="#f2b632" stopOpacity="0.35" />
          <stop offset="1" stopColor="#f2b632" stopOpacity="0" />
        </radialGradient>
        <clipPath id="hill">
          <path d="M0 400 Q200 330 430 372 T820 356 T1200 384 V520 H0Z" />
        </clipPath>
      </defs>

      <rect width="1200" height="520" fill="url(#sky)" />
      <rect y="220" width="1200" height="300" fill="url(#glow)" />

      {STARS.map(([x, y, r], i) => (
        <circle key={i} className={`star star-${i % 3}`} cx={x} cy={y} r={r} fill="#fff7dc" />
      ))}
      <circle cx="1040" cy="96" r="30" fill="#fff3c9" />
      <circle cx="1052" cy="88" r="27" fill="#12233f" opacity="0.92" />

      {/* Volcán con su fumarola */}
      <path
        className="smoke"
        d="M592 150 q-22 -26 -4 -48 q-18 -24 8 -42 q22 -12 34 6 q22 4 16 28 q16 20 -6 34 q-4 20 -24 22z"
        fill="#c9d3e6"
        opacity="0.12"
      />
      <path
        d="M250 420 L470 215 Q520 170 560 165 L580 172 L612 160 L640 170 Q690 180 740 228 L980 420Z"
        fill="#16284a"
      />
      <path d="M560 165 L580 172 L612 160 L640 170 Q624 196 600 186 Q578 198 560 165Z" fill="#22386a" />

      {/* Cerros lejanos */}
      <path d="M0 360 Q120 290 260 340 T520 330 T800 318 T1040 334 T1200 310 V520 H0Z" fill="#12284a" />
      <path d="M0 384 Q160 330 330 366 T660 352 T960 362 T1200 344 V520 H0Z" fill="#103a3c" />

      {/* Colcha de retazos */}
      <g clipPath="url(#hill)">
        <rect y="320" width="1200" height="200" fill="#14503f" />
        <path d="M0 340 L190 330 L150 440 L0 450Z" fill="#1c6a4a" />
        <path d="M190 330 L380 350 L350 450 L150 440Z" fill="#2b7a44" />
        <path d="M380 350 L560 342 L590 440 L350 450Z" fill="#8a8a2e" opacity="0.75" />
        <path d="M560 342 L760 336 L770 430 L590 440Z" fill="#1f6b52" />
        <path d="M760 336 L940 350 L990 440 L770 430Z" fill="#3a8a4a" />
        <path d="M940 350 L1200 340 L1200 450 L990 440Z" fill="#17594a" />
        <path d="M0 450 L350 450 L590 440 L990 440 L1200 450 V520 H0Z" fill="#0f3d33" />
        <g stroke="#0c3229" strokeWidth="3" fill="none" opacity="0.7">
          <path d="M190 330 L150 440 M380 350 L350 450 M560 342 L590 440 M760 336 L770 430 M940 350 L990 440" />
        </g>
      </g>

      {/* Pueblo */}
      <g>
        <g fill="#0a1c2c">
          <rect x="520" y="372" width="44" height="60" />
          <path d="M516 372 L542 344 L568 372Z" />
          <rect x="566" y="392" width="70" height="40" />
          <path d="M562 392 L601 366 L640 392Z" />
          <rect x="636" y="372" width="44" height="60" />
          <path d="M632 372 L658 344 L684 372Z" />
          <rect x="540" y="330" width="4" height="16" />
          <rect x="535" y="335" width="14" height="4" />
          <rect x="656" y="330" width="4" height="16" />
          <rect x="651" y="335" width="14" height="4" />
          <rect x="420" y="404" width="60" height="30" />
          <path d="M414 404 L450 384 L486 404Z" />
          <rect x="720" y="400" width="66" height="34" />
          <path d="M714 400 L753 380 L792 400Z" />
          <rect x="330" y="412" width="50" height="24" />
          <path d="M325 412 L355 396 L385 412Z" />
          <rect x="826" y="410" width="54" height="26" />
          <path d="M820 410 L853 394 L886 410Z" />
        </g>
        <g fill="#f7c948" className="windows">
          <rect x="536" y="388" width="10" height="14" rx="5" />
          <rect x="652" y="388" width="10" height="14" rx="5" />
          <rect x="592" y="402" width="16" height="30" rx="8" />
          <rect x="434" y="414" width="9" height="10" />
          <rect x="458" y="414" width="9" height="10" />
          <rect x="736" y="410" width="9" height="10" />
          <rect x="762" y="410" width="9" height="10" />
          <rect x="344" y="420" width="8" height="9" />
          <rect x="842" y="418" width="8" height="9" />
          <rect x="862" y="418" width="8" height="9" />
        </g>
      </g>

      {/* Faroles de la noche de las velitas */}
      <g>
        {LANTERNS.map((x, i) => (
          <g key={x} transform={`translate(${x} ${478 + (i % 2) * 8})`}>
            <circle className={`flame star-${i % 3}`} r="16" fill="#f7c948" opacity="0.18" />
            <rect x="-7" y="-9" width="14" height="18" rx="2" fill={BULBS[i % BULBS.length]} opacity="0.9" />
            <rect x="-3" y="-4" width="6" height="9" rx="3" fill="#fff3c9" />
          </g>
        ))}
      </g>

    </svg>
    <svg className="garland" viewBox="0 0 1200 64" aria-hidden="true" focusable="false">
      <path d="M0 18 Q150 78 300 26 T600 26 T900 26 T1200 18" fill="none" stroke="#0a1426" strokeWidth="2.5" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 40 + i * 75;
        const t = ((x % 300) / 300) * Math.PI;
        const y = 22 + Math.sin(t) * 27;
        return (
          <circle
            key={i}
            className={`bulb star-${i % 3}`}
            cx={x}
            cy={y + 7}
            r="6.5"
            fill={BULBS[i % BULBS.length]}
          />
        );
      })}
    </svg>
    </>
  );
}
