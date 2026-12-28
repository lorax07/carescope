import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Filter01 } from "../../components/Filter01";
import { crmCanWrite, logCommunication, useCrm, type CommunicationKind } from "../../crm";
import { ClientAvatar } from "./clientStudio";
import { InboxChannelMark } from "./InboxChannelMark";
import { CrmCasesTabs } from "./CrmCasesTabs";
import { CrmModuleTitle, CrmShell } from "./CrmShell";
import { CrmAccountLink } from "./CrmRecordStrip";
import {
  attachmentNote,
  buildInboxThreads,
  followUpDraft,
  formalTone,
  latestActivity,
  messageStamp,
  relativeAge,
  smartReply,
  statusDraft,
  summarizeThread,
  threadMatches,
  unreadCount,
  type InboxThread,
} from "./inboxStudio";

const PLATFORMS: { id: "all" | CommunicationKind; label: string }[] = [
  { id: "all", label: "All Platforms" },
  { id: "email", label: "Email" },
  { id: "call", label: "Call" },
  { id: "meeting", label: "Meeting" },
  { id: "note", label: "Note" },
];

const ACTIONS = [
  { id: "reply", label: "Smart Reply", tone: "is-lilac" },
  { id: "tone", label: "Tone Adjustment", tone: "is-rose" },
  { id: "follow", label: "Follow-Up Suggestions", tone: "is-amber" },
  { id: "summary", label: "Message Summarization", tone: "is-mint" },
  { id: "files", label: "Suggested Attachments", tone: "is-peach" },
  { id: "status", label: "Automated Status Updates", tone: "is-violet" },
] as const;

function InboxActionIcon({ id }: { id: (typeof ACTIONS)[number]["id"] }) {
  const common = {
    viewBox: "0 0 24 24",
    width: 12,
    height: 12,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  if (id === "reply") {
    return (
      <svg {...common}>
        <path d="M5 6.5h14v8.2H9.2L5 18.2V6.5Z" />
        <path d="M8.4 10.2h7.2M8.4 13h4.6" />
      </svg>
    );
  }
  if (id === "tone") {
    return (
      <svg {...common}>
        <path d="M5 8h14M5 12h14M5 16h14" />
        <circle cx="9" cy="8" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="15" cy="12" r="1.5" fill="currentColor" stroke="none" />
        <circle cx="11" cy="16" r="1.5" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === "follow") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="7.2" />
        <path d="M12 8.2v4.1l2.6 1.6" />
      </svg>
    );
  }
  if (id === "summary") {
    return (
      <svg {...common}>
        <path d="M7 5.5h10v13H7z" />
        <path d="M9.2 9h5.6M9.2 12h5.6M9.2 15h3.4" />
      </svg>
    );
  }
  if (id === "files") {
    return (
      <svg {...common}>
        <path d="M8.2 12.4 13.6 7a2.4 2.4 0 0 1 3.4 3.4l-6.6 6.6a3.3 3.3 0 0 1-4.7-4.7l6.2-6.2" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <path d="M6.2 12a5.8 5.8 0 0 1 9.7-4.3" />
      <path d="M16.2 5.4v3.2h-3.2" />
      <path d="M17.8 12a5.8 5.8 0 0 1-9.7 4.3" />
      <path d="M7.8 18.6v-3.2h3.2" />
    </svg>
  );
}

function snippet(thread: InboxThread): string {
  const body = thread.messages.at(-1)?.body ?? "";
  return body.length > 72 ? `${body.slice(0, 69)}...` : body;
}

export function CrmInboxPage() {
  const { overlay, contacts, accounts } = useCrm();
  const canWrite = crmCanWrite();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [platforms, setPlatforms] = useState<CommunicationKind[]>([]);
  const [draft, setDraft] = useState("");
  const [summary, setSummary] = useState("");
  const [starred, setStarred] = useState<string[]>(["acc-helix:m.brooks@helix.example", "acc-northwind:c.ibarra@northwind.example"]);
  const [pinned, setPinned] = useState<string[]>([]);
  const [read, setRead] = useState<string[]>([]);
  const now = useMemo(() => new Date(), []);

  const threads = useMemo(
    () =>
      buildInboxThreads(
        contacts.map((contact) => ({
          id: contact.id,
          accountId: contact.accountId,
          name: contact.name,
          accountName: contact.accountName,
          role: contact.role,
          email: contact.email,
          phone: contact.phone,
        })),
        accounts.map((account) => ({
          id: account.id,
          industry: account.industry,
          agreements: account.agreements,
          activities: account.activities,
        })),
        overlay.communications,
      ),
    [accounts, contacts, overlay.communications],
  );
  const visible = threads.filter((thread) => threadMatches(thread, query, platforms));
  const requested = params.get("contact") || "";
  const selected = visible.find((thread) => thread.contactId === requested) ?? visible[0] ?? null;

  useEffect(() => {
    if (!selected) return;
    setRead((current) => (current.includes(selected.contactId) ? current : [...current, selected.contactId]));
  }, [selected]);

  function openThread(contactId: string) {
    const copy = new URLSearchParams(params);
    copy.set("contact", contactId);
    setParams(copy, { replace: true });
    setDraft("");
    setSummary("");
  }

  function applyAction(id: (typeof ACTIONS)[number]["id"]) {
    if (!selected) return;
    const account = accounts.find((item) => item.id === selected.accountId);
    const lastInbound = [...selected.messages].reverse().find((message) => message.direction === "in") ?? selected.messages.at(-1);
    const openTasks = overlay.tasks.filter((task) => task.accountId === selected.accountId && task.status !== "done").map((task) => task.title);
    if (id === "reply") setDraft(smartReply(lastInbound?.body ?? ""));
    if (id === "tone") setDraft((current) => formalTone(current || lastInbound?.body || ""));
    if (id === "follow") setDraft(followUpDraft(openTasks));
    if (id === "summary") setSummary(summarizeThread(selected.messages.map((message) => message.body)));
    if (id === "files") setDraft(attachmentNote(account?.agreements.map((item) => item.name) ?? []));
    if (id === "status") setDraft(statusDraft(latestActivity(account)));
  }

  function send() {
    if (!selected || !canWrite) return;
    const body = draft.trim();
    if (!body) return;
    logCommunication({
      accountId: selected.accountId,
      contactId: selected.contactId,
      kind: "email",
      subject: body.slice(0, 80),
      body,
    });
    setDraft("");
    setSummary("");
  }

  const ordered = [...visible].sort((a, b) => Number(pinned.includes(b.contactId)) - Number(pinned.includes(a.contactId)));

  return (
    <CrmShell studio title="Inbox" lede="Messages with the people on Sequence CRM accounts.">
      <div className="client-overview-head">
        <CrmModuleTitle title="Inbox" subtitle="Messages with the people on Sequence CRM accounts." sheet={<CrmCasesTabs current="inbox" />} />
      </div>
      <div className="inbox">
        <section className="inbox-thread" aria-label={selected ? `Conversation with ${selected.name}` : "Conversation"}>
          {selected ? (
            <>
              <header className="inbox-thread-head">
                <ClientAvatar name={selected.name} size={44} />
                <div>
                  <b>
                    {selected.name}
                    <InboxChannelMark channel={selected.channel} reach={selected.reach} />
                  </b>
                  <small>
                    {selected.industry} | Local time: {now.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
                  </small>
                </div>
                <button
                  type="button"
                  className={pinned.includes(selected.contactId) ? "is-on" : undefined}
                  aria-pressed={pinned.includes(selected.contactId)}
                  aria-label={pinned.includes(selected.contactId) ? "Unpin conversation" : "Pin conversation"}
                  onClick={() =>
                    setPinned((current) =>
                      current.includes(selected.contactId) ? current.filter((id) => id !== selected.contactId) : [...current, selected.contactId],
                    )
                  }
                >
                  ⌁
                </button>
                <button
                  type="button"
                  className={starred.includes(selected.contactId) ? "is-on" : undefined}
                  aria-pressed={starred.includes(selected.contactId)}
                  aria-label={starred.includes(selected.contactId) ? "Unstar conversation" : "Star conversation"}
                  onClick={() =>
                    setStarred((current) =>
                      current.includes(selected.contactId) ? current.filter((id) => id !== selected.contactId) : [...current, selected.contactId],
                    )
                  }
                >
                  ★
                </button>
              </header>
              <div className="inbox-log">
                {selected.messages.map((message, index) => {
                  const previous = selected.messages[index - 1];
                  const showTime = !previous || previous.at.slice(0, 16) !== message.at.slice(0, 16);
                  return (
                    <div key={message.id} className={message.direction === "out" ? "is-out" : "is-in"}>
                      {showTime ? <p className="inbox-stamp">{messageStamp(message.at)}</p> : null}
                      <p className={`inbox-bubble is-${message.direction}`}>{message.body}</p>
                    </div>
                  );
                })}
              </div>
              <div className="inbox-actions">
                {ACTIONS.map((action) => (
                  <button key={action.id} type="button" onClick={() => applyAction(action.id)}>
                    <i className={action.tone}><InboxActionIcon id={action.id} /></i>
                    <span>{action.label}</span>
                  </button>
                ))}
              </div>
              {summary ? <p className="inbox-summary">{summary}</p> : null}
              <form
                className="inbox-compose"
                onSubmit={(event) => {
                  event.preventDefault();
                  send();
                }}
              >
                <button
                  type="button"
                  aria-label="Suggest an attachment"
                  onClick={() => selected && setDraft(attachmentNote(accounts.find((item) => item.id === selected.accountId)?.agreements.map((item) => item.name) ?? []))}
                >
                  📎
                </button>
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Send message..."
                  aria-label={`Message ${selected.name}`}
                />
                <button type="submit" aria-label="Send message" disabled={!canWrite || !draft.trim()}>
                  ➤
                </button>
                <button type="button" aria-label="Draft a reply" onClick={() => applyAction("reply")}>
                  ✦
                </button>
              </form>
              <p className="inbox-footnote">
                <CrmAccountLink accountId={selected.accountId} title={selected.accountName}>{selected.accountName}</CrmAccountLink>
                {" · "}
                {selected.role}. Replies are saved on the Sequence CRM account.
              </p>
            </>
          ) : (
            <p className="client-empty">No conversations match this search.</p>
          )}
        </section>

        <div className="inbox-side">
        <section className="inbox-list" aria-label="All messages">
          <header>
            <h1>All messages</h1>
            <Filter01
              className="is-inline"
              label="Messages"
              placeholder="Search messages..."
              options={PLATFORMS.filter((item) => item.id !== "all").map((item) => ({ id: item.id, label: item.label, category: "Channel" }))}
              selected={platforms}
              onChange={(ids) => setPlatforms(ids.filter((id): id is CommunicationKind => id === "email" || id === "call" || id === "meeting" || id === "note"))}
              query={query}
              onQuery={setQuery}
            />
          </header>
          <ul>
            {ordered.map((thread) => {
              const unread = read.includes(thread.contactId) ? 0 : unreadCount(thread);
              const on = selected?.contactId === thread.contactId;
              return (
                <li key={thread.contactId}>
                  <button type="button" className={on ? "is-on" : undefined} aria-current={on ? "true" : undefined} onClick={() => openThread(thread.contactId)}>
                    <ClientAvatar name={thread.name} size={40} />
                    <span>
                      <b>
                        {thread.name}
                        <InboxChannelMark channel={thread.channel} reach={thread.reach} />
                      </b>
                      <small>{snippet(thread)}</small>
                    </span>
                    <span className="inbox-row-meta">
                      <time dateTime={thread.messages.at(-1)?.at}>{relativeAge(thread.messages.at(-1)?.at ?? "", now)}</time>
                      {starred.includes(thread.contactId) ? <em aria-label="Starred">★</em> : unread ? <i>{unread}</i> : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
        </div>
      </div>
    </CrmShell>
  );
}
