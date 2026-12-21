import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { NavIcon } from "../navIcons";
import { readLimsSession } from "../limsSession";
import { workflowService } from "../platform";
import {
  SOCIAL_TOPICS,
  addComment,
  filterSocial,
  loadSocial,
  publishWorkflow,
  saveSocial,
  sharePost,
  socialCards,
  toggleFollow,
  toggleLike,
  toggleSave,
  topicLabel,
  type SocialCard,
  type SocialState,
  type SocialTab,
  type SocialTopic,
} from "../workflowSocial";
import { ModuleHeader } from "./ModuleHeader";

const TABS: { id: SocialTab; label: string }[] = [
  { id: "trending", label: "Trending" },
  { id: "topics", label: "Topics" },
  { id: "new", label: "New" },
  { id: "following", label: "Following" },
  { id: "shared", label: "Shared" },
];

const TOPIC_ICON: Record<SocialTopic, string> = {
  receive: "home",
  testing: "testing",
  review: "review",
  compliance: "quality",
  revenue: "billing",
  connect: "connect",
  instruments: "instruments",
};

function when(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function StatIcon({ kind }: { kind: "comment" | "share" | "save" }) {
  if (kind === "comment") {
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <path d="M3 3.5h10v7H6.2L3 13V3.5Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === "share") {
    return (
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
        <circle cx="4" cy="8" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="12" cy="4.2" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="12" cy="11.8" r="1.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="m5.5 7.2 5-2.3M5.5 8.8l5 2.3" fill="none" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M4 3.5h8v10l-4-2.2-4 2.2v-10Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function WorkflowSocialPage() {
  const session = readLimsSession();
  const you = session?.displayName || session?.username || "You";
  const lab = session?.labName || "Your lab";
  const [state, setState] = useState<SocialState>(() => loadSocial());
  const [tab, setTab] = useState<SocialTab>("trending");
  const [topic, setTopic] = useState<SocialTopic | "">("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("testing-harbor");
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [composer, setComposer] = useState(false);
  const [shareTitle, setShareTitle] = useState("");
  const [shareSummary, setShareSummary] = useState("");
  const [shareTopic, setShareTopic] = useState<SocialTopic>("testing");
  const [shareWorkflowId, setShareWorkflowId] = useState("");
  const workflows = useMemo(() => workflowService.list().filter((workflow) => !workflow.isTemplate), []);
  const cards = useMemo(() => socialCards(state), [state]);
  const visible = useMemo(
    () => filterSocial(cards, tab, topic, query, state.following),
    [cards, tab, topic, query, state.following],
  );
  const selected = visible.find((post) => post.id === selectedId) ?? null;

  function update(next: SocialState, message = "") {
    setState(next);
    saveSocial(next);
    if (message) setNote(message);
  }

  function open(post: SocialCard) {
    setSelectedId(post.id);
    setDraft("");
  }

  function publish(event: FormEvent) {
    event.preventDefault();
    const title = shareTitle.trim();
    if (!title) return;
    const id = `share-${crypto.randomUUID()}`;
    const post = {
      id,
      title,
      summary: shareSummary.trim() || "Shared from this lab.",
      topic: shareTopic,
      author: you,
      lab,
      shares: 1,
      saves: 0,
      comments: [],
      sharedAt: new Date().toISOString(),
      mine: true,
      workflowId: shareWorkflowId || undefined,
    };
    update(publishWorkflow(state, post), `Shared “${title}”.`);
    setSelectedId(id);
    setTab("shared");
    setComposer(false);
    setShareTitle("");
    setShareSummary("");
    setShareWorkflowId("");
  }

  return (
    <div className="page workflow-social">
      <ModuleHeader
        name="design"
        title="Workflows"
        subtitle="Workflows labs have shared. Comment, save, and pass one on."
        action={
          <button type="button" className="btn btn-primary" onClick={() => setComposer((open) => !open)}>
            Share a workflow
          </button>
        }
      />

      <div className="workflow-social-tools">
        <nav className="subtab01" role="tablist" aria-label="Workflow feed">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? "is-on" : undefined}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <label>
          <span className="sr-only">Search shared workflows</span>
          <input type="search" value={query} placeholder="Search workflows" onChange={(event) => setQuery(event.target.value)} />
        </label>
      </div>

      {tab === "topics" ? (
        <div className="workflow-topic-row" role="tablist" aria-label="Topics">
          <button type="button" role="tab" aria-selected={topic === ""} className={topic === "" ? "is-on" : undefined} onClick={() => setTopic("")}>
            All topics
          </button>
          {SOCIAL_TOPICS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={topic === item.id}
              className={topic === item.id ? "is-on" : undefined}
              onClick={() => setTopic(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      {composer ? (
        <form className="workflow-share-form" onSubmit={publish}>
          <div>
            <h2>Share a workflow</h2>
            <p>Pick one you built, or describe a workflow other labs can use.</p>
          </div>
          <label>
            Workflow
            <select
              value={shareWorkflowId}
              onChange={(event) => {
                const id = event.target.value;
                setShareWorkflowId(id);
                const workflow = workflows.find((item) => item.id === id);
                if (!workflow) return;
                setShareTitle(workflow.name);
                setShareSummary(workflow.description || "");
              }}
            >
              <option value="">Choose a workflow you built</option>
              {workflows.map((workflow) => (
                <option key={workflow.id} value={workflow.id}>
                  {workflow.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Title
            <input value={shareTitle} onChange={(event) => setShareTitle(event.target.value)} required />
          </label>
          <label>
            What it does
            <textarea value={shareSummary} onChange={(event) => setShareSummary(event.target.value)} rows={3} />
          </label>
          <label>
            Topic
            <select value={shareTopic} onChange={(event) => setShareTopic(event.target.value as SocialTopic)}>
              {SOCIAL_TOPICS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <div className="workflow-share-actions">
            <button type="submit" className="btn btn-primary">Share</button>
            <button type="button" className="btn" onClick={() => setComposer(false)}>Cancel</button>
          </div>
        </form>
      ) : null}

      {note ? <p className="workflow-social-note" role="status">{note}</p> : null}

      <div className={`workflow-social-board${selected ? " is-open" : ""}`}>
        <div className="workflow-social-grid">
          {visible.length === 0 ? <p className="workflow-social-empty">Nothing in this view yet.</p> : null}
          {visible.map((post) => (
            <article key={post.id} className={`social-wf-card${selected?.id === post.id ? " is-on" : ""}`}>
              <button type="button" className="social-wf-open" onClick={() => open(post)}>
                <span className={`social-wf-icon is-${post.topic}`}>
                  <NavIcon name={TOPIC_ICON[post.topic]} />
                </span>
                <span className="social-wf-copy">
                  <strong>{post.title}</strong>
                  <small>{post.author} · {post.lab}</small>
                  <p>{post.summary}</p>
                </span>
              </button>
              <div className="social-wf-stats">
                <button type="button" aria-label={`${post.comments.length} comments on ${post.title}`} onClick={() => open(post)}>
                  <StatIcon kind="comment" />
                  {post.comments.length}
                </button>
                <button
                  type="button"
                  aria-label={`Share ${post.title}, ${post.shares} shares`}
                  onClick={() => update(sharePost(state, post.id), `Shared “${post.title}”.`)}
                >
                  <StatIcon kind="share" />
                  {post.shares}
                </button>
                <button
                  type="button"
                  className={post.savedByYou ? "is-on" : undefined}
                  aria-pressed={post.savedByYou}
                  aria-label={`${post.savedByYou ? "Saved" : "Save"} ${post.title}`}
                  onClick={() => update(toggleSave(state, post.id))}
                >
                  <StatIcon kind="save" />
                  {post.saves}
                </button>
              </div>
            </article>
          ))}
        </div>

        {selected ? (
          <aside className="social-wf-thread" aria-label={selected.title}>
            <header>
              <span className={`social-wf-icon is-${selected.topic}`}>
                <NavIcon name={TOPIC_ICON[selected.topic]} />
              </span>
              <div>
                <h2>{selected.title}</h2>
                <p>{selected.author} · {selected.lab} · {topicLabel(selected.topic)}</p>
              </div>
              <button type="button" className="btn" onClick={() => setSelectedId("")} aria-label="Close workflow">
                Close
              </button>
            </header>
            <p>{selected.summary}</p>
            <div className="social-wf-thread-actions">
              <button type="button" className="btn" onClick={() => update(sharePost(state, selected.id), `Shared “${selected.title}”.`)}>
                Share · {selected.shares}
              </button>
              <button
                type="button"
                className={selected.liked ? "btn is-on" : "btn"}
                aria-pressed={selected.liked}
                onClick={() => update(toggleLike(state, selected.id))}
              >
                {selected.liked ? "Liked" : "Like"}
              </button>
              <button
                type="button"
                className="btn"
                aria-pressed={state.following.includes(selected.author)}
                onClick={() => update(toggleFollow(state, selected.author), state.following.includes(selected.author) ? `Unfollowed ${selected.author}.` : `Following ${selected.author}.`)}
              >
                {state.following.includes(selected.author) ? "Following" : "Follow"}
              </button>
              {selected.workflowId ? <Link className="btn" to={`/app/workflows/${selected.workflowId}`}>Open designer</Link> : <Link className="btn" to="/app/design/library">Open Library</Link>}
            </div>
            <h3>{selected.comments.length} comment{selected.comments.length === 1 ? "" : "s"}</h3>
            <ul>
              {selected.comments.map((item) => (
                <li key={item.id}>
                  <b>{item.author}</b>
                  <small>{when(item.at)} CT</small>
                  <p>{item.body}</p>
                </li>
              ))}
            </ul>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const body = draft.trim();
                if (!body) return;
                update(addComment(state, selected.id, { id: crypto.randomUUID(), author: you, body, at: new Date().toISOString() }));
                setDraft("");
              }}
            >
              <label>
                Comment
                <textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} placeholder="Add a comment" />
              </label>
              <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>Post comment</button>
            </form>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
