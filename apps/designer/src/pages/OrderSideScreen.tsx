import { AccountLink } from "../components/AccountTable";
import { ELECTRONIC_ORDERS } from "../components/ElectronicOrdersDialog";

export function OrderSideScreen({ orderId }: { orderId: string }) {
  const order = ELECTRONIC_ORDERS.find((item) => item.orderId === orderId);
  if (!order) {
    return (
      <div className="lims-page">
        <p className="lims-empty">This order is not waiting to be logged or received.</p>
      </div>
    );
  }
  return (
    <div className="lims-page">
      <section className="lims-panel">
        <div className="lims-panel-head">
          <h2>Electronic order</h2>
        </div>
        <dl className="sample-detail-fields">
          <div>
            <dt>Order ID</dt>
            <dd className="lims-mono">{order.orderId}</dd>
          </div>
          <div>
            <dt>Client</dt>
            <dd><AccountLink name={order.client} /></dd>
          </div>
          <div>
            <dt>Tests</dt>
            <dd>{order.tests}</dd>
          </div>
          <div>
            <dt>Priority</dt>
            <dd>{order.priority}</dd>
          </div>
          <div>
            <dt>Matrix</dt>
            <dd>{order.matrix}</dd>
          </div>
          <div>
            <dt>Requested site</dt>
            <dd>{order.requestedSite}</dd>
          </div>
          <div>
            <dt>Submitted</dt>
            <dd>{order.submitted}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
