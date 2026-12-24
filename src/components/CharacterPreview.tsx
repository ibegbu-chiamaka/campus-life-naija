import type { Character } from '../game/data';

/** Live SVG preview that visibly reflects skin, hair and outfit choices. */
export default function CharacterPreview({ c, size = 190, bagColour = '#273469' }: { c: Character; size?: number; bagColour?: string }) {
  const female = c.gender === 'Female';
  return (
    <svg width={size} height={size * 1.25} viewBox="0 0 160 200" role="img"
      aria-label="Character preview" className="char-preview">
      <ellipse cx="80" cy="188" rx="42" ry="9" fill="rgba(0,0,0,0.18)" />
      {/* long hair behind body */}
      {(c.hairStyle === 'Braids' || c.hairStyle === 'Dreadlocks') &&
        [-26, -13, 0, 13, 26].map((dx) => (
          <rect key={dx} x={80 + dx - 5} y="34" width="10" height="72" rx="5" fill={c.hairColour} />
        ))}
      {c.hairStyle === 'Afro' && <circle cx="80" cy="46" r="37" fill={c.hairColour} />}
      {/* legs / skirt */}
      {female ? (
        <>
          <polygon points="58,118 102,118 112,158 48,158" fill={c.bottomColour} />
          <rect x="64" y="156" width="11" height="24" rx="5" fill={c.skin} />
          <rect x="85" y="156" width="11" height="24" rx="5" fill={c.skin} />
        </>
      ) : (
        <>
          <rect x="60" y="116" width="17" height="64" rx="7" fill={c.bottomColour} />
          <rect x="83" y="116" width="17" height="64" rx="7" fill={c.bottomColour} />
        </>
      )}
      {/* shoes */}
      <rect x="56" y="178" width="24" height="10" rx="5" fill={c.shoeColour} stroke="rgba(0,0,0,0.15)" />
      <rect x="80" y="178" width="24" height="10" rx="5" fill={c.shoeColour} stroke="rgba(0,0,0,0.15)" />
      {/* torso + arms */}
      <rect x="38" y="82" width="15" height="46" rx="7" fill={c.topColour} />
      <rect x="107" y="82" width="15" height="46" rx="7" fill={c.topColour} />
      <circle cx="45" cy="132" r="8" fill={c.skin} />
      <circle cx="115" cy="132" r="8" fill={c.skin} />
      <rect x="52" y="78" width="56" height="48" rx="14" fill={c.topColour} />
      <line x1="56" y1="80" x2="104" y2="122" stroke={bagColour} strokeWidth="7" strokeLinecap="round" />
      <rect x="96" y="112" width="22" height="18" rx="4" fill={bagColour} />
      {/* head */}
      <circle cx="80" cy="52" r="27" fill={c.skin} />
      {/* hair on top */}
      {(c.hairStyle === 'Low cut' || c.hairStyle === 'Waves' || c.hairStyle === 'Bun' ||
        c.hairStyle === 'Braids' || c.hairStyle === 'Dreadlocks' || c.hairStyle === 'Twists') && (
        <ellipse cx="80" cy="36" rx="28" ry="16" fill={c.hairColour} />
      )}
      {c.hairStyle === 'Bun' && <circle cx="80" cy="18" r="13" fill={c.hairColour} />}
      {c.hairStyle === 'Twists' &&
        [-22, -11, 0, 11, 22].map((dx) => (
          <circle key={dx} cx={80 + dx} cy="28" r="9" fill={c.hairColour} />
        ))}
      {c.hairStyle === 'Waves' && (
        <path d="M56 40 Q68 30 80 40 T104 40" stroke="rgba(255,255,255,0.35)" strokeWidth="3" fill="none" />
      )}
      {/* face */}
      <circle cx="70" cy="54" r="3" fill="#1a120b" />
      <circle cx="90" cy="54" r="3" fill="#1a120b" />
      <path d="M71 66 Q80 73 89 66" stroke="#1a120b" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="61" cy="63" r="4.5" fill="rgba(228,87,46,0.35)" />
      <circle cx="99" cy="63" r="4.5" fill="rgba(228,87,46,0.35)" />
    </svg>
  );
}
