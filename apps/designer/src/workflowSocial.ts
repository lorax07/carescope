export const SOCIAL_TOPICS = [
  { id: "receive", label: "Receive" },
  { id: "testing", label: "Testing" },
  { id: "review", label: "Review" },
  { id: "compliance", label: "Compliance" },
  { id: "revenue", label: "Revenue" },
  { id: "connect", label: "Connect" },
  { id: "instruments", label: "Instruments" },
] as const;

export type SocialTopic = (typeof SOCIAL_TOPICS)[number]["id"];
export type SocialTab = "trending" | "topics" | "new" | "following" | "shared";

export type SocialComment = {
  id: string;
  author: string;
  body: string;
  at: string;
};

export type SocialPost = {
  id: string;
  title: string;
  summary: string;
  topic: SocialTopic;
  author: string;
  lab: string;
  shares: number;
  saves: number;
  comments: SocialComment[];
  sharedAt: string;
  mine: boolean;
  workflowId?: string;
};

export type SocialCard = SocialPost & {
  liked: boolean;
  savedByYou: boolean;
};

export type SocialState = {
  comments: Record<string, SocialComment[]>;
  shares: Record<string, number>;
  liked: string[];
  saved: string[];
  following: string[];
  published: SocialPost[];
};

const STORAGE_KEY = "carescope.workflow.social.v1";

function comment(id: string, author: string, body: string, at: string): SocialComment {
  return { id, author, body, at };
}

export const SOCIAL_FEED: SocialPost[] = [
  {
    id: "receipt-northline",
    title: "Electronic receipt with a temperature hold",
    summary: "Orders arrive, the seal and temperature are checked, and a warm shipment stops before accession.",
    topic: "receive",
    author: "A. Patel",
    lab: "Northline Labs",
    shares: 36,
    saves: 9,
    sharedAt: "2026-12-17T15:10:00.000Z",
    mine: false,
    comments: [
      comment("c1", "M. Chen", "We added the warm-shipment hold to our receive screen.", "2026-12-17T16:02:00.000Z"),
      comment("c2", "J. Okonkwo", "The seal check belongs on the same step.", "2026-12-17T18:40:00.000Z"),
    ],
  },
  {
    id: "testing-harbor",
    title: "Start Testing, with the run pinned",
    summary: "Samples, instrument, method, and solutions stay in one setup, and the run can stay open as a tab.",
    topic: "testing",
    author: "J. Okonkwo",
    lab: "Harbor Diagnostics",
    shares: 48,
    saves: 14,
    sharedAt: "2026-12-16T14:00:00.000Z",
    mine: false,
    comments: [
      comment("c3", "S. Brooks", "Pinning the run is what our evening shift needed.", "2026-12-16T19:12:00.000Z"),
      comment("c4", "L. Nguyen", "We cloned this and kept the method check.", "2026-12-17T13:05:00.000Z"),
      comment("c5", "A. Patel", "Sharing this with the testing leads.", "2026-12-18T15:22:00.000Z"),
    ],
  },
  {
    id: "review-cedar",
    title: "Review flags without leaving the accession",
    summary: "Holds and priority stay on the accession. Review happens in the workflow the team already opens.",
    topic: "review",
    author: "M. Chen",
    lab: "Cedar Clinical",
    shares: 22,
    saves: 7,
    sharedAt: "2026-12-18T13:30:00.000Z",
    mine: false,
    comments: [comment("c6", "R. Singh", "The flag stays visible after the reviewer moves on.", "2026-12-18T14:10:00.000Z")],
  },
  {
    id: "capa-westbridge",
    title: "CAPA that closes on the source record",
    summary: "Plan, evidence, and the effectiveness check stay with the deviation that opened the action.",
    topic: "compliance",
    author: "L. Nguyen",
    lab: "Westbridge",
    shares: 19,
    saves: 11,
    sharedAt: "2026-12-15T20:00:00.000Z",
    mine: false,
    comments: [
      comment("c7", "A. Patel", "The effectiveness check is the step we kept missing.", "2026-12-16T12:18:00.000Z"),
      comment("c8", "K. Alvarez", "We pointed the close step at the deviation.", "2026-12-16T21:44:00.000Z"),
    ],
  },
  {
    id: "claim-metropath",
    title: "Claim from the accession",
    summary: "The charge starts on the accession and the claim moves through submission without a second queue.",
    topic: "revenue",
    author: "R. Singh",
    lab: "MetroPath",
    shares: 27,
    saves: 6,
    sharedAt: "2026-12-14T16:20:00.000Z",
    mine: false,
    comments: [comment("c9", "M. Chen", "Charge capture on the accession removed a handoff.", "2026-12-15T11:02:00.000Z")],
  },
  {
    id: "channel-summit",
    title: "Retry a failed EHR delivery",
    summary: "A failed delivery stays on the channel. Someone sends it again or holds it, and the attempt is kept.",
    topic: "connect",
    author: "K. Alvarez",
    lab: "Summit Reference",
    shares: 15,
    saves: 4,
    sharedAt: "2026-12-18T11:05:00.000Z",
    mine: false,
    comments: [],
  },
  {
    id: "sequence-helix",
    title: "Build a sequence and send it",
    summary: "Choose the samples, build the sequence, and submit it to the adapter from the same workflow.",
    topic: "instruments",
    author: "S. Brooks",
    lab: "Helix Molecular",
    shares: 31,
    saves: 8,
    sharedAt: "2026-12-13T18:45:00.000Z",
    mine: false,
    comments: [
      comment("c10", "J. Okonkwo", "The adapter step is the one our night shift uses.", "2026-12-14T09:16:00.000Z"),
      comment("c11", "S. Brooks", "Updated the sequence check after a bad rack.", "2026-12-17T17:28:00.000Z"),
    ],
  },
  {
    id: "deviation-northline",
    title: "Deviation that stays with the sample",
    summary: "Report, contain, investigate, and close, without the deviation leaving the accession it started on.",
    topic: "compliance",
    author: "A. Patel",
    lab: "Northline Labs",
    shares: 12,
    saves: 5,
    sharedAt: "2026-12-12T15:00:00.000Z",
    mine: false,
    comments: [comment("c12", "L. Nguyen", "Containment before investigation matches how we train.", "2026-12-13T14:40:00.000Z")],
  },
  {
    id: "release-yours",
    title: "Saturday release check",
    summary: "A short release path for the weekend bench: priority, review, and the report that goes out.",
    topic: "review",
    author: "You",
    lab: "Your lab",
    shares: 3,
    saves: 1,
    sharedAt: "2026-12-18T02:15:00.000Z",
    mine: true,
    comments: [comment("c13", "J. Okonkwo", "The weekend path is short enough to follow.", "2026-12-18T12:48:00.000Z")],
  },
];

export function defaultSocialState(): SocialState {
  return {
    comments: {},
    shares: {},
    liked: [],
    saved: [],
    following: ["A. Patel"],
    published: [],
  };
}

export function socialCards(state: SocialState): SocialCard[] {
  return [...SOCIAL_FEED, ...state.published].map((post) => ({
    ...post,
    comments: [...post.comments, ...(state.comments[post.id] ?? [])],
    shares: post.shares + (state.shares[post.id] ?? 0),
    saves: post.saves + (state.saved.includes(post.id) ? 1 : 0),
    liked: state.liked.includes(post.id),
    savedByYou: state.saved.includes(post.id),
  }));
}

export function engagement(post: Pick<SocialPost, "shares" | "saves" | "comments">): number {
  return post.shares + post.saves + post.comments.length * 2;
}

export function filterSocial(
  posts: SocialCard[],
  tab: SocialTab,
  topic: SocialTopic | "",
  query: string,
  following: readonly string[],
): SocialCard[] {
  const needle = query.trim().toLowerCase();
  const rows = posts.filter((post) => {
    if (tab === "following" && !following.includes(post.author)) return false;
    if (tab === "shared" && !post.mine) return false;
    if (tab === "topics" && topic && post.topic !== topic) return false;
    if (!needle) return true;
    const text = `${post.title} ${post.summary} ${post.author} ${post.lab} ${post.topic}`.toLowerCase();
    return text.includes(needle);
  });
  if (tab === "new" || tab === "shared") {
    return [...rows].sort((a, b) => b.sharedAt.localeCompare(a.sharedAt));
  }
  return [...rows].sort((a, b) => engagement(b) - engagement(a) || b.sharedAt.localeCompare(a.sharedAt));
}

export function topicLabel(topic: SocialTopic): string {
  return SOCIAL_TOPICS.find((item) => item.id === topic)?.label ?? topic;
}

function withId(ids: string[], id: string, on: boolean): string[] {
  return on ? [...ids.filter((item) => item !== id), id] : ids.filter((item) => item !== id);
}

export function addComment(state: SocialState, postId: string, comment: SocialComment): SocialState {
  const body = comment.body.trim();
  if (!body) return state;
  return {
    ...state,
    comments: {
      ...state.comments,
      [postId]: [...(state.comments[postId] ?? []), { ...comment, body }],
    },
  };
}

export function sharePost(state: SocialState, postId: string): SocialState {
  return { ...state, shares: { ...state.shares, [postId]: (state.shares[postId] ?? 0) + 1 } };
}

export function toggleLike(state: SocialState, postId: string): SocialState {
  const on = !state.liked.includes(postId);
  return { ...state, liked: withId(state.liked, postId, on) };
}

export function toggleSave(state: SocialState, postId: string): SocialState {
  const on = !state.saved.includes(postId);
  return { ...state, saved: withId(state.saved, postId, on) };
}

export function toggleFollow(state: SocialState, author: string): SocialState {
  const on = !state.following.includes(author);
  return { ...state, following: withId(state.following, author, on) };
}

export function publishWorkflow(state: SocialState, post: SocialPost): SocialState {
  return { ...state, published: [post, ...state.published.filter((item) => item.id !== post.id)] };
}

export function loadSocial(storage: Pick<Storage, "getItem"> | undefined = globalThis.localStorage): SocialState {
  const fallback = defaultSocialState();
  if (!storage) return fallback;
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw) as Partial<SocialState>;
    return {
      comments: parsed.comments ?? {},
      shares: parsed.shares ?? {},
      liked: parsed.liked ?? [],
      saved: parsed.saved ?? [],
      following: parsed.following ?? fallback.following,
      published: parsed.published ?? [],
    };
  } catch {
    return fallback;
  }
}

export function saveSocial(state: SocialState, storage: Pick<Storage, "setItem"> | undefined = globalThis.localStorage): void {
  storage?.setItem(STORAGE_KEY, JSON.stringify(state));
}
