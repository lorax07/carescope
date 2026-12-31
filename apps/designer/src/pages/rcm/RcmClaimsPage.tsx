import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useRcm, type ClaimWorkflow } from "../../rcm";
import { WORKFLOW_LABEL } from "../../rcm/types";
import { ModuleHeader } from "../ModuleHeader";
import { RcmShell } from "./RcmShell";
import { RevenueAssist, RevenueClaimTable, RevenueHeaderTabs, claimMatches, type ClaimFilter } from "./revenueStudio";

function filterForWorkflow(workflow: string): ClaimFilter {
  if (workflow === "paid" || workflow === "resolved") return "paid";
  if (workflow === "denied" || workflow === "appealed") return "denied";
  if (workflow === "all" || !workflow) return "open";
  return "all";
}

export function RcmClaimsPage() {
  const { claims, actor } = useRcm();
  const [params] = useSearchParams();
  const workflow = params.get("workflow") || "";
  const [filters, setFilters] = useState<string[]>([filterForWorkflow(workflow)]);
  const [query, setQuery] = useState(params.get("q") || "");
  const rows = workflow && workflow in WORKFLOW_LABEL ? claims.filter((claim) => claim.workflow === (workflow as ClaimWorkflow)) : claims;

  return (
    <RcmShell studio title="Claims" lede="Every claim moving through capture, scrubbing, submission, payment, and denial.">
      <ModuleHeader
        name="claims"
        title="Claims"
        subtitle="Every claim moving through capture, scrubbing, submission, payment, and denial."
        sheet={
          <RevenueHeaderTabs
            label="Claims"
            items={[
              { to: "/app/billing/capture", label: "Charge capture" },
              { to: "/app/billing/queues", label: "Exceptions" },
              { to: "/app/billing/denials", label: "Denials" },
            ]}
          />
        }
      />
      <div className="client-home">
        <div className="client-home-main">
          <RevenueClaimTable scroll rows={rows} filters={workflow && workflow in WORKFLOW_LABEL ? [] : filters} onFilter={setFilters} query={query} onQuery={setQuery} />
          {workflow && workflow in WORKFLOW_LABEL ? <p className="client-empty">Showing {WORKFLOW_LABEL[workflow as ClaimWorkflow]} claims. {rows.filter((row) => claimMatches(row, "all")).length} in this workflow.</p> : null}
        </div>
        <aside className="client-home-side">
          <RevenueAssist actor={actor} hint="Workflow, financial status, and record status stay separate on each claim." />
        </aside>
      </div>
    </RcmShell>
  );
}
