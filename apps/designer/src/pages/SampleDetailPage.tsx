import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ModuleHeader } from "./ModuleHeader";
import { AccountLink } from "../components/AccountTable";
import { OrderLink } from "../recordLinks";
import { ReceiptFormDialog } from "../components/ReceiptFormDialog";
import { receiptPdfName } from "../receiptPdf";
import { custodyEventTime, custodyEvents } from "../sampleCustody";
import { sampleLocationPath } from "../sampleLocation";
import { findSample, CONDITION_LABEL, STATUS_LABEL, type SampleRecord } from "../samples";

export function SampleDetailBody({
  sample,
  showBack = true,
  showTitle = true,
}: {
  sample: SampleRecord;
  showBack?: boolean;
  showTitle?: boolean;
}) {
  const [attachmentOpen, setAttachmentOpen] = useState(false);
  const events = custodyEvents(sample);
  return (
    <div className="lims-page">
      {showBack ? (
        <div className="sample-tab-row">
          <Link className="btn sample-back" to="/app/ops/home">Back to Home</Link>
        </div>
      ) : null}
      {showTitle ? <ModuleHeader name="home" title="Sample Details" subtitle={`${sample.client} · ${sample.tests}`} /> : null}

      <div className="sample-detail-grid">
        <section className="lims-panel sample-detail-panel">
          <div className="lims-panel-head">
            <h2>Sample details</h2>
          </div>
          <dl className="sample-detail-fields">
            <div>
              <dt>Accession ID</dt>
              <dd className="lims-mono">{sample.accessionId}</dd>
            </div>
            <div>
              <dt>Order ID</dt>
              <dd className="lims-mono"><OrderLink orderId={sample.orderId} /></dd>
            </div>
            <div>
              <dt>Sample attachment</dt>
              <dd>
                <button
                  type="button"
                  className="lims-linkish sample-attachment-name"
                  onClick={() => setAttachmentOpen(true)}
                >
                  {receiptPdfName(sample)}
                </button>
              </dd>
            </div>
            <div>
              <dt>Received</dt>
              <dd className="lims-mono">{sample.received}</dd>
            </div>
            <div>
              <dt>Client</dt>
              <dd>
                {sample.client.trim() ? <AccountLink name={sample.client} /> : "—"}
              </dd>
            </div>
            <div>
              <dt>Client ID</dt>
              <dd className="lims-mono">{sample.clientId?.trim() || "—"}</dd>
            </div>
            <div>
              <dt>Matrix</dt>
              <dd>{sample.matrix}</dd>
            </div>
            <div>
              <dt>Tests</dt>
              <dd>{sample.tests}</dd>
            </div>
            <div>
              <dt>Priority</dt>
              <dd>{sample.priority}</dd>
            </div>
            <div>
              <dt>Collected</dt>
              <dd className="lims-mono">{sample.collected?.trim() ? sample.collected.replace("T", " ") : "—"}</dd>
            </div>
            <div>
              <dt>Collector</dt>
              <dd>{sample.collector?.trim() || "—"}</dd>
            </div>
            <div>
              <dt>Container</dt>
              <dd>{sample.container?.trim() || "—"}</dd>
            </div>
            <div>
              <dt>Volume</dt>
              <dd>{sample.volume?.trim() || "—"}</dd>
            </div>
            <div>
              <dt>Notes</dt>
              <dd>{sample.notes?.trim() || "—"}</dd>
            </div>
            <div>
              <dt>Stage</dt>
              <dd>{STATUS_LABEL[sample.status]}</dd>
            </div>
            <div>
              <dt>Condition</dt>
              <dd>{CONDITION_LABEL[sample.condition]}</dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>{sampleLocationPath(sample).path}</dd>
            </div>
            <div>
              <dt>Site</dt>
              <dd>{sample.site}</dd>
            </div>
          </dl>
        </section>

        <section className="lims-panel sample-detail-panel sample-account-panel">
          <div className="lims-panel-head">
            <h2>Sample metadata</h2>
          </div>
          <dl className="sample-detail-fields">
            <div>
              <dt>Sample ID</dt>
              <dd className="lims-mono">{sample.sampleId}</dd>
            </div>
            <div>
              <dt>Account ID</dt>
              <dd className="lims-mono">{sample.accountId}</dd>
            </div>
            <div>
              <dt>Account</dt>
              <dd>{sample.accountName}</dd>
            </div>
            <div>
              <dt>Batch ID</dt>
              <dd className="lims-mono">{sample.batchId ?? "—"}</dd>
            </div>
          </dl>
        </section>

        <section className="lims-panel sample-detail-panel chain-of-custody-panel">
          <div className="lims-panel-head">
            <div>
              <h2>Chain of custody</h2>
              <p>Chronological sample activity, location changes, and responsible personnel.</p>
            </div>
          </div>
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
      {attachmentOpen ? <ReceiptFormDialog sample={sample} onClose={() => setAttachmentOpen(false)} /> : null}
    </div>
  );
}

export function SampleDetailPage() {
  const { accessionId = "" } = useParams();
  const sample = findSample(decodeURIComponent(accessionId));

  if (!sample) {
    return (
      <div className="lims-page">
        <p className="lims-eyebrow">Sample</p>
        <ModuleHeader name="home" title="Sample not found" subtitle="That sample is not in this laboratory." />
        <p>
          <Link to="/app/ops/home">Back to Home</Link>
        </p>
      </div>
    );
  }

  return <SampleDetailBody sample={sample} />;
}
