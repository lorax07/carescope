import { useEffect, useRef, type ReactNode } from "react";

export function MurmurTui({
  title,
  lines,
  placeholder = "",
  action,
  children,
  className,
  follow = false,
}: {
  title: string;
  lines: string[];
  placeholder?: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  follow?: boolean;
}) {
  const output = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (follow && output.current) output.current.scrollTop = output.current.scrollHeight;
  }, [follow, lines]);
  return (
    <div className={className ? `murmur-tui ${className}` : "murmur-tui"}>
      <header>
        <strong>{title}</strong>
        {action}
      </header>
      <pre ref={output} aria-live="polite">{lines.length ? lines.join("\n") : placeholder}</pre>
      {children}
    </div>
  );
}
