import { sampleTat } from "../sampleTat";
import type { SampleRecord } from "../samples";

export function SampleTatCell({ sample, compact = false }: { sample: SampleRecord; compact?: boolean }) {
  return (
    <span className={`sample-tat${compact ? " is-compact" : ""}`}>
      {sampleTat(sample).map((item) => {
        const text = compact
          ? item.text.startsWith("Overdue ")
            ? `-${item.text.slice("Overdue ".length)}`
            : item.text.replace(/ left$/, "")
          : item.text;
        return (
          <span key={item.mark} className={`is-${item.tone}${item.mark === "B" ? " is-business" : ""}`} title={`${item.name} TAT: ${item.text}`}>
            {compact ? null : (
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="8" cy="8.4" r="5.1" />
                <path d="M8 5.6v3.1l2 1.2" />
                <path d="M6.2 2.4h3.6" />
              </svg>
            )}
            <span>
              {compact ? (
                <>
                  <span className="sample-tat-full">{item.mark}: {item.text}</span>
                  <span className="sample-tat-short">{item.mark}: {text}</span>
                </>
              ) : (
                <>{item.mark}: {item.text}</>
              )}
            </span>
          </span>
        );
      })}
    </span>
  );
}
