import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { CLI_OPENING } from "../workflowCli";
import { MurmurTui } from "./MurmurTui";

export type WorkflowCliReply = { lines: string[]; clear?: boolean };

const SUGGESTIONS = ["Build a sample testing workflow", "Build a result release workflow", "add review results", "help"];

export function WorkflowCli({ onCommand }: { onCommand: (input: string) => WorkflowCliReply }) {
  const [lines, setLines] = useState<string[]>(CLI_OPENING);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const history = useRef<string[]>([]);
  const cursor = useRef(-1);
  const timer = useRef<number | null>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (timer.current !== null) window.clearInterval(timer.current);
  }, []);

  function run(value: string) {
    const command = value.trim();
    if (!command || busy) return;
    history.current = [command, ...history.current.filter((item) => item !== command)].slice(0, 30);
    cursor.current = -1;
    setInput("");
    const reply = onCommand(command);
    if (reply.clear) {
      setLines(CLI_OPENING);
      return;
    }
    setLines((current) => [...current, "", `> ${command}`]);
    if (!reply.lines.length) return;
    setBusy(true);
    let index = 0;
    timer.current = window.setInterval(() => {
      const line = reply.lines[index];
      index += 1;
      if (line !== undefined) setLines((current) => [...current, line]);
      if (index >= reply.lines.length) {
        if (timer.current !== null) window.clearInterval(timer.current);
        timer.current = null;
        setBusy(false);
      }
    }, 60);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    run(input);
  }

  function recall(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    if (!history.current.length) return;
    event.preventDefault();
    const next = event.key === "ArrowUp" ? Math.min(history.current.length - 1, cursor.current + 1) : Math.max(-1, cursor.current - 1);
    cursor.current = next;
    setInput(next < 0 ? "" : history.current[next] ?? "");
  }

  return (
    <aside className="workflow-cli" aria-label="AI workflow builder">
      <MurmurTui
        className="workflow-cli-tui"
        title="AI workflow builder"
        lines={lines}
        follow
        action={<button type="button" className="btn btn-primary" disabled={busy} onClick={() => run("validate")}>Validate</button>}
      >
        <div className="workflow-cli-suggestions" aria-label="Suggested commands">
          {SUGGESTIONS.map((item) => (
            <button key={item} type="button" disabled={busy} onClick={() => { run(item); field.current?.focus(); }}>{item}</button>
          ))}
        </div>
        <form className="workflow-cli-input" onSubmit={submit}>
          <span aria-hidden="true">&gt;</span>
          <input
            ref={field}
            aria-label="Workflow command"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={recall}
            placeholder="Describe a workflow or type a command"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>Run</button>
        </form>
      </MurmurTui>
    </aside>
  );
}
