import { useLayoutEffect, useRef, useState } from "react";

type FacilityKind = "hospital" | "clinic" | "emergency" | "urgent" | "pharmacy";

type Facility = {
  id: string;
  kind: FacilityKind;
  x: number;
  y: number;
};

type Link = {
  id: string;
  d: string;
};

const FACILITY_META: Record<FacilityKind, { label: string; color: string }> = {
  hospital: { label: "Hospitals", color: "#2f6bff" },
  clinic: { label: "Clinics", color: "#22a35a" },
  emergency: { label: "Emergency Rooms", color: "#ef3b4a" },
  urgent: { label: "Urgent Care", color: "#f08a24" },
  pharmacy: { label: "Pharmacies", color: "#7a4dff" },
};

const FACILITIES: Facility[] = [
  { id: "sea-h", kind: "hospital", x: 108, y: 62 },
  { id: "sfo-h", kind: "hospital", x: 52, y: 248 },
  { id: "msp-h", kind: "hospital", x: 508, y: 148 },
  { id: "nyc-h", kind: "hospital", x: 848, y: 188 },
  { id: "dal-h", kind: "hospital", x: 455, y: 412 },
  { id: "anc-h", kind: "hospital", x: 108, y: 528 },
  { id: "hnl-h", kind: "hospital", x: 326, y: 568 },
  { id: "pdx-c", kind: "clinic", x: 78, y: 118 },
  { id: "den-c", kind: "clinic", x: 292, y: 248 },
  { id: "oma-c", kind: "clinic", x: 478, y: 248 },
  { id: "clt-c", kind: "clinic", x: 748, y: 338 },
  { id: "aus-c", kind: "clinic", x: 412, y: 468 },
  { id: "anc-c", kind: "clinic", x: 62, y: 552 },
  { id: "lax-e", kind: "emergency", x: 86, y: 328 },
  { id: "chi-e", kind: "emergency", x: 612, y: 228 },
  { id: "bos-e", kind: "emergency", x: 888, y: 158 },
  { id: "mia-e", kind: "emergency", x: 792, y: 528 },
  { id: "phx-u", kind: "urgent", x: 168, y: 358 },
  { id: "hou-u", kind: "urgent", x: 478, y: 458 },
  { id: "stl-u", kind: "urgent", x: 568, y: 308 },
  { id: "atl-u", kind: "urgent", x: 698, y: 388 },
  { id: "slc-p", kind: "pharmacy", x: 198, y: 218 },
  { id: "okc-p", kind: "pharmacy", x: 448, y: 348 },
  { id: "bna-p", kind: "pharmacy", x: 648, y: 338 },
  { id: "phi-p", kind: "pharmacy", x: 828, y: 228 },
  { id: "tpa-p", kind: "pharmacy", x: 748, y: 498 },
];

function curve(from: { x: number; y: number }, to: { x: number; y: number }, bend: number) {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2 + bend;
  return `M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`;
}

function pinStyle(x: number, y: number) {
  return { left: `${(x / 959) * 100}%`, top: `${(y / 593) * 100}%` };
}

function FacilityGlyph({ kind }: { kind: FacilityKind }) {
  if (kind === "hospital") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M5 20V8.5L12 4l7 4.5V20H5Zm5.2-2.2h3.6v-3.2h-3.6v3.2Zm.7-6.4h2.2V9.2h-2.2v2.2Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (kind === "clinic") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M8.2 4.8c0 2.4 1.5 3.6 3.8 3.6s3.8-1.2 3.8-3.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path d="M12 8.4v3.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="15.4" r="3.3" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M7.2 20.2c.8-2.2 2.5-3.3 4.8-3.3s4 1.1 4.8 3.3" fill="none" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === "emergency") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10.2 4.5h3.6v5.7H19.5v3.6h-5.7V19.5h-3.6v-5.7H4.5v-3.6h5.7V4.5Z" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "urgent") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="14.2" cy="5.4" r="1.8" fill="currentColor" />
        <path
          d="M8.2 20.2 11 13.6l-2.4-1.3 2.2-4.1 3.4 1.8 2.6-1.4 1.3 2.2-3.3 1.8 2.4 2.2-1.7 5.4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8.2" y="3.8" width="7.6" height="16.4" rx="3.8" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.2 12h7.6" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function CarescopeHeroMap() {
  const kinds = Object.keys(FACILITY_META) as FacilityKind[];
  const stageRef = useRef<HTMLDivElement>(null);
  const personRef = useRef<HTMLDivElement>(null);
  const pinRefs = useRef<Record<string, HTMLSpanElement | null>>({});
  const [links, setLinks] = useState<Link[]>([]);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const person = personRef.current;
    if (!stage || !person) return;

    const update = () => {
      const stageBox = stage.getBoundingClientRect();
      const personBox = person.getBoundingClientRect();
      const from = {
        x: personBox.left + personBox.width / 2 - stageBox.left,
        y: personBox.bottom - stageBox.top,
      };
      const next = FACILITIES.flatMap((facility, index) => {
        const pin = pinRefs.current[facility.id];
        if (!pin) return [];
        const pinBox = pin.getBoundingClientRect();
        const to = {
          x: pinBox.left + pinBox.width / 2 - stageBox.left,
          y: pinBox.top + pinBox.height / 2 - stageBox.top,
        };
        const bend = (index % 2 === 0 ? -1 : 1) * (18 + (index % 5) * 8);
        return [{ id: facility.id, d: curve(from, to, bend) }];
      });
      setStageSize({ width: stageBox.width, height: stageBox.height });
      setLinks(next);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    observer.observe(person);
    window.addEventListener("resize", update);
    const image = person.querySelector("img");
    image?.addEventListener("load", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      image?.removeEventListener("load", update);
    };
  }, []);

  return (
    <figure className="cs-eco">
      <div className="cs-eco-heading">
        <h1 id="cs-hero-heading">A connected healthcare ecosystem.</h1>
        <p>One patient. A seamless connection to care — everywhere in the U.S.</p>
      </div>

      <div className="cs-eco-body">
        <div className="cs-eco-stage" ref={stageRef}>
          <div className="cs-eco-person" ref={personRef}>
            <img src="/carescope/hero-person.jpg" alt="A patient connected through Carescope" />
            <span className="cs-eco-badge">
              <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                <circle cx="8" cy="8" r="8" fill="#fff" />
                <path d="M4.4 8.2 6.8 10.5 11.6 5.6" fill="none" stroke="#6d4dff" strokeWidth="1.7" strokeLinecap="round" />
              </svg>
              Carescope
            </span>
          </div>

          <div className="cs-eco-map" role="img" aria-labelledby="cs-hero-map-title cs-hero-map-desc">
            <span id="cs-hero-map-title" className="cs-eco-sr">
              Carescope connection map of the United States
            </span>
            <span id="cs-hero-map-desc" className="cs-eco-sr">
              A dimensional map of the United States with hospitals, clinics, emergency rooms, urgent care, and pharmacies,
              including sites in Alaska and Hawaii, each connected to one patient through Carescope.
            </span>

            <img className="cs-eco-map-extrude" src="/carescope/us-map.svg" alt="" />
            <img className="cs-eco-map-face" src="/carescope/us-map.svg" alt="" />

            {FACILITIES.map((facility) => (
              <span
                key={facility.id}
                ref={(node) => {
                  pinRefs.current[facility.id] = node;
                }}
                className={`cs-eco-pin is-${facility.kind}`}
                style={pinStyle(facility.x, facility.y)}
                title={FACILITY_META[facility.kind].label}
              >
                <FacilityGlyph kind={facility.kind} />
              </span>
            ))}
          </div>

          <svg
            className="cs-eco-lines"
            viewBox={`0 0 ${Math.max(stageSize.width, 1)} ${Math.max(stageSize.height, 1)}`}
            aria-hidden="true"
          >
            <defs>
              <filter id="cs-eco-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {links.map((link) => (
              <path
                key={link.id}
                d={link.d}
                fill="none"
                stroke="#6d4dff"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.82"
                filter="url(#cs-eco-glow)"
              />
            ))}
          </svg>
        </div>

        <aside className="cs-eco-legend" aria-label="Care locations and Carescope products">
          <ul>
            {kinds.map((kind) => (
              <li key={kind}>
                <span className={`cs-eco-pin is-${kind}`} aria-hidden="true">
                  <FacilityGlyph kind={kind} />
                </span>
                {FACILITY_META[kind].label}
              </li>
            ))}
          </ul>
          <div className="cs-eco-powered">
            <p>Powered by Carescope</p>
            <div className="cs-eco-product">
              <span className="cs-eco-product-mark is-id">
                <img src="/carescope-mark.png" alt="" />
              </span>
              <div>
                <strong>Carescope ID</strong>
                <span>Share what you choose.</span>
              </div>
            </div>
            <div className="cs-eco-product">
              <span className="cs-eco-product-mark is-seq">
                <img src="/sequence-q.png" alt="" />
              </span>
              <div>
                <strong>Sequence</strong>
                <span>Run a smarter lab.</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <ul className="cs-eco-promises">
        <li>
          <span className="cs-eco-promise-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path
                d="M12 3.2 19.2 6v5.4c0 4.4-2.9 7.5-7.2 9.4-4.3-1.9-7.2-5-7.2-9.4V6L12 3.2Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
              />
              <path d="M8.4 12.1 10.8 14.4 15.7 9.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </span>
          <span>
            Your information.
            <br />
            Your control.
          </span>
        </li>
        <li>
          <span className="cs-eco-promise-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
              <path d="M3.8 12h16.4M12 3.8c2.4 2.4 3.6 5.1 3.6 8.2S14.4 17.8 12 20.2C9.6 17.8 8.4 15.1 8.4 12S9.6 6.2 12 3.8Z" fill="none" stroke="currentColor" strokeWidth="1.7" />
            </svg>
          </span>
          <span>
            Seamless care.
            <br />
            Across any provider.
          </span>
        </li>
        <li>
          <span className="cs-eco-promise-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="8.2" cy="8.4" r="2.3" fill="currentColor" />
              <circle cx="15.8" cy="8.4" r="2.3" fill="currentColor" />
              <circle cx="12" cy="7.2" r="2.5" fill="currentColor" />
              <path d="M4.4 18.6c.6-2.8 2.4-4.2 5-4.2 1.2 0 2.2.3 3 .9.8-.6 1.8-.9 3-.9 2.6 0 4.4 1.4 5 4.2" fill="currentColor" />
            </svg>
          </span>
          <span>
            A healthier tomorrow.
            <br />
            Together.
          </span>
        </li>
      </ul>
    </figure>
  );
}
