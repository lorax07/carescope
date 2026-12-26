import { custodyEventTime, custodyEvents } from "../sampleCustody";
import { LOCATION_SLOTS, sampleLocationPath, samplesInSameTray } from "../sampleLocation";
import { useSamples, type SampleRecord } from "../samples";

export function SampleLocationDialog({ sample, onClose }: { sample: SampleRecord; onClose: () => void }) {
  const samples = useSamples();
  const location = sampleLocationPath(sample);
  const traySamples = samplesInSameTray(samples, sample);
  const events = custodyEvents(sample);
  const occupied = new Map(traySamples.map((row) => [sampleLocationPath(row).slot, row]));

  return (
    <div className="lims-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="lims-modal location-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sample-location-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="lims-dialog-bar">
          <h2 id="sample-location-title">Location</h2>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
        <div className="lims-modal-body location-dialog-body">
          <p className="location-dialog-sample">
            <span className="lims-mono">{sample.accessionId}</span>
            <span>{location.path}</span>
          </p>
          <section className="location-box" aria-label={`${location.box} in ${location.place}`}>
            <header>
              <b>{location.place}</b>
              <span>{location.box}</span>
            </header>
            <div className="location-tray-grid">
              {(["Tray A", "Tray B", "Tray C", "Tray D"] as const).map((tray) => (
                <div key={tray} className={`location-tray${tray === location.tray ? " is-current" : ""}`}>
                  <span>{tray}</span>
                  {tray === location.tray ? (
                    <div className="location-slot-grid">
                      {LOCATION_SLOTS.map((slot) => {
                        const occupant = occupied.get(slot);
                        const current = occupant?.accessionId === sample.accessionId;
                        return (
                          <div
                            key={slot}
                            className={`location-slot${occupant ? " is-filled" : ""}${current ? " is-highlighted" : ""}`}
                          >
                            <small>{slot}</small>
                            <b>{occupant ? occupant.accessionId : "Empty"}</b>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </section>
          <section className="location-custody">
            <h3>Chain of custody</h3>
            <ol className="custody-timeline">
              {events.map((event) => (
                <li key={`${event.title}-${event.at ?? event.minutes}-${event.detail}`}>
                  <span className="custody-marker" aria-hidden="true" />
                  <div>
                    <b>{event.title}</b>
                    <p>{event.detail}</p>
                  </div>
                  <div className="custody-event-meta">
                    <time>{custodyEventTime(sample, event)}</time>
                    <span>{event.actor}</span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
