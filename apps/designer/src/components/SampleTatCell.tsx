import { sampleTat } from "../sampleTat";
import type { SampleRecord } from "../samples";

export function SampleTatCell({ sample }: { sample: SampleRecord }) {
  return (
    <span className="sample-tat">
      {sampleTat(sample).map((item) => (
        <span key={item.mark} className={`is-${item.tone}${item.mark === "B" ? " is-business" : ""}`} title={`${item.name} TAT`}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="8" cy="8.4" r="5.1" />
            <path d="M8 5.6v3.1l2 1.2" />
            <path d="M6.2 2.4h3.6" />
          </svg>
          <span>
            {item.mark}: {item.text}
          </span>
        </span>
      ))}
    </span>
  );
}
