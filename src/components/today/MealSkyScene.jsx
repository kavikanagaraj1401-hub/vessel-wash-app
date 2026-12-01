import React from 'react';

/**
 * Full-container pure SVG + CSS animated Day (Lunch) and Night (Dinner) sky scene
 * for the Meal Attendance container:
 * - Day: Soft warm glowing yellow sun in the upper-left, fluffy upper-right clouds,
 *   and layered bottom horizon clouds drifting seamlessly.
 * - Night: Luminous cratered moon with soft halo in the upper-left, twinkling stars
 *   across the upper-right sky, and layered slate-blue clouds drifting along the bottom.
 * Uses pure flat/solid vector layers (no CSS gradients on the card, no static images)
 * and respects `prefers-reduced-motion`.
 */
export function MealSkyScene({ selectedMeal = 'lunch', isDark = false }) {
  const isLunch = selectedMeal === 'lunch';

  return (
    <div
      className="absolute inset-0 pointer-events-none overflow-hidden rounded-[20px] select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 600 220"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        {isLunch ? (
          <>
            {/* Upper-Left Warm Glowing Sun with Subtle Halo Pulse & Float */}
            <circle
              cx="66"
              cy="42"
              r="76"
              fill={isDark ? '#EAB308' : '#FDE68A'}
              opacity={isDark ? '0.12' : '0.42'}
              className="sky-sun-pulse"
            />
            <circle
              cx="66"
              cy="42"
              r="54"
              fill={isDark ? '#FACC15' : '#FDE047'}
              opacity={isDark ? '0.18' : '0.52'}
              className="sky-sun-pulse"
            />
            <circle
              cx="66"
              cy="42"
              r="36"
              fill={isDark ? '#F5C443' : '#FACC15'}
              opacity={isDark ? '0.28' : '0.82'}
              className="sky-sun-float"
            />

            {/* Soft Drifting Cloud in Upper-Right Sky */}
            <g className="sky-cloud-slow" opacity={isDark ? '0.16' : '0.68'}>
              <circle cx="448" cy="40" r="19" fill={isDark ? '#BAE6FD' : '#FFFFFF'} />
              <circle cx="476" cy="34" r="26" fill={isDark ? '#E0F2FE' : '#FFFFFF'} />
              <circle cx="508" cy="41" r="20" fill={isDark ? '#BAE6FD' : '#FFFFFF'} />
              <rect x="430" y="38" width="96" height="22" rx="11" fill={isDark ? '#BAE6FD' : '#FFFFFF'} />
            </g>

            {/* Distant Subtle Horizon Cloud Layer */}
            <g className="sky-cloud-slow" opacity={isDark ? '0.14' : '0.55'}>
              <circle cx="92" cy="186" r="36" fill={isDark ? '#93C5FD' : '#EBF5FF'} />
              <circle cx="144" cy="176" r="46" fill={isDark ? '#BAE6FD' : '#F4F9FF'} />
              <circle cx="204" cy="184" r="38" fill={isDark ? '#93C5FD' : '#EBF5FF'} />
              <circle cx="264" cy="192" r="30" fill={isDark ? '#93C5FD' : '#EBF5FF'} />
              <circle cx="468" cy="184" r="36" fill={isDark ? '#93C5FD' : '#EBF5FF'} />
              <circle cx="524" cy="176" r="44" fill={isDark ? '#BAE6FD' : '#F4F9FF'} />
              <circle cx="576" cy="186" r="34" fill={isDark ? '#93C5FD' : '#EBF5FF'} />
            </g>

            {/* Foreground Fluffy White/Soft-Blue Clouds Along Bottom Horizon */}
            <g className="sky-cloud-drift" opacity={isDark ? '0.18' : '0.82'}>
              <circle cx="28" cy="204" r="38" fill={isDark ? '#CBD5E1' : '#FFFFFF'} />
              <circle cx="78" cy="192" r="48" fill={isDark ? '#E2E8F0' : '#FFFFFF'} />
              <circle cx="136" cy="200" r="40" fill={isDark ? '#CBD5E1' : '#F7FBFF'} />
              <circle cx="192" cy="210" r="32" fill={isDark ? '#CBD5E1' : '#FFFFFF'} />
              <circle cx="348" cy="206" r="34" fill={isDark ? '#CBD5E1' : '#F7FBFF'} />
              <circle cx="404" cy="194" r="46" fill={isDark ? '#E2E8F0' : '#FFFFFF'} />
              <circle cx="466" cy="198" r="40" fill={isDark ? '#CBD5E1' : '#FFFFFF'} />
              <circle cx="526" cy="192" r="44" fill={isDark ? '#E2E8F0' : '#FFFFFF'} />
              <circle cx="582" cy="204" r="34" fill={isDark ? '#CBD5E1' : '#F7FBFF'} />
              <rect x="-40" y="198" width="680" height="32" fill={isDark ? '#CBD5E1' : '#FFFFFF'} />
            </g>
          </>
        ) : (
          <>
            {/* Upper-Left Cratered Luminous Moon with Soft Ambient Glow */}
            <circle
              cx="66"
              cy="44"
              r="72"
              fill="#CBD5E1"
              opacity={isDark ? '0.09' : '0.14'}
              className="sky-moon-glow"
            />
            <circle
              cx="66"
              cy="44"
              r="50"
              fill="#E2E8F0"
              opacity={isDark ? '0.14' : '0.20'}
              className="sky-moon-glow"
            />
            <g className="sky-sun-float" opacity={isDark ? '0.32' : '0.38'}>
              <circle cx="66" cy="44" r="34" fill="#E9EEF5" />
              {/* Subtle Moon Craters */}
              <circle cx="53" cy="34" r="5.5" fill="#94A3B8" opacity="0.65" />
              <circle cx="77" cy="52" r="6.8" fill="#94A3B8" opacity="0.55" />
              <circle cx="79" cy="31" r="3.2" fill="#94A3B8" opacity="0.6" />
              <circle cx="51" cy="54" r="3.4" fill="#94A3B8" opacity="0.5" />
              <circle cx="65" cy="61" r="2.3" fill="#94A3B8" opacity="0.48" />
              <circle cx="68" cy="42" r="2.0" fill="#94A3B8" opacity="0.4" />
            </g>

            {/* Staggered Twinkling Stars Scattered Across Upper-Right Sky */}
            <circle cx="210" cy="28" r="1.8" fill="#F8FAFC" className="sky-star-1" />
            <circle cx="272" cy="46" r="1.4" fill="#CBD5E1" className="sky-star-2" />
            <circle cx="326" cy="24" r="2.1" fill="#F8FAFC" className="sky-star-3" />
            <circle cx="388" cy="42" r="1.5" fill="#E2E8F0" className="sky-star-1" />
            <circle cx="436" cy="20" r="2.2" fill="#FFFFFF" className="sky-star-2" />
            <circle cx="478" cy="50" r="1.6" fill="#CBD5E1" className="sky-star-3" />
            <circle cx="516" cy="28" r="2.0" fill="#F8FAFC" className="sky-star-1" />
            <circle cx="556" cy="44" r="1.5" fill="#E2E8F0" className="sky-star-2" />
            <circle cx="574" cy="18" r="1.8" fill="#FFFFFF" className="sky-star-3" />

            {/* Crisp Subtle Four-Point Sparkle Stars in Upper-Right */}
            <path
              d="M462 30 L463.5 34.5 L468 36 L463.5 37.5 L462 42 L460.5 37.5 L456 36 L460.5 34.5 Z"
              fill="#F8FAFC"
              className="sky-star-2"
            />
            <path
              d="M538 56 L539.2 59.8 L543 61 L539.2 62.2 L538 66 L536.8 62.2 L533 61 L536.8 59.8 Z"
              fill="#E2E8F0"
              className="sky-star-1"
            />

            {/* Distant Layered Soft Slate-Blue Horizon Clouds */}
            <g className="sky-cloud-slow" opacity={isDark ? '0.18' : '0.30'}>
              <circle cx="90" cy="188" r="36" fill="#647D9E" />
              <circle cx="144" cy="178" r="46" fill="#7A94B5" />
              <circle cx="204" cy="186" r="38" fill="#647D9E" />
              <circle cx="426" cy="186" r="38" fill="#647D9E" />
              <circle cx="486" cy="176" r="46" fill="#7A94B5" />
              <circle cx="546" cy="186" r="36" fill="#647D9E" />
            </g>

            {/* Foreground Soft Slate-Blue Mist Clouds Along Bottom Horizon */}
            <g className="sky-cloud-drift" opacity={isDark ? '0.26' : '0.42'}>
              <circle cx="32" cy="204" r="38" fill="#94ADC9" />
              <circle cx="84" cy="194" r="46" fill="#A8BFD8" />
              <circle cx="144" cy="202" r="38" fill="#94ADC9" />
              <circle cx="208" cy="210" r="30" fill="#829AB8" />
              <circle cx="336" cy="206" r="34" fill="#829AB8" />
              <circle cx="394" cy="194" r="46" fill="#A8BFD8" />
              <circle cx="456" cy="198" r="38" fill="#94ADC9" />
              <circle cx="518" cy="192" r="44" fill="#A8BFD8" />
              <circle cx="574" cy="204" r="34" fill="#94ADC9" />
              <rect x="-40" y="198" width="680" height="32" fill="#94ADC9" />
            </g>
          </>
        )}
      </svg>
    </div>
  );
}
