import { afterEach, describe, expect, it, vi } from "vitest";
import { generateKeyPairSync, createVerify } from "node:crypto";
import {
  fetchGeminiNotes,
  notesConfig,
  notesQuery,
  parseGeminiNotes,
  serviceAccountAssertion,
  sharedWith,
} from "./gemini-notes";

// Shaped like Google's Markdown export of a "Notes by Gemini" doc, with made-up content
const DOC = `# **✍️ Quick notes**

## **30-Minute Mentoring Call — Frances Coronel \\<\\> Ana Test**

Quick summary that should be skipped.

## **Next steps**

  - Quick-notes step that should be skipped.

# **📝 Full notes**

### **Summary**

Ana and Frances talked about **resume** strategy.

**Interviews**
Practice with [agents](https://example.com/x) \\- not LeetCode.

### **Decisions**

  - Something decided.

### **Next steps**

  - \\[Frances Coronel\\] Share link: Send the fellowship link.
  - \\[Ana Test\\] Update resume: Lead with real impact.

### **Details**

**Background**: Long details that should be skipped.

*You should review Gemini's notes to make sure they're accurate.*

# **📖 Transcript**

### **Summary**

Transcript text that must never show.
`;

const KEYS = generateKeyPairSync("rsa", { modulusLength: 2048 });
const PRIVATE_KEY = KEYS.privateKey.export({ type: "pkcs8", format: "pem" }).toString();
const CONFIG = { clientEmail: "notes@demo.iam.gserviceaccount.com", privateKey: PRIVATE_KEY, owner: "frances@example.com" };
const SESSION = {
  calTitle: "30-Minute Mentoring Call — Frances Coronel <> Ana Test",
  start: "2026-12-05T00:00:00.000Z",
  end: "2026-12-05T00:30:00.000Z",
};

function json(body: unknown, ok = true) {
  return { ok, status: ok ? 200 : 500, json: async () => body, text: async () => String(body) } as unknown as Response;
}

afterEach(() => vi.resetModules());

describe("parseGeminiNotes", () => {
  it("reads Summary and Next steps from the full notes, as plain text", () => {
    expect(parseGeminiNotes(DOC)).toEqual({
      summary: ["Ana and Frances talked about resume strategy.", "Interviews", "Practice with agents - not LeetCode."],
      nextSteps: [
        "[Frances Coronel] Share link: Send the fellowship link.",
        "[Ana Test] Update resume: Lead with real impact.",
      ],
    });
  });

  it("never reads the transcript and returns null when there's nothing to show", () => {
    const transcriptOnly = "# **📖 Transcript**\n\n### **Summary**\n\nSecret";
    expect(parseGeminiNotes(transcriptOnly)).toBeNull();
    expect(parseGeminiNotes("just text")).toBeNull();
  });

  it("works on docs without a Quick notes tab", () => {
    expect(parseGeminiNotes("### Summary\n\nShort one.\n")).toEqual({ summary: ["Short one."], nextSteps: [] });
  });
});

describe("notesConfig", () => {
  it("needs all three Google settings and turns escaped newlines in the key into real ones", () => {
    expect(
      notesConfig({
        GOOGLE_SERVICE_ACCOUNT_EMAIL: " a@b.iam.gserviceaccount.com ",
        GOOGLE_SERVICE_ACCOUNT_KEY: "-----BEGIN-----\\nabc\\n-----END-----",
        GOOGLE_NOTES_OWNER: "frances@example.com",
      })
    ).toEqual({
      clientEmail: "a@b.iam.gserviceaccount.com",
      privateKey: "-----BEGIN-----\nabc\n-----END-----",
      owner: "frances@example.com",
    });
    expect(notesConfig({ GOOGLE_SERVICE_ACCOUNT_EMAIL: "a", GOOGLE_SERVICE_ACCOUNT_KEY: "b" })).toBeNull();
    expect(notesConfig({ GOOGLE_SERVICE_ACCOUNT_KEY: "pem", GOOGLE_NOTES_OWNER: "f@example.com" })).toBeNull();
  });

  it("takes the key and email from a pasted JSON key file", () => {
    const file = JSON.stringify({ client_email: "n@p.iam.gserviceaccount.com", private_key: "-----BEGIN-----\nk\n" });
    expect(notesConfig({ GOOGLE_SERVICE_ACCOUNT_KEY: ` ${file}`, GOOGLE_NOTES_OWNER: "f@example.com" })).toEqual({
      clientEmail: "n@p.iam.gserviceaccount.com",
      privateKey: "-----BEGIN-----\nk\n",
      owner: "f@example.com",
    });
    expect(notesConfig({ GOOGLE_SERVICE_ACCOUNT_KEY: "{not json", GOOGLE_NOTES_OWNER: "f@example.com" })).toBeNull();
    expect(notesConfig({ GOOGLE_SERVICE_ACCOUNT_KEY: "{}", GOOGLE_NOTES_OWNER: "f@example.com" })).toBeNull();
  });
});

describe("serviceAccountAssertion", () => {
  it("is a JWT for the read-only Drive scope, signed with the service account's key", () => {
    const jwt = serviceAccountAssertion(CONFIG, Date.UTC(2026, 11, 23));
    const [header, claims, signature] = jwt.split(".");
    expect(JSON.parse(Buffer.from(header, "base64url").toString())).toEqual({ alg: "RS256", typ: "JWT" });
    expect(JSON.parse(Buffer.from(claims, "base64url").toString())).toEqual({
      iss: CONFIG.clientEmail,
      scope: "https://www.googleapis.com/auth/drive.readonly",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1797984000,
      exp: 1797987600,
    });
    const valid = createVerify("RSA-SHA256")
      .update(`${header}.${claims}`)
      .verify(KEYS.publicKey, Buffer.from(signature, "base64url"));
    expect(valid).toBe(true);
  });
});

describe("notesQuery", () => {
  it("looks only at Gemini docs Frances owns, created around the call", () => {
    const q = notesQuery(SESSION.start, SESSION.end, "frances@example.com");
    expect(q).toContain("name contains 'Notes by Gemini'");
    expect(q).toContain("'frances@example.com' in owners");
    expect(q).toContain("createdTime >= '2026-12-04T23:00:00.000Z'");
    expect(q).toContain("createdTime <= '2026-12-05T12:30:00.000Z'");
  });
});

describe("sharedWith", () => {
  it("is true for the attendee's own email, in any case, or a link anyone can open", () => {
    expect(sharedWith([{ type: "user", emailAddress: "Ana@Example.com" }], " ana@example.com ")).toBe(true);
    expect(sharedWith([{ type: "anyone" }], "ana@example.com")).toBe(true);
  });

  it("is false for other people, domains, no permissions or no viewer", () => {
    expect(sharedWith([{ type: "user", emailAddress: "someone@example.com" }], "ana@example.com")).toBe(false);
    expect(sharedWith([{ type: "domain" }], "ana@example.com")).toBe(false);
    expect(sharedWith(undefined, "ana@example.com")).toBe(false);
    expect(sharedWith([{ type: "anyone" }], "")).toBe(false);
  });
});

describe("fetchGeminiNotes", () => {
  it("returns null without config or a title, and never calls Google", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchGeminiNotes(SESSION, null)).toBeNull();
    expect(await fetchGeminiNotes({ ...SESSION, calTitle: "" }, CONFIG)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("finds the doc whose name starts with the booking title and exports it", async () => {
    const { fetchGeminiNotes: fresh } = await import("./gemini-notes");
    const fetchMock = vi.fn(async (url: string | URL) => {
      const u = String(url);
      if (u.includes("oauth2")) return json({ access_token: "tok", expires_in: 3600 });
      if (u.includes("/export")) return { ok: true, text: async () => DOC } as Response;
      return json({
        files: [
          { id: "other", name: "Formation call - Ana Test - Notes by Gemini" },
          { id: "doc1", name: `${SESSION.calTitle} - 2026/12/04 16:00 PST - Notes by Gemini` },
        ],
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const notes = await fresh(SESSION, CONFIG);
    expect(notes?.nextSteps).toHaveLength(2);
    expect(notes?.url).toBeUndefined();
    expect(String(fetchMock.mock.calls[1][0])).toContain("permissions");
    expect(String(fetchMock.mock.calls[2][0])).toContain("/files/doc1/export?mimeType=text%2Fmarkdown");
    // The access token is reused for the next call
    await fresh(SESSION, CONFIG);
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes("oauth2"))).toHaveLength(1);
  });

  it("returns null when no doc matches or Google fails", async () => {
    const { fetchGeminiNotes: fresh } = await import("./gemini-notes");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) =>
        String(url).includes("oauth2") ? json({ access_token: "t" }) : json({ files: [{ id: "x", name: "Other" }] })
      )
    );
    expect(await fresh(SESSION, CONFIG)).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) =>
        String(url).includes("oauth2")
          ? json({ access_token: "t" })
          : String(url).includes("/export")
            ? ({ ok: false } as Response)
            : json({ files: [{ id: "d", name: `${SESSION.calTitle} - x` }] })
      )
    );
    expect(await fresh(SESSION, CONFIG)).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => (String(url).includes("oauth2") ? json({ access_token: "t" }) : json({})))
    );
    expect(await fresh(SESSION, CONFIG)).toBeNull();

    vi.stubGlobal("fetch", vi.fn(async () => json({}, false)));
    expect(await fresh(SESSION, CONFIG)).toBeNull();
  });

  it("links the doc only when it is shared with the viewer", async () => {
    const { fetchGeminiNotes: fresh } = await import("./gemini-notes");
    const files = (permissions: unknown[]) =>
      vi.fn(async (url: string | URL) => {
        const u = String(url);
        if (u.includes("oauth2")) return json({ access_token: "tok", expires_in: 3600 });
        if (u.includes("/export")) return { ok: true, text: async () => DOC } as Response;
        return json({ files: [{ id: "doc1", name: `${SESSION.calTitle} - x`, permissions }] });
      });

    vi.stubGlobal("fetch", files([{ type: "user", emailAddress: "ana@example.com" }]));
    expect((await fresh(SESSION, CONFIG, "ana@example.com"))?.url).toBe(
      "https://docs.google.com/document/d/doc1/edit"
    );

    vi.stubGlobal("fetch", files([{ type: "user", emailAddress: "other@example.com" }]));
    expect((await fresh(SESSION, CONFIG, "ana@example.com"))?.url).toBeUndefined();
  });

  it("returns null when the token request fails", async () => {
    const { fetchGeminiNotes: fresh } = await import("./gemini-notes");
    vi.stubGlobal("fetch", vi.fn(async () => json({}, false)));
    expect(await fresh(SESSION, CONFIG)).toBeNull();
  });
});
