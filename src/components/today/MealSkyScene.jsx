import React from 'react';

/**
 * Pure CSS + SVG animated Day (Lunch, 22°C sky-sun-clouds reference) and
 * Night (Dinner, 18°C moon-stars-clouds reference) scene elements.
 * Uses flat/solid vector shapes (zero CSS gradients, zero static images)
 * with subtle motion that respects `prefers-reduced-motion`.
 */
export function MealSkyScene({ selectedMeal = 'lunch', isDark = false, variant = 'backdrop' }) {
  const isLunch = selectedMeal === 'lunch';

  if (variant === 'badge') {
    return (
      <div
        className={`relative w-24 h-12 rounded-xl overflow-hidden border transition-colors duration-300 select-none ${
          isLunch
            ? isDark
              ? 'bg-[#264166] border-[#4B70A3]/60 shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]'
              : 'bg-[#CBE3FA] border-[#A6CBEF] shadow-[0_2px_6px_rgba(59,130,246,0.10)]'
            : isDark
            ? 'bg-[#172236] border-[#33496E]/70 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]'
            : 'bg-[#364966] border-[#52698A]/60 shadow-[0_2px_6px_rgba(15,23,42,0.12)]'
        }`}
        aria-label={isLunch ? 'Animated Day Scene' : 'Animated Night Scene'}
      >
        <svg viewBox="0 0 120 60" className="w-full h-full block" aria-hidden="true">
          {isLunch ? (
            <>
              {/* Soft Matte Sun Halo & Disc (Column 1, Row 3 style) */}
              <circle
                cx="26"
                cy="18"
                r="22"
                fill={isDark ? '#F5D061' : '#FDE68A'}
                opacity="0.28"
                className="sky-sun-pulse"
              />
              <circle
                cx="26"
                cy="18"
                r="15"
                fill={isDark ? '#F2C94C' : '#FCD34D'}
                className="sky-sun-float"
              />

              {/* Subtle Upper Background Cloud */}
              <g className="sky-cloud-slow" opacity={isDark ? '0.28' : '0.45'}>
                <circle cx="88" cy="14" r="9" fill="#FFFFFF" />
                <circle cx="100" cy="15" r="7" fill="#FFFFFF" />
                <circle cx="78" cy="16" r="6" fill="#FFFFFF" />
                <rect x="74" y="14" width="32" height="10" rx="5" fill="#FFFFFF" />
              </g>

              {/* Soft Layered Fluffy Clouds Drifting Along Bottom */}
              <g className="sky-cloud-drift">
                <circle cx="22" cy="48" r="14" fill="#EAF4FE" />
                <circle cx="38" cy="44" r="17" fill="#F4F9FF" />
                <circle cx="56" cy="49" r="13" fill="#EAF4FE" />
                <circle cx="75" cy="52" r="11" fill="#E3F0FD" />
                <rect x="-10" y="47" width="140" height="20" fill="#EDF5FE" />
              </g>
            </>
          ) : (
            <>
              {/* Matte Moon with Delicate Craters (Column 1, Row 2 style) */}
              <circle
                cx="24"
                cy="20"
                r="23"
                fill="#E2E8F0"
                opacity="0.16"
                className="sky-moon-glow"
              />
              <g className="sky-sun-float">
                <circle cx="24" cy="20" r="16" fill="#E2E8F0" />
                {/* Soft Moon Crater Details */}
                <circle cx="19" cy="15" r="2.6" fill="#CBD5E1" />
                <circle cx="28" cy="24" r="3.2" fill="#CBD5E1" opacity="0.85" />
                <circle cx="29" cy="14" r="1.4" fill="#CBD5E1" />
                <circle cx="16" cy="24" r="1.6" fill="#CBD5E1" opacity="0.75" />
                <circle cx="23" cy="28" r="1.1" fill="#CBD5E1" opacity="0.7" />
              </g>

              {/* Twinkling Stars in Night Sky */}
              <circle cx="62" cy="16" r="1.2" fill="#F8FAFC" className="sky-star-1" />
              <circle cx="76" cy="11" r="1.5" fill="#F1F5F9" className="sky-star-2" />
              <circle cx="92" cy="20" r="1.1" fill="#E2E8F0" className="sky-star-3" />
              <circle cx="105" cy="12" r="1.4" fill="#F8FAFC" className="sky-star-1" />
              <circle cx="84" cy="29" r="1.0" fill="#CBD5E1" className="sky-star-2" />
              <circle cx="54" cy="27" r="0.9" fill="#E2E8F0" className="sky-star-3" />

              {/* Soft Evening Mist Clouds Drifting */}
              <g className="sky-cloud-slow" opacity="0.34">
                <circle cx="26" cy="52" r="15" fill="#CBD5E1" />
                <circle cx="48" cy="49" r="16" fill="#CBD5E1" />
                <circle cx="74" cy="50" r="14" fill="#94A3B8" />
                <circle cx="98" cy="46" r="18" fill="#CBD5E1" />
                <rect x="-10" y="49" width="140" height="18" fill="#CBD5E1" />
              </g>
            </>
          )}
        </svg>
      </div>
    );
  }

  // Full Subtle Scene Backdrop inside the Meal Attendance ("3. WHO ATE?") Box
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-[20px] select-none" aria-hidden="true">
      <svg
        viewBox="0 0 600 220"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        {isLunch ? (
          <>
            {/* Gentle Glowing Pastel Sun at Top-Right */}
            <circle
              cx="535"
              cy="38"
              r="52"
              fill={isDark ? '#EAB308' : '#FDE68A'}
              opacity={isDark ? '0.10' : '0.32'}
              className="sky-sun-pulse"
            />
            <circle
              cx="535"
              cy="38"
              r="34"
              fill={isDark ? '#FACC15' : '#FCD34D'}
              opacity={isDark ? '0.16' : '0.45'}
              className="sky-sun-float"
            />

            {/* Drifting Soft Clouds */}
            <g className="sky-cloud-slow" opacity={isDark ? '0.12' : '0.55'}>
              <circle cx="95" cy="44" r="18" fill={isDark ? '#93C5FD' : '#FFFFFF'} />
              <circle cx="122" cy="39" r="24" fill={isDark ? '#93C5FD' : '#FFFFFF'} />
              <circle cx="152" cy="45" r="17" fill={isDark ? '#93C5FD' : '#FFFFFF'} />
              <rect x="77" y="42" width="92" height="20" rx="10" fill={isDark ? '#93C5FD' : '#FFFFFF'} />
            </g>

            <g className="sky-cloud-drift" opacity={isDark ? '0.10' : '0.62'}>
              <circle cx="380" cy="198" r="32" fill={isDark ? '#60A5FA' : '#FFFFFF'} />
              <circle cx="426" cy="188" r="42" fill={isDark ? '#93C5FD' : '#FFFFFF'} />
              <circle cx="478" cy="196" r="35" fill={isDark ? '#60A5FA' : '#FFFFFF'} />
              <circle cx="532" cy="202" r="28" fill={isDark ? '#93C5FD' : '#FFFFFF'} />
            </g>
          </>
        ) : (
          <>
            {/* Matte Textured Moon at Top-Right */}
            <circle
              cx="536"
              cy="38"
              r="48"
              fill="#CBD5E1"
              opacity={isDark ? '0.10' : '0.22'}
              className="sky-moon-glow"
            />
            <g className="sky-sun-float" opacity={isDark ? '0.28' : '0.48'}>
              <circle cx="536" cy="38" r="28" fill="#E2E8F0" />
              <circle cx="527" cy="30" r="4.5" fill="#94A3B8" opacity="0.55" />
              <circle cx="543" cy="44" r="5.5" fill="#94A3B8" opacity="0.45" />
              <circle cx="545" cy="28" r="2.6" fill="#94A3B8" opacity="0.5" />
              <circle cx="524" cy="44" r="2.8" fill="#94A3B8" opacity="0.4" />
            </g>

            {/* Subtle Twinkling Night Stars */}
            <circle cx="88" cy="34" r="1.8" fill={isDark ? '#E2E8F0' : '#64748B'} className="sky-star-1" />
            <circle cx="172" cy="22" r="2.1" fill={isDark ? '#F8FAFC' : '#475569'} className="sky-star-2" />
            <circle cx="268" cy="42" r="1.5" fill={isDark ? '#CBD5E1' : '#64748B'} className="sky-star-3" />
            <circle cx="352" cy="24" r="2.0" fill={isDark ? '#E2E8F0' : '#475569'} className="sky-star-1" />
            <circle cx="436" cy="36" r="1.6" fill={isDark ? '#F1F5F9' : '#64748B'} className="sky-star-2" />
            <circle cx="478" cy="18" r="1.9" fill={isDark ? '#E2E8F0' : '#475569'} className="sky-star-3" />

            {/* Soft Evening Mist Clouds Drifting Along Bottom */}
            <g className="sky-cloud-slow" opacity={isDark ? '0.12' : '0.38'}>
              <circle cx="80" cy="204" r="30" fill={isDark ? '#94A3B8' : '#CBD5E1'} />
              <circle cx="132" cy="196" r="38" fill={isDark ? '#94A3B8' : '#E2E8F0'} />
              <circle cx="188" cy="204" r="30" fill={isDark ? '#94A3B8' : '#CBD5E1'} />
            </g>
            <g className="sky-cloud-drift" opacity={isDark ? '0.10' : '0.32'}>
              <circle cx="410" cy="202" r="32" fill={isDark ? '#94A3B8' : '#CBD5E1'} />
              <circle cx="464" cy="194" r="40" fill={isDark ? '#CBD5E1' : '#E2E8F0'} />
              <circle cx="524" cy="202" r="30" fill={isDark ? '#94A3B8' : '#CBD5E1'} />
            </g>
          </>
        )}
      </svg>
    </div>
  );
}
