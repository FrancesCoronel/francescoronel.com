import { HEADSHOT } from "./metadata";
import { BLUESKY_DID, BLUESKY_HANDLE, type DiscussionComment, type DiscussionResponse } from "./discussion";

/**
 * Sample discussion for previewing the "Join the Conversation" section.
 * Open any post on a preview deployment or local build with
 * `?discussion=mock`; production ignores it. Everyone here is made up.
 */

const frances = { handle: BLUESKY_HANDLE, displayName: "Frances Coronel", avatar: HEADSHOT.src, isFrances: true };

function sample(id: string, author: DiscussionComment["author"], text: string, createdAt: string, likeCount: number, replies: DiscussionComment[] = []): DiscussionComment {
  return {
    uri: `at://${author.isFrances ? BLUESKY_DID : "did:plc:sample"}/app.bsky.feed.post/${id}`,
    url: `https://bsky.app/profile/${author.handle}`,
    author,
    segments: [{ text }],
    createdAt,
    likeCount,
    replies,
  };
}

const person = (handle: string, displayName: string) => ({ handle, displayName, isFrances: false });

export const MOCK_DISCUSSION: DiscussionResponse = {
  bluesky: {
    url: `https://bsky.app/profile/${BLUESKY_HANDLE}`,
    likeCount: 48,
    repostCount: 9,
    replyCount: 5,
    comments: [
      sample(
        "m1",
        person("maria.example.com", "María Sánchez"),
        "The bit about agent observability is so real. We kept shipping demos until we could actually trace what the agent did. Saving this for my team.",
        "2026-12-10T16:02:00Z",
        14,
        [
          sample("m1a", frances, "Tracing first, demo second! Would love to hear what tooling you landed on.", "2026-12-10T17:30:00Z", 6, [
            sample("m1b", person("maria.example.com", "María Sánchez"), "Mostly OpenTelemetry plus a lot of Slack alerts. Writing it up soon!", "2026-12-10T18:05:00Z", 2),
          ]),
        ]
      ),
      {
        ...sample("m2", person("devon.example.com", "Devon Park"), "Great recap. I wrote up my notes from the same week too: ", "2026-12-10T19:12:00Z", 5),
        segments: [
          { text: "Great recap. I wrote up my notes from the same week too: " },
          { text: "example.com/notes", href: "https://example.com" },
        ],
      },
      sample("m3", person("sam.example.com", "Sam Rivera"), "Bookmarking this for our next platform sync. 🙌🏽", "2026-12-11T08:45:00Z", 1),
    ],
  },
  mentions: [
    sample("m4", person("reads.example.com", "Weekend Tech Reads"), "This week's pick: a sharp look at what agents in production really need.", "2026-12-11T09:00:00Z", 3),
  ],
  links: {
    linkedin: "https://www.linkedin.com/in/francescoronel",
    substack: "https://substack.com",
  },
};
