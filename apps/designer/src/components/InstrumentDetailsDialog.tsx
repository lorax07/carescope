import { InstrumentConnectionScreen } from "../pages/connect/ConnectPages";
import { useSectionTabs } from "../sectionTabs";

export function InstrumentDetailsDialog({
  recordId,
  title,
  onClose,
}: {
  recordId: string;
  title: string;
  onClose: () => void;
}) {
  const sectionTabs = useSectionTabs();

  return (
    <div className="lims-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="lims-modal lims-modal-wide instrument-details-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="instrument-details-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="lims-dialog-bar">
          <h2 id="instrument-details-dialog-title">{title}</h2>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              sectionTabs.pin({ kind: "instrument-connection", recordId, title });
              sectionTabs.setPresentation("tab");
              onClose();
            }}
          >
            Full view
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
        <InstrumentConnectionScreen recordId={recordId} />
      </div>
    </div>
  );
}
