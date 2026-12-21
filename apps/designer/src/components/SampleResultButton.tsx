import { isResulted, type SampleRecord } from "../samples";

export function SampleResultButton({
  sample,
  label = "View Results",
  onOpen,
}: {
  sample: SampleRecord;
  label?: string;
  onOpen: (sample: SampleRecord) => void;
}) {
  if (!isResulted(sample)) return null;
  return (
    <button
      type="button"
      className="btn btn-mini"
      onClick={(event) => {
        event.stopPropagation();
        onOpen(sample);
      }}
    >
      {label}
    </button>
  );
}
