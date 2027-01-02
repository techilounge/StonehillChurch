/**
 * Page-builder Podcast block: the feed address check, reading RSS feeds,
 * the server download (redirects, size, non-feeds), saving, and what
 * visitors see.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { checkFeedUrl } from "@/lib/podcast/feedUrl";
import { parseDuration, parsePodcastFeed, plainText, type PodcastFeed } from "@/lib/podcast/feed";
import { pageBuilderDocumentSchema } from "@/lib/validators";
import type { PageBuilderDocument } from "@/types/pageBuilder";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useParams: () => ({ lang: "en" }),
  useRouter: () => ({ push: () => {} }),
  useSearchParams: () => new URLSearchParams(),
  unstable_rethrow: () => {},
}));

const { downloadPodcastFeed, getPodcastFeed, podcastFeedUrls } = await import("@/lib/podcast/server");
const { PageBuilderRenderer } = await import("@/components/shared/page-builder/PageBuilderRenderer");

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>Stonehill Sabbath Sermons</title>
    <link>https://podcast.example.org</link>
    <description><![CDATA[<p>Weekly messages from <b>Stonehill</b> &amp; friends.</p>]]></description>
    <item>
      <title>Older message</title>
      <pubDate>Sat, 05 Dec 2026 17:00:00 GMT</pubDate>
      <guid>ep-1</guid>
      <enclosure url="https://cdn.example.org/ep1.mp3" length="100" type="audio/mpeg"/>
      <itunes:duration>45:30</itunes:duration>
      <description>Plain description &amp; more</description>
    </item>
    <item>
      <title><![CDATA[Faith & Works]]></title>
      <pubDate>Sat, 12 Dec 2026 17:00:00 GMT</pubDate>
      <guid isPermaLink="false">ep-2</guid>
      <link>https://podcast.example.org/ep-2</link>
      <enclosure url="https://cdn.example.org/ep2.mp3" length="200" type="audio/mpeg"/>
      <itunes:duration>3725</itunes:duration>
      <itunes:summary><![CDATA[<p>James 2 &mdash; <script>alert(1)</script>faith that works.</p>]]></itunes:summary>
    </item>
    <item>
      <title>No audio</title>
      <pubDate>not a date</pubDate>
      <enclosure url="javascript:alert(1)" type="audio/mpeg"/>
    </item>
  </channel>
</rss>`;

describe("feed address check", () => {
  it("accepts public http(s) feed addresses", () => {
    for (const url of ["https://anchor.fm/s/abc/podcast/rss", "http://feeds.buzzsprout.com/123.rss", "https://example.org/feed.xml"]) {
      expect(checkFeedUrl(url).ok, url).toBe(true);
    }
  });

  it("refuses addresses the server must not fetch", () => {
    for (const url of [
      "",
      "not a url",
      "ftp://example.org/feed.xml",
      "javascript:alert(1)",
      "https://user:pass@example.org/feed.xml",
      "https://example.org:8080/feed.xml",
      "http://127.0.0.1/feed.xml",
      "http://169.254.169.254/latest/meta-data",
      "http://[::1]/feed.xml",
      "http://localhost/feed.xml",
      "http://printer.local/feed.xml",
      "http://metadata.google.internal/feed",
      "http://intranet/feed.xml",
    ]) {
      expect(checkFeedUrl(url).ok, url).toBe(false);
    }
  });
});

describe("reading a feed", () => {
  it("lists episodes newest first with plain-text summaries", () => {
    const feed = parsePodcastFeed(FEED)!;
    expect(feed.title).toBe("Stonehill Sabbath Sermons");
    expect(feed.description).toBe("Weekly messages from Stonehill & friends.");
    expect(feed.episodes.map((e) => e.title)).toEqual(["Faith & Works", "Older message", "No audio"]);
    const [latest, older, noAudio] = feed.episodes;
    expect(latest).toMatchObject({
      id: "ep-2",
      audioUrl: "https://cdn.example.org/ep2.mp3",
      durationSeconds: 3725,
      link: "https://podcast.example.org/ep-2",
      summary: "James 2 — faith that works.",
      published: "2026-12-12T17:00:00.000Z",
    });
    expect(older.durationSeconds).toBe(2730);
    expect(older.summary).toBe("Plain description & more");
    expect(noAudio.audioUrl).toBeNull();
    expect(noAudio.published).toBeNull();
  });

  it("refuses non-feeds and documents that declare entities", () => {
    expect(parsePodcastFeed("<html><body>Not a feed</body></html>")).toBeNull();
    expect(parsePodcastFeed("not xml at all")).toBeNull();
    expect(parsePodcastFeed(`<!DOCTYPE rss [<!ENTITY a "aaaa">]><rss><channel><title>&a;</title></channel></rss>`)).toBeNull();
  });

  it("reads durations and shortens long text at a word", () => {
    expect(parseDuration("1:02:03")).toBe(3723);
    expect(parseDuration("90")).toBe(90);
    expect(parseDuration("abc")).toBeNull();
    const long = plainText("word ".repeat(100), 40);
    expect(long.length).toBeLessThanOrEqual(40);
    expect(long.endsWith("…")).toBe(true);
  });
});

describe("downloading a feed", () => {
  afterEach(() => vi.unstubAllGlobals());

  const respond = (status: number, body = "", headers: Record<string, string> = {}) =>
    new Response(status >= 300 && status < 400 ? null : body, { status, headers });

  it("follows redirects on public hosts and reads the feed", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(respond(301, "", { location: "https://feeds.example.org/real.xml" }))
      .mockResolvedValueOnce(respond(200, FEED));
    vi.stubGlobal("fetch", fetchMock);
    const feed = await downloadPodcastFeed("https://example.org/feed");
    expect(feed.episodes).toHaveLength(3);
    expect(String(fetchMock.mock.calls[1][0])).toBe("https://feeds.example.org/real.xml");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ redirect: "manual" });
  });

  it("refuses a redirect to a private address", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(respond(302, "", { location: "http://169.254.169.254/latest" }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(downloadPodcastFeed("https://example.org/feed")).rejects.toThrow(/public website/);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("refuses pages that are not feeds and oversized feeds", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(200, "<html>hi</html>")));
    await expect(downloadPodcastFeed("https://example.org/feed")).rejects.toThrow(/podcast RSS feed/);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(200, FEED, { "content-length": String(50 * 1024 * 1024) })));
    await expect(downloadPodcastFeed("https://example.org/feed")).rejects.toThrow(/too large/);
  });

  it("shows nothing instead of failing the page when a feed is down", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(respond(500)));
    await expect(getPodcastFeed("https://down.example.org/feed.xml")).resolves.toBeNull();
    warn.mockRestore();
  });
});

const podcastBlock = (feedUrl: string, extra: Record<string, unknown> = {}) => ({
  id: `b-${feedUrl.length}`,
  type: "podcast" as const,
  content: { feedUrl, maxEpisodes: 2, showDescriptions: true, showShowInfo: true, ...extra },
});

function doc(...blocks: ReturnType<typeof podcastBlock>[]): PageBuilderDocument {
  return {
    version: "1.0",
    sections: [{ id: "s1", type: "section", rows: [{ id: "r1", columns: [{ id: "c1", blocks }] }] }],
  } as PageBuilderDocument;
}

describe("saving a Podcast block", () => {
  it("accepts a feed address and refuses one the server may not fetch", () => {
    expect(pageBuilderDocumentSchema.safeParse(doc(podcastBlock("https://anchor.fm/s/abc/podcast/rss"))).success).toBe(true);
    const bad = pageBuilderDocumentSchema.safeParse(doc(podcastBlock("http://127.0.0.1/feed.xml")));
    expect(bad.success).toBe(false);
    expect(JSON.stringify(bad.error?.issues)).toContain("cannot be used as a podcast feed");
  });

  it("finds feed addresses anywhere in the page, once each", () => {
    const nested = {
      version: "1.0",
      sections: [
        {
          id: "s1",
          type: "section",
          rows: [
            {
              id: "r1",
              columns: [
                {
                  id: "c1",
                  blocks: [
                    podcastBlock("https://a.example.org/feed.xml"),
                    { id: "row", type: "row", content: { columns: [{ id: "n1", blocks: [podcastBlock("https://b.example.org/rss")] }] } },
                    podcastBlock("https://a.example.org/feed.xml"),
                    podcastBlock("http://localhost/feed.xml"),
                  ],
                },
              ],
            },
          ],
        },
      ],
    } as unknown as PageBuilderDocument;
    expect(podcastFeedUrls(nested)).toEqual(["https://a.example.org/feed.xml", "https://b.example.org/rss"]);
  });
});

describe("what visitors see", () => {
  const URL_A = "https://podcast.example.org/feed.xml";
  const feed = parsePodcastFeed(FEED) as PodcastFeed;

  it("lists the newest episodes with a player, up to the chosen number", () => {
    const html = renderToStaticMarkup(<PageBuilderRenderer document={doc(podcastBlock(URL_A))} podcastFeeds={{ [URL_A]: feed }} />);
    expect(html).toContain("Stonehill Sabbath Sermons");
    expect(html).toContain("Faith &amp; Works");
    expect(html).toContain("Older message");
    expect(html).not.toContain("No audio");
    expect(html).toContain('<audio controls="" preload="none" src="https://cdn.example.org/ep2.mp3"');
    expect(html).toContain("December 12, 2026 · 1 h 2 min");
    expect(html).toContain("Podcast feed (RSS)");
    expect(html).not.toContain("<script>");
  });

  it("can hide the podcast description and episode summaries", () => {
    const html = renderToStaticMarkup(
      <PageBuilderRenderer document={doc(podcastBlock(URL_A, { showDescriptions: false, showShowInfo: false }))} podcastFeeds={{ [URL_A]: feed }} />,
    );
    expect(html).not.toContain("Weekly messages");
    expect(html).not.toContain("faith that works");
  });

  it("says so when the feed cannot be read, and shows a placeholder in the editor", () => {
    expect(renderToStaticMarkup(<PageBuilderRenderer document={doc(podcastBlock(URL_A))} podcastFeeds={{ [URL_A]: null }} />)).toContain(
      "can&#x27;t be shown right now",
    );
    expect(renderToStaticMarkup(<PageBuilderRenderer document={doc(podcastBlock(URL_A))} />)).toContain("Podcast episodes");
  });
});
