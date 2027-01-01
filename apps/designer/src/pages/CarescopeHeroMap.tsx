type FacilityKind = "hospital" | "clinic" | "emergency" | "urgent" | "pharmacy";

type Facility = {
  id: string;
  kind: FacilityKind;
  x: number;
  y: number;
};

const FACILITY_META: Record<
  FacilityKind,
  { label: string; color: string }
> = {
  hospital: { label: "Hospitals", color: "#6d4dff" },
  clinic: { label: "Clinics", color: "#1f8a7a" },
  emergency: { label: "Emergency rooms", color: "#d4524a" },
  urgent: { label: "Urgent care", color: "#c98412" },
  pharmacy: { label: "Pharmacies", color: "#2f7d4a" },
};

const FACILITIES: Facility[] = [
  { id: "sea-h", kind: "hospital", x: 92, y: 58 },
  { id: "chi-h", kind: "hospital", x: 608, y: 228 },
  { id: "hou-h", kind: "hospital", x: 468, y: 448 },
  { id: "atl-h", kind: "hospital", x: 698, y: 378 },
  { id: "nyc-h", kind: "hospital", x: 848, y: 198 },
  { id: "anc-h", kind: "hospital", x: 95, y: 545 },
  { id: "pdx-c", kind: "clinic", x: 78, y: 98 },
  { id: "den-c", kind: "clinic", x: 278, y: 248 },
  { id: "mia-c", kind: "clinic", x: 778, y: 528 },
  { id: "msp-c", kind: "clinic", x: 498, y: 158 },
  { id: "hnl-c", kind: "clinic", x: 300, y: 560 },
  { id: "lax-e", kind: "emergency", x: 78, y: 318 },
  { id: "dfw-e", kind: "emergency", x: 438, y: 398 },
  { id: "bos-e", kind: "emergency", x: 888, y: 168 },
  { id: "phx-e", kind: "emergency", x: 158, y: 358 },
  { id: "sfo-u", kind: "urgent", x: 48, y: 228 },
  { id: "mci-u", kind: "urgent", x: 492, y: 282 },
  { id: "dtw-u", kind: "urgent", x: 678, y: 208 },
  { id: "bna-u", kind: "urgent", x: 638, y: 332 },
  { id: "slc-p", kind: "pharmacy", x: 188, y: 228 },
  { id: "phl-p", kind: "pharmacy", x: 822, y: 228 },
  { id: "clt-p", kind: "pharmacy", x: 742, y: 348 },
  { id: "smf-p", kind: "pharmacy", x: 72, y: 198 },
];

const USER = { x: 448, y: 318 };
const CARESCOPE = { x: 528, y: 248 };

function curve(from: { x: number; y: number }, to: { x: number; y: number }) {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2 - Math.min(48, Math.abs(to.x - from.x) * 0.12);
  return `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;
}

function FacilityMark({ facility }: { facility: Facility }) {
  const color = FACILITY_META[facility.kind].color;
  const { x, y } = facility;

  if (facility.kind === "emergency") {
    return (
      <polygon
        points={`${x},${y - 7.5} ${x + 7.5},${y} ${x},${y + 7.5} ${x - 7.5},${y}`}
        fill={color}
        stroke="#fff"
        strokeWidth="1.8"
      />
    );
  }

  if (facility.kind === "urgent") {
    return <rect x={x - 6.2} y={y - 6.2} width="12.4" height="12.4" rx="2.4" fill={color} stroke="#fff" strokeWidth="1.8" />;
  }

  if (facility.kind === "hospital") {
    return (
      <g>
        <circle cx={x} cy={y} r="7.2" fill={color} stroke="#fff" strokeWidth="1.8" />
        <path d={`M ${x - 3.2} ${y} H ${x + 3.2} M ${x} ${y - 3.2} V ${y + 3.2}`} stroke="#fff" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  }

  if (facility.kind === "pharmacy") {
    return (
      <g>
        <circle cx={x} cy={y} r="6.4" fill={color} stroke="#fff" strokeWidth="1.8" />
        <circle cx={x} cy={y} r="2.1" fill="#fff" />
      </g>
    );
  }

  return <circle cx={x} cy={y} r="6.2" fill={color} stroke="#fff" strokeWidth="1.8" />;
}

export function CarescopeHeroMap() {
  const kinds = Object.keys(FACILITY_META) as FacilityKind[];

  return (
    <figure className="cs-hero-map">
      <div className="cs-hero-map-story">
        <div className="cs-hero-map-person">
          <span className="cs-hero-map-avatar" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="28" height="28">
              <circle cx="16" cy="16" r="16" fill="#6d4dff" />
              <circle cx="16" cy="12.2" r="5.1" fill="#fff" />
              <path d="M6.8 26.2c1.6-5 5-7.4 9.2-7.4s7.6 2.4 9.2 7.4" fill="#fff" />
            </svg>
          </span>
          <div>
            <strong>You</strong>
            <span>One person, connected</span>
          </div>
        </div>
        <p className="cs-hero-map-through">through</p>
        <div className="cs-hero-map-orgs">
          <strong>Carescope</strong>
          <span>Carescope ID</span>
          <span>Sequence</span>
        </div>
      </div>

      <div className="cs-hero-map-stage">
        <img src="/carescope/us-map.svg" alt="" />
        <svg className="cs-hero-map-overlay" viewBox="0 0 959 593" role="img" aria-labelledby="cs-hero-map-title cs-hero-map-desc">
          <title id="cs-hero-map-title">Carescope connection map of the United States</title>
          <desc id="cs-hero-map-desc">
            A map of the United States with dots for hospitals, clinics, emergency rooms, urgent care, and pharmacies.
            One user avatar is connected to every facility through Carescope companies and services.
          </desc>

          <g className="cs-hero-map-links" fill="none" stroke="#6d4dff" strokeLinecap="round">
            {FACILITIES.map((facility) => (
              <path key={`care-${facility.id}`} d={curve(CARESCOPE, facility)} strokeWidth="1.35" opacity="0.38" />
            ))}
            <path d={curve(USER, CARESCOPE)} strokeWidth="2.6" opacity="0.9" />
          </g>

          {FACILITIES.map((facility) => (
            <g key={facility.id}>
              <title>{FACILITY_META[facility.kind].label}</title>
              <FacilityMark facility={facility} />
            </g>
          ))}

          <g>
            <circle cx={CARESCOPE.x} cy={CARESCOPE.y} r="22" fill="#fff" stroke="#6d4dff" strokeWidth="3" />
            <image href="/carescope-mark.png" x={CARESCOPE.x - 11} y={CARESCOPE.y - 12} width="22" height="24" />
            <text x={CARESCOPE.x} y={CARESCOPE.y + 36} textAnchor="middle" className="cs-hero-map-svg-hub">
              Carescope
            </text>
          </g>

          <g>
            <circle cx={USER.x} cy={USER.y} r="18" fill="#12141a" stroke="#fff" strokeWidth="3" />
            <circle cx={USER.x} cy={USER.y - 4.2} r="5.2" fill="#fff" />
            <path
              d={`M ${USER.x - 9.2} ${USER.y + 11.4}c1.6-5 4.8-7.2 9.2-7.2s7.6 2.2 9.2 7.2`}
              fill="#fff"
            />
            <text x={USER.x} y={USER.y + 34} textAnchor="middle" className="cs-hero-map-svg-hub">
              You
            </text>
          </g>
        </svg>
      </div>

      <figcaption className="cs-hero-map-caption">
        You connect to hospitals, clinics, emergency rooms, urgent care, and pharmacies through Carescope companies and
        services.
      </figcaption>

      <ul className="cs-hero-map-legend">
        <li>
          <span className="cs-hero-map-swatch is-you" aria-hidden="true" />
          You
        </li>
        {kinds.map((kind) => (
          <li key={kind}>
            <span className={`cs-hero-map-swatch is-${kind}`} aria-hidden="true" />
            {FACILITY_META[kind].label}
          </li>
        ))}
      </ul>
    </figure>
  );
}
