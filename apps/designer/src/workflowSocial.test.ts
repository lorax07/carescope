import { describe, expect, it } from "vitest";
import {
  addComment,
  defaultSocialState,
  filterSocial,
  publishWorkflow,
  sharePost,
  socialCards,
  toggleFollow,
  toggleSave,
  type SocialPost,
} from "./workflowSocial";

describe("workflow social feed", () => {
  const state = defaultSocialState();
  const cards = socialCards(state);

  it("ranks trending by comments, shares, and saves", () => {
    const trending = filterSocial(cards, "trending", "", "", state.following);
    expect(trending[0]?.title).toBe("Start Testing, with the run pinned");
    expect(trending.map((post) => post.id)).toContain("receipt-northline");
  });

  it("filters topics and keeps following to people you follow", () => {
    expect(filterSocial(cards, "topics", "compliance", "", state.following).map((post) => post.topic)).toEqual([
      "compliance",
      "compliance",
    ]);
    expect(filterSocial(cards, "following", "", "", state.following).every((post) => post.author === "A. Patel")).toBe(true);
    expect(filterSocial(cards, "shared", "", "", state.following).every((post) => post.mine)).toBe(true);
  });

  it("adds a comment, a share, and a workflow you publish", () => {
    const commented = addComment(state, "channel-summit", {
      id: "new",
      author: "You",
      body: "  We held the message and sent it again.  ",
      at: "2026-12-18T18:00:00.000Z",
    });
    const shared = sharePost(commented, "channel-summit");
    const saved = toggleSave(shared, "channel-summit");
    const card = socialCards(saved).find((post) => post.id === "channel-summit");
    expect(card?.comments.at(-1)?.body).toBe("We held the message and sent it again.");
    expect(card?.shares).toBe(16);
    expect(card?.saves).toBe(5);
    expect(card?.savedByYou).toBe(true);

    const post: SocialPost = {
      id: "mine-1",
      title: "Rack check before testing",
      summary: "Confirm the rack before the run starts.",
      topic: "testing",
      author: "You",
      lab: "North Lab",
      shares: 1,
      saves: 0,
      comments: [],
      sharedAt: "2026-12-18T19:00:00.000Z",
      mine: true,
      workflowId: "wf-1",
    };
    const published = publishWorkflow(saved, post);
    const yours = filterSocial(socialCards(published), "shared", "", "", published.following);
    expect(yours[0]?.title).toBe("Rack check before testing");
    expect(toggleFollow(published, "A. Patel").following).not.toContain("A. Patel");
  });
});
