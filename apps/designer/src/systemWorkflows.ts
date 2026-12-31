import type { LimsModule, NodeType, SystemEventType } from "@carescope/workflow-core";

export type SystemWorkflowScreen = {
  name: string;
  title: string;
  description: string;
  fields: string;
  primaryAction: string;
};

export type SystemWorkflowStage = {
  id: string;
  label: string;
  description: string;
  type?: NodeType;
  screen: SystemWorkflowScreen;
};

export type SystemWorkflowEdge = {
  source: string;
  target: string;
  label?: string;
  condition?: string;
};

export type SystemWorkflowDefinition = {
  id: string;
  module: string;
  submodule: string;
  name: string;
  description: string;
  stages: SystemWorkflowStage[];
  edges?: SystemWorkflowEdge[];
  triggers?: { eventType: SystemEventType | string; module: LimsModule }[];
  modules?: LimsModule[];
};

function pathWorkflow(
  id: string,
  module: string,
  submodule: string,
  name: string,
  description: string,
  steps: string[],
): SystemWorkflowDefinition {
  return {
    id,
    module,
    submodule,
    name,
    description,
    stages: steps.map((label, index) => {
      const stageLabel = index === 0 ? "Screen UI configuration" : label;
      return {
        id: `${id}-${index}`,
        label: stageLabel,
        description: index === 0 ? `Configure the ${name} screen.` : `${label} in ${name}.`,
        type: index === 0 ? "start" : /review|approve|close|accept|authorize/i.test(label) ? "review" : "task",
        screen: screen(stageLabel, index === 0 ? name : label, index === 0 ? description : `${label}. ${description}`, "Record\nStatus\nNotes", index === steps.length - 1 ? "Complete" : "Continue"),
      };
    }),
  };
}

const screen = (
  name: string,
  title: string,
  description: string,
  fields: string,
  primaryAction: string,
): SystemWorkflowScreen => ({ name, title, description, fields, primaryAction });

export const SYSTEM_WORKFLOWS: SystemWorkflowDefinition[] = [
  {
    id: "operations-home",
    module: "Sequence Operations",
    submodule: "Home",
    name: "Home — Sample Intake & Work Queues",
    description: "Every Home action from electronic receipt and manual logging through filters, sample details, records, results, and workflow configuration.",
    modules: ["sample_lifecycle", "chain_of_custody", "results_entry", "customer_portal", "workflow_automation"],
    triggers: [
      { eventType: "workflow.manual_trigger", module: "sample_lifecycle" },
      { eventType: "sample.received", module: "sample_lifecycle" },
    ],
    stages: [
      { id: "home", label: "Screen UI configuration", description: "Configure the Home screen UI.", type: "start", screen: screen("Screen UI configuration", "Home", "Receive electronic orders, watch STAT and Rush samples, samples on hold, and samples that are overdue or at risk, and move samples from the sample table.", "Electronic orders\nKey samples\nSTAT/Rush Priority\nOn Hold condition\nOverdue/At risk of Overdue\nAccession ID\nPriority\nWorkflow Stage and Condition\nTAT\nSearch\nAll Tests\nAll Status\nAll Locations\nExport\nSample table\nTAT column\nResult column\nRow actions", "Open sample") },
      { id: "receive", label: "Receive sample button", description: "Click Receive sample to start the electronic-order receipt workflow.", screen: screen("Receive sample", "Samples awaiting receipt", "Select one or more electronic orders that have arrived at the laboratory.", "Electronic orders\nClient\nTests\nExpected containers", "Continue") },
      { id: "receipt", label: "Receipt details", description: "Record receiving lab, condition, temperature, and seal verification.", screen: screen("Receipt details", "Document receipt details", "Capture the condition and chain-of-custody facts at receipt.", "Receiving laboratory\nCondition\nTemperature\nSeal verified", "Continue") },
      { id: "confirm-receipt", label: "Confirm receipt", description: "Review the selected electronic orders before creating samples.", type: "review", screen: screen("Confirm receipt", "Confirm received samples", "Review the receipt summary before accession records are created.", "Selected orders\nReceipt condition\nReceiving laboratory\nReceived by", "Receive samples") },
      { id: "log", label: "Log sample button", description: "Click Log sample to open the manual sample form beside the sample list.", screen: screen("Log sample", "Manually log sample", "Enter identifying, client, matrix, test, collection, container, priority, location, and site information beside the sample list.", "Order ID\nClient\nClient ID\nMatrix\nTests\nPriority\nSite\nCollected\nCollector\nContainer\nVolume\nLocation\nNotes", "Log sample") },
      { id: "tests", label: "All Tests dropdown", description: "Open All Tests and choose one or more tests.", type: "condition", screen: screen("Tests filter", "Filter by tests", "Search the sample list or choose tests from All Tests.", "Search\nAll Tests\nSelected tests", "Apply tests") },
      { id: "clients", label: "All Clients dropdown", description: "Open All Clients and choose one or more clients.", type: "condition", screen: screen("Clients filter", "Filter by clients", "Search the sample list or choose clients from All Clients.", "Search\nAll Clients\nSelected clients", "Apply clients") },
      { id: "queues", label: "All Open and quick filters", description: "Reset the table or filter by STAT, In testing, Review, or On hold.", type: "condition", screen: screen("Work queue filters", "Choose a Home work queue", "A single click resets or applies the selected table filter; double-click enables wildcard search.", "All Open\nSTAT\nIn testing\nReview\nOn hold", "Apply filter") },
      { id: "sample", label: "Accession ID button", description: "Open the selected accession in SideView01.", screen: screen("Sample Details", "Sample Details", "Review metadata, attachments, results, and chronological chain of custody in the side view.", "Sample metadata\nTests\nAttachment file name\nChain of custody\nClose", "Close") },
      { id: "receipt-folder", label: "Receipt folder button", description: "Open the scanned paperwork and receipt record.", type: "document_generation", screen: screen("Receipt paperwork", "Scanned receipt paperwork", "Review or update the paperwork associated with the order.", "Order ID\nReceived document\nReceipt metadata\nNotes", "Save receipt") },
      { id: "location", label: "View location button", description: "Open the sample location from the row actions.", screen: screen("View location", "Sample location", "See the box or tray, the highlighted sample, and who moved it.", "Location path\nBox or tray\nChain of custody\nMoved by", "Close") },
      { id: "results", label: "View Results button", description: "Open available analyte results for the selected sample.", type: "review", screen: screen("View Results", "Sample results", "Review analytes, values, units, reference ranges, and flags.", "Analyte results\nReference ranges\nFlags\nReviewer notes", "Close results") },
      { id: "account", label: "Client account link", description: "Open the linked client account in SideView01.", screen: screen("Client account", "Client account", "View the account, laboratories, contacts, and connected samples in the side view.", "Account\nLaboratories\nContacts\nSamples\nClose", "Close") },
      { id: "automations", label: "Configure automations link", description: "Open the workflow library from Home.", type: "workflow_trigger", screen: screen("Workflow library", "Laboratory workflows", "View system workflows, templates, and user workflows.", "System workflows\nYour workflows\nTemplates\nTraining", "View workflows") },
    ],
    edges: [
      { source: "home", target: "receive", label: "Click Receive sample" },
      { source: "receive", target: "receipt", label: "Continue with selected orders" },
      { source: "receipt", target: "confirm-receipt", label: "Seal verified" },
      { source: "confirm-receipt", target: "home", label: "Receive samples" },
      { source: "home", target: "log", label: "Click Log sample" },
      { source: "log", target: "home", label: "Log sample" },
      ...["tests", "clients", "queues", "sample", "receipt-folder", "location", "results", "account", "automations"].map((target) => ({ source: "home", target, label: `Click ${target}` })),
      { source: "tests", target: "home", label: "Apply or clear" },
      { source: "clients", target: "home", label: "Apply or clear" },
      { source: "queues", target: "home", label: "Filter or reset" },
    ],
  },
  {
    id: "operations-testing",
    module: "Sequence Operations",
    submodule: "Testing",
    name: "Testing — Instrument Runs & Sample Testing",
    description: "Every Testing action, including run monitoring, instrument control, intake, filters, sample records, and the complete Start Testing workflow.",
    modules: ["test_scheduling", "instrument_integration", "sample_lifecycle", "inventory", "reagents", "standards"],
    triggers: [
      { eventType: "workflow.manual_trigger", module: "test_scheduling" },
      { eventType: "test.started", module: "instrument_integration" },
      { eventType: "instrument.data_imported", module: "instrument_integration" },
    ],
    stages: [
      { id: "testing", label: "Screen UI configuration", description: "Configure the Testing screen UI.", type: "start", screen: screen("Screen UI configuration", "Testing", "Monitor live runs and manage samples currently in testing.", "Current run sequences\nSearch\nAll Tests\nAll Status\nAll Locations\nExport\nIn Testing table\nTAT column\nResult column\nRow actions", "Open run") },
      { id: "run", label: "Current run sequence button", description: "Click a current sequence line to open the run in a workspace tab.", screen: screen("Run sequence", "Current run sequence", "See run progress, instrument state, audit information, samples, mobile phases, and solutions.", "Current step\nInstrument\nAudit trail\nSamples\nMobile phases\nSolutions", "Open control panel") },
      { id: "run-control", label: "Instrument control panel button", description: "Open controls for an integrated instrument from the run record.", type: "instrument_action", screen: screen("Instrument control panel", "Instrument control panel", "Monitor the active instrument step and available integrated controls.", "Instrument status\nCurrent step\nSequence controls\nConnection state", "Return to run") },
      { id: "receive", label: "Receive sample button", description: "Launch the electronic-order receiving workflow from Testing.", screen: screen("Receive sample", "Samples awaiting receipt", "Select electronic orders and complete receipt details.", "Electronic orders\nReceipt condition\nTemperature\nSeal verification", "Receive samples") },
      { id: "log", label: "Log sample button", description: "Click Log sample to open the manual sample form beside the testing list.", screen: screen("Log sample", "Manually log sample", "Create a sample record beside the testing list and route it into the testing queue.", "Order ID\nClient\nClient ID\nMatrix\nTests\nPriority\nSite\nCollected\nCollector\nContainer\nVolume\nLocation\nNotes", "Log sample") },
      { id: "start", label: "Start Testing button", description: "Open the tab-capable Start Testing workflow.", type: "workflow_trigger", screen: screen("Start Testing", "Start Testing", "Begin a guided setup for samples, instrument, method, solutions, and run review.", "Available samples\nSelected samples\nWorkflow progress", "Continue") },
      { id: "select", label: "Select samples", description: "Choose one or more testing samples for the run.", screen: screen("Samples", "Select samples", "Choose the samples that will be included in this instrument run.", "Sample selection\nAccession ID\nTests\nPriority", "Continue") },
      { id: "instrument", label: "Configure instrument", description: "Select the instrument and run type; show controls when integrated.", type: "instrument_action", screen: screen("Instrument", "Select instrument", "Choose a qualified instrument and run type for this sequence.", "Instrument\nRun type\nIntegration status\nCurrent state", "Continue") },
      { id: "setup-control", label: "Setup control panel button", description: "Open the integrated control panel during run setup.", type: "instrument_action", screen: screen("Setup control panel", "Instrument control panel", "Verify readiness and control the integrated instrument before starting.", "Instrument state\nReadiness checks\nCurrent step\nControls", "Return to setup") },
      { id: "method", label: "Method & solutions", description: "Set method, column, mobile phase, solution, flow, and temperature.", screen: screen("Method & solutions", "Configure method and solutions", "Enter all analytical setup information required by the chemist.", "Method\nColumn\nMobile phase\nSolution\nFlow rate\nTemperature", "Continue") },
      { id: "review", label: "Review run setup", description: "Review samples and instrument setup before execution.", type: "review", screen: screen("Review run", "Review testing setup", "Confirm the sequence, instrument, method, and solutions.", "Selected samples\nInstrument\nMethod\nSolutions\nRun parameters", "Start testing") },
      { id: "tab", label: "Tab workflow button", description: "Pin the Start Testing workflow in the workspace.", screen: screen("Tabbed testing workflow", "Start Testing workspace tab", "Continue the same testing setup as a persistent workspace tab.", "Workflow stage\nCurrent values\nRun summary", "Return to workflow") },
      { id: "filters", label: "Testing filter bar", description: "Search testing samples or choose Tests, Status, and Locations.", type: "condition", screen: screen("Testing filters", "Filter samples in testing", "Use the search, All Tests, All Status, All Locations, and Export.", "Search\nAll Tests\nAll Status\nAll Locations\nExport", "Apply filters") },
      { id: "sample", label: "Testing table buttons", description: "Open the sample or client in SideView01, or open receipt paperwork, View location, or View Results.", screen: screen("Testing sample actions", "Testing sample record", "Choose the sample action from the testing table. Accession ID and client name open that record in the side view. The side view has an × on the right.", "Sample Details\nReceipt paperwork\nView location\nClient account\nClose\nView Results", "Open selected action") },
    ],
    edges: [
      { source: "testing", target: "run", label: "Click run sequence" },
      { source: "run", target: "run-control", label: "Open instrument control panel" },
      { source: "testing", target: "receive", label: "Click Receive sample" },
      { source: "receive", target: "testing", label: "Receive samples" },
      { source: "testing", target: "log", label: "Click Log sample" },
      { source: "log", target: "testing", label: "Log sample" },
      { source: "testing", target: "start", label: "Click Start Testing" },
      { source: "start", target: "select", label: "Open workflow" },
      { source: "select", target: "instrument", label: "Samples selected" },
      { source: "instrument", target: "setup-control", label: "Open control panel" },
      { source: "instrument", target: "method", label: "Continue" },
      { source: "method", target: "review", label: "Continue" },
      { source: "review", target: "run", label: "Start testing" },
      { source: "start", target: "tab", label: "Click Tab workflow" },
      { source: "testing", target: "filters", label: "Click or double-click filters" },
      { source: "filters", target: "testing", label: "Apply or reset" },
      { source: "testing", target: "sample", label: "Click table action" },
    ],
  },
  {
    id: "operations-review",
    module: "Sequence Operations",
    submodule: "Review",
    name: "Review — Results Review & Authorization",
    description: "Every Review action from resulted-sample filtering and individual or batch selection through flags, PIN authorization, and sample records.",
    modules: ["results_entry", "electronic_signatures", "role_approvals", "sample_lifecycle"],
    triggers: [
      { eventType: "test.completed", module: "results_entry" },
      { eventType: "result.entered", module: "results_entry" },
    ],
    stages: [
      { id: "review-home", label: "Screen UI configuration", description: "Configure the Review screen UI.", type: "start", screen: screen("Screen UI configuration", "Review", "Review resulted samples and complete controlled authorization.", "Search\nAll Tests\nAll Locations\nExport\nIn Review\nIndividual\nBatch\nResults table\nTAT column\nResult column\nRow actions", "Open results") },
      { id: "receive", label: "Receive sample button", description: "Launch electronic-order receipt from Review.", screen: screen("Receive sample", "Samples awaiting receipt", "Select electronic orders and complete receipt details.", "Electronic orders\nReceipt details\nSeal verification", "Receive samples") },
      { id: "log", label: "Log sample button", description: "Click Log sample to open the manual sample form beside the review list.", screen: screen("Log sample", "Manually log sample", "Create a manual sample record beside the review list.", "Order ID\nClient\nClient ID\nMatrix\nTests\nPriority\nSite\nCollected\nCollector\nContainer\nVolume\nLocation\nNotes", "Log sample") },
      { id: "filters", label: "Review filter bar", description: "Search review samples or choose Tests, Review, and Locations.", type: "condition", screen: screen("Review filters", "Filter samples in review", "Use the search, All Tests, All Review, All Locations, and Export.", "Search\nAll Tests\nAll Review\nAll Locations\nExport", "Apply filters") },
      { id: "mode", label: "Individual and Batch buttons", description: "Switch the review list between individual samples and batches.", type: "condition", screen: screen("Review type", "Choose review type", "Show all completed tests or narrow to individual or batch review.", "All completed\nIndividual\nBatch\nSelected records", "Apply review type") },
      { id: "complete", label: "Complete Review button", description: "Open selected completed tests in Result Review.", type: "workflow_trigger", screen: screen("Complete Review", "Complete Review", "Review the selected individual samples or full batches.", "Selected samples\nBatch membership\nTest Complete\nFlags", "View Results") },
      { id: "results", label: "View Results button", description: "Open analyte-level results and authorization controls.", type: "review", screen: screen("Result review", "Review sample results", "Inspect analytes, values, reference ranges, and existing flags.", "Analyte\nResult\nUnits\nReference range\nFlag state", "Authorize") },
      { id: "flag", label: "Flag result button", description: "Choose a reason and confirm a result flag with reviewer PIN.", type: "condition", screen: screen("Flag result", "Flag a result", "Document the reason and reviewer identity before flagging.", "Flag reasons\nReview notes\nReviewer PIN", "Confirm flag") },
      { id: "clear", label: "Clear flag button", description: "Remove the selected result flag.", screen: screen("Clear flag", "Clear result flag", "Confirm that the current result flag should be removed.", "Analyte\nCurrent reason\nReviewer", "Clear flag") },
      { id: "authorize", label: "Authorize button", description: "Authorize unflagged results and advance them to QA approval.", type: "electronic_signature", screen: screen("Authorization", "Authorize results", "Apply controlled authorization to eligible results.", "Eligible samples\nExcluded flagged results\nReviewer PIN\nDecision", "Authorize") },
      { id: "sample", label: "Review table buttons", description: "Open the sample or client in SideView01, or open receipt paperwork or View location.", screen: screen("Review sample actions", "Review sample record", "Choose the action required for the selected review record. Accession ID and client name open that record in the side view. The side view has an × on the right.", "Sample Details\nReceipt paperwork\nView location\nClient account\nClose", "Open selected action") },
    ],
    edges: [
      { source: "review-home", target: "receive", label: "Click Receive sample" },
      { source: "receive", target: "review-home", label: "Receive samples" },
      { source: "review-home", target: "log", label: "Click Log sample" },
      { source: "log", target: "review-home", label: "Log sample" },
      { source: "review-home", target: "filters", label: "Click or double-click filters" },
      { source: "filters", target: "review-home", label: "Apply or reset" },
      { source: "review-home", target: "mode", label: "Click Individual or Batch" },
      { source: "mode", target: "complete", label: "Select records" },
      { source: "review-home", target: "complete", label: "Click Complete Review" },
      { source: "complete", target: "results", label: "View selected results" },
      { source: "review-home", target: "results", label: "Click View Results" },
      { source: "results", target: "flag", label: "Click Flag" },
      { source: "flag", target: "results", label: "Confirm flag" },
      { source: "results", target: "clear", label: "Click Clear" },
      { source: "clear", target: "results", label: "Clear flag" },
      { source: "results", target: "authorize", label: "Click Authorize" },
      { source: "authorize", target: "review-home", label: "Authorization complete" },
      { source: "review-home", target: "sample", label: "Click table action" },
    ],
  },
  {
    id: "operations-release",
    module: "Sequence Operations",
    submodule: "Release",
    name: "Release — Ready for Release Queue",
    description: "Every Release action for ready and released samples, including priority branches, intake, wildcard filters, records, paperwork, accounts, and result review.",
    modules: ["coa_generation", "reporting", "results_entry", "sample_lifecycle", "customer_portal"],
    triggers: [
      { eventType: "result.approved", module: "coa_generation" },
      { eventType: "workflow.manual_trigger", module: "reporting" },
    ],
    stages: [
      { id: "release", label: "Screen UI configuration", description: "Configure the Release screen UI.", type: "start", screen: screen("Screen UI configuration", "Release", "Review samples that are ready for release or already released.", "Search\nAll Tests\nAll Status\nAll Locations\nExport\nReady for Release\nPriority tabs\nRelease table\nTAT column\nResult column\nRow actions", "Open sample") },
      { id: "receive", label: "Receive sample button", description: "Launch electronic-order receipt from Release.", screen: screen("Receive sample", "Samples awaiting receipt", "Select electronic orders and complete receipt details.", "Electronic orders\nReceipt condition\nTemperature\nSeal verification", "Receive samples") },
      { id: "log", label: "Log sample button", description: "Click Log sample to open the manual sample form beside the release list.", screen: screen("Log sample", "Manually log sample", "Create a manual sample record beside the release list.", "Order ID\nClient\nClient ID\nMatrix\nTests\nPriority\nSite\nCollected\nCollector\nContainer\nVolume\nLocation\nNotes", "Log sample") },
      { id: "tests", label: "All Tests dropdown", description: "Open All Tests and choose one or more tests.", type: "condition", screen: screen("Tests filter", "Filter release samples by tests", "Search the release list or choose tests from All Tests.", "Search\nAll Tests\nSelected tests", "Apply tests") },
      { id: "clients", label: "All Clients dropdown", description: "Open All Clients and choose one or more clients.", type: "condition", screen: screen("Clients filter", "Filter release samples by clients", "Search the release list or choose clients from All Clients.", "Search\nAll Clients\nSelected clients", "Apply clients") },
      { id: "ready", label: "Ready for Release button", description: "Reset filters and show the complete release queue; double-click enables wildcard search.", type: "condition", screen: screen("Ready for Release", "Ready for Release", "Show all QA-approved and released samples or enter a wildcard table query.", "Release status\nWildcard query\nVisible records", "Reset filters") },
      { id: "priority", label: "Priority tab buttons", description: "Filter Ready for Release by every configured sample priority.", type: "condition", screen: screen("Release priorities", "Filter by sample priority", "Choose any configured priority such as STAT, Rush, or Routine.", "Configured priorities\nSelected priority\nVisible records", "Apply priority") },
      { id: "sample", label: "Accession ID button", description: "Open the selected accession in SideView01.", screen: screen("Sample Details", "Sample Details", "Review release metadata, results, attachments, and chronological custody in the side view.", "Sample metadata\nResults\nAttachment file name\nChain of custody\nClose", "Close") },
      { id: "receipt-folder", label: "Receipt folder button", description: "Open scanned receipt paperwork.", type: "document_generation", screen: screen("Receipt paperwork", "Scanned receipt paperwork", "Review the order receipt document and metadata.", "Order ID\nReceipt document\nNotes", "Save receipt") },
      { id: "location", label: "View location button", description: "Open the sample location from the row actions.", screen: screen("View location", "Sample location", "See the box or tray, the highlighted sample, and who moved it.", "Location path\nBox or tray\nChain of custody\nMoved by", "Close") },
      { id: "results", label: "View Results button", description: "Open released analyte results.", type: "review", screen: screen("View Results", "Released sample results", "Review the authorized results associated with this release record.", "Analytes\nResults\nUnits\nFlags\nAuthorization", "Close results") },
      { id: "account", label: "Client account link", description: "Open the linked client account in SideView01.", screen: screen("Client account", "Client account", "View the account, laboratories, contacts, and samples in the side view.", "Account\nLaboratories\nContacts\nSamples\nClose", "Close") },
    ],
    edges: [
      { source: "release", target: "receive", label: "Click Receive sample" },
      { source: "receive", target: "release", label: "Receive samples" },
      { source: "release", target: "log", label: "Click Log sample" },
      { source: "log", target: "release", label: "Log sample" },
      ...["tests", "clients", "ready", "priority", "sample", "receipt-folder", "location", "results", "account"].map((target) => ({ source: "release", target, label: `Click ${target}` })),
      { source: "tests", target: "release", label: "Apply or clear" },
      { source: "clients", target: "release", label: "Apply or clear" },
      { source: "ready", target: "release", label: "Reset or search" },
      { source: "priority", target: "release", label: "Apply priority" },
    ],
  },
  {
    id: "operations-instruments",
    module: "Sequence Operations",
    submodule: "Instruments",
    name: "Instruments — Lab instruments",
    description: "See the instruments connected to this lab and open one from its name in SideView01.",
    modules: ["sample_lifecycle"],
    triggers: [{ eventType: "workflow.manual_trigger", module: "sample_lifecycle" }],
    stages: [
      { id: "instruments", label: "Screen UI configuration", description: "Configure the Instruments screen UI.", type: "start", screen: screen("Screen UI configuration", "Instruments", "See the instruments on this lab.", "Search\nInstrument table", "Open instrument") },
      { id: "details", label: "Instrument name link", description: "Open the instrument in SideView01.", screen: screen("Instrument side view", "Instrument details", "Keep the instruments list and show the connection, protocol, site, status, and gateway in the side view.", "Instruments\nProtocol\nSite\nStatus\nGateway\nClose", "Close") },
    ],
    edges: [
      { source: "instruments", target: "details", label: "Click instrument name" },
      { source: "details", target: "instruments", label: "Close the side view" },
    ],
  },
  {
    id: "operations-storage",
    module: "Sequence Operations",
    submodule: "Storage Manager",
    name: "Storage Manager — Sample locations",
    description: "Find where a sample sits, review a storage location, and move samples to another location.",
    modules: ["chain_of_custody", "sample_lifecycle"],
    triggers: [{ eventType: "workflow.manual_trigger", module: "chain_of_custody" }],
    stages: [
      { id: "storage", label: "Screen UI configuration", description: "Configure the Storage Manager screen UI.", type: "start", screen: screen("Screen UI configuration", "Storage Manager", "See storage capacity, browse the location tree, and review the samples in the selected place.", "Stored samples\nStorage capacity\nAwaiting storage\nLocation exceptions\nContents\nStorage grid", "Open sample") },
      { id: "place", label: "Storage location", description: "Choose a storage location to see the samples sitting there.", screen: screen("Storage location", "Storage location", "Review the place, its temperature, capacity, and the samples stored there.", "Path\nStatus\nCapacity\nContents\nStorage grid\nMovement History\nRelated Samples", "Show samples") },
      { id: "move", label: "Move sample button", description: "Move the selected samples to another storage place.", screen: screen("Move sample", "Move sample", "Choose the samples and the place they should move to.", "Selected samples\nDestination\nOpen places", "Move samples") },
      { id: "sample", label: "Accession ID button", description: "Open the selected accession in SideView01.", screen: screen("Sample Details", "Sample Details", "Review the sample and the place it now sits in the side view.", "Sample metadata\nLocation\nSite\nChain of custody\nClose", "Close") },
      { id: "location", label: "View location button", description: "Open the sample location from the row actions.", screen: screen("View location", "Sample location", "See the box or tray, the highlighted sample, and who moved it.", "Location path\nBox or tray\nChain of custody\nMoved by", "Close") },
      { id: "account", label: "Client account link", description: "Open the linked client account in SideView01.", screen: screen("Client account", "Client account", "View the account, laboratories, contacts, and samples in the side view.", "Account\nLaboratories\nContacts\nSamples\nClose", "Close") },
    ],
    edges: [
      { source: "storage", target: "place", label: "Click a storage location" },
      { source: "place", target: "storage", label: "Show samples" },
      { source: "storage", target: "move", label: "Click Move sample" },
      { source: "move", target: "storage", label: "Move samples" },
      { source: "storage", target: "sample", label: "Click Accession ID" },
      { source: "storage", target: "location", label: "Click View location" },
      { source: "storage", target: "account", label: "Click client name" },
    ],
  },
  pathWorkflow("instruments-registry", "Sequence Instruments", "Registry", "Add an instrument", "Name, model, interface, and place for an instrument that is ready to run.", ["Name the instrument", "Qualify the interface", "Mark it ready"]),
  pathWorkflow("instruments-queue", "Sequence Instruments", "Queue", "Submit a sequence", "Prepare a sequence and send it to the adapter.", ["Choose samples", "Build the sequence", "Submit to the adapter"]),
  pathWorkflow("instruments-acquire", "Sequence Instruments", "Acquisition", "Store a confirmed run", "Keep the run the acquisition service has confirmed.", ["Confirm the run", "Store the chromatogram"]),
  pathWorkflow("instruments-review", "Sequence Instruments", "Review", "Review a chromatogram", "Read peaks and provenance on a stored chromatogram.", ["Open the chromatogram", "Check the peaks", "Accept the provenance"]),
  pathWorkflow("resources-patients", "Lab Resources", "Patients", "Open a patient", "Find the person the laboratory tests or treats.", ["Find the person", "Open the record"]),
  pathWorkflow("resources-inventory", "Lab Resources", "Inventory", "Record stock on hand", "See the materials the laboratory keeps.", ["Find the material", "Record what is on hand"]),
  pathWorkflow("resources-sites", "Lab Resources", "Laboratories & sites", "Record a site", "Keep the sites that belong to this laboratory.", ["Open the site", "Record what belongs there"]),
  pathWorkflow("resources-storage", "Lab Resources", "Storage locations", "Record a storage place", "Name where a sample or a material sits.", ["Name the place", "Record what sits there"]),
  pathWorkflow("resources-lots", "Lab Resources", "Lots & materials", "Open a lot", "Keep the lot and the material it belongs to.", ["Open the lot", "Record the material"]),
  pathWorkflow("resources-reference", "Lab Resources", "Shared reference data", "Update a shared list", "Change a list the laboratory shares across sites.", ["Open the list", "Update the shared value"]),
  pathWorkflow("crm-account", "Sequence CRM", "Accounts", "Open an account", "The account, its people, and the laboratory work under that name.", ["Open the account", "Keep the accounts list on the left", "Read the account in the tab view"]),
  pathWorkflow("crm-contact", "Sequence CRM", "Accounts", "Add a contact", "A person on the account.", ["Find the person", "Add them to the account"]),
  pathWorkflow("crm-agreement", "Sequence CRM", "Accounts", "File an agreement", "An agreement stays with the account.", ["Open the account", "File the agreement"]),
  pathWorkflow("crm-health", "Sequence CRM", "Accounts", "Read account health", "Holds, denials, issues, and overdue tasks on the account.", ["Open health", "Open the account"]),
  pathWorkflow("crm-case", "Sequence CRM", "Cases", "Open a case", "Work that is due for a client.", ["Open the case", "Record what is due"]),
  pathWorkflow("crm-activity", "Sequence CRM", "Cases", "Record activity", "What happened on the case.", ["Open the case", "Record the activity"]),
  pathWorkflow("crm-issue", "Sequence CRM", "Cases", "Link an issue", "A quality issue stays with the case.", ["Open the case", "Link the issue"]),
  pathWorkflow("crm-marketing", "Sequence CRM", "Marketing", "Move an opportunity", "Work moving through the laboratory.", ["Open the opportunity", "Move it forward"]),
  pathWorkflow("crm-growth", "Sequence CRM", "Growth Hub", "Read where the book can grow", "The book of business, in one place.", ["Open the book", "Read the next opening"]),
  pathWorkflow("crm-inbox", "Sequence CRM", "Inbox", "Read a message", "A message with a person on a client account.", ["Open the message", "Read it on the account"]),
  pathWorkflow("crm-reply", "Sequence CRM", "Inbox", "Reply to a message", "The reply stays with the account.", ["Open the message", "Send the reply"]),
  pathWorkflow("compliance-deviation", "Sequence Compliance", "Deviations", "Work a deviation", "A deviation stays with the sample, from report through close.", ["Report", "Contain", "Investigate", "Disposition", "Close"]),
  pathWorkflow("compliance-capa", "Sequence Compliance", "CAPA", "Close a CAPA", "The action and the effectiveness check stay with the source.", ["Plan", "Record evidence", "Check effectiveness", "Close"]),
  pathWorkflow("compliance-document", "Sequence Compliance", "Documents", "Issue a controlled document", "A version is reviewed, approved, and issued.", ["Revise", "Approve", "Issue"]),
  pathWorkflow("compliance-change", "Sequence Compliance", "Changes", "Release a change", "A method, instrument, or workflow change, from proposal to close.", ["Propose", "Assess impact", "Approve", "Implement", "Close"]),
  pathWorkflow("compliance-audit", "Sequence Compliance", "Audits", "Close an audit finding", "The finding stays with the audit.", ["Schedule", "Record findings", "Close the finding"]),
  pathWorkflow("revenue-capture", "Sequence Revenue", "Claims", "Capture a charge", "The charge starts from the accession.", ["Open the accession", "Capture the charge"]),
  pathWorkflow("revenue-claim", "Sequence Revenue", "Claims", "Submit a claim", "The claim moves from the charge to submission.", ["Open the claim", "Submit it"]),
  pathWorkflow("revenue-exception", "Sequence Revenue", "Exceptions", "Clear a blocked charge", "What is blocked until someone acts.", ["Open the blocked charge", "Clear the exception"]),
  pathWorkflow("revenue-payment", "Sequence Revenue", "Cash", "Post a payment", "What was paid on the charge.", ["Open the charge", "Post the payment"]),
  pathWorkflow("revenue-denial", "Sequence Revenue", "Cash", "Work a denial", "What was refused, on the same charge.", ["Open the denial", "Record the next action"]),
  pathWorkflow("revenue-ar", "Sequence Revenue", "Cash", "Review what is owed", "Aging that still belongs to the account.", ["Open the balance", "Read what is owed"]),
  pathWorkflow("revenue-performance", "Sequence Revenue", "Performance", "Read the money pattern", "The pattern behind claims, denials, and cash.", ["Open performance", "Read the pattern"]),
  pathWorkflow("insights-brief", "Sequence Insights", "Briefing", "Read the operating picture", "Accounts, laboratory work, revenue, and pipeline on one page.", ["Open the briefing", "Read the figures"]),
  pathWorkflow("insights-ask", "Sequence Insights", "Briefing", "Ask from the briefing", "The chat answers only from the briefing text.", ["Ask", "Answer from that text"]),
  pathWorkflow("connect-channel", "Sequence Connect", "EHR Integration", "Open a channel", "A connection to a system that exchanges lab data.", ["Choose the system", "Open the channel"]),
  pathWorkflow("connect-mapping", "Sequence Connect", "EHR Integration", "Map a message", "The message fields stay with the channel.", ["Open the message", "Map the fields"]),
  pathWorkflow("connect-failure", "Sequence Connect", "EHR Integration", "Clear a failed delivery", "A delivery that still needs a person.", ["Open the failure", "Send it again or hold it"]),
  pathWorkflow("connect-instrument", "Sequence Connect", "Instrument Manager", "See a connected instrument", "An instrument on this lab instance.", ["Open Connected instruments", "Open the instrument", "Read the connection"]),
  pathWorkflow("connect-catalog", "Sequence Connect", "Instrument Manager", "Review every instrument", "The catalog, with the lab name, type, and manufacturer.", ["Open All instruments", "Filter the list", "Read the lab name, type, and manufacturer"]),
  pathWorkflow("connect-app", "Sequence Connect", "App connectors", "Connect an app", "A known app connected by API.", ["Choose the app", "Connect it"]),
  pathWorkflow("murmur-move", "Murmur", "Migration Engine", "Move one table", "A laboratory database moves onto Sequence one table at a time.", ["Choose the template", "Connect the database", "Move one table"]),
  pathWorkflow("reports-design", "Report Studio", "Report Designer", "Send a designed report", "Design a report, send it, and keep what went out.", ["Design the report", "Send it", "Keep what went out"]),
];

export function systemWorkflowTree(): { module: string; submodules: { name: string; workflows: SystemWorkflowDefinition[] }[] }[] {
  const modules: string[] = [];
  for (const workflow of SYSTEM_WORKFLOWS) {
    if (!modules.includes(workflow.module)) modules.push(workflow.module);
  }
  return modules.map((module) => {
    const rows = SYSTEM_WORKFLOWS.filter((workflow) => workflow.module === module);
    const names: string[] = [];
    for (const workflow of rows) {
      if (!names.includes(workflow.submodule)) names.push(workflow.submodule);
    }
    return {
      module,
      submodules: names.map((name) => ({
        name,
        workflows: rows.filter((workflow) => workflow.submodule === name),
      })),
    };
  });
}
