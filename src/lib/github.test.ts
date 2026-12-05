import { afterEach, describe, expect, it, vi } from "vitest";
import { getFixtureRepos, searchRepos } from "./github";

describe("GitHub search client", () => {
  const originalToken = process.env.GITHUB_TOKEN;

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalToken;
    }
  });

  it("maps GitHub search API results into RepoCard[] and sends Authorization when GITHUB_TOKEN is set", async () => {
    process.env.GITHUB_TOKEN = "test-placeholder-token";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            full_name: "acme/agent-kit",
            description: "Agent toolkit",
            stargazers_count: 1234,
            language: "TypeScript",
            topics: ["ai", "agent"],
            html_url: "https://github.com/acme/agent-kit",
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const results = await searchRepos(["ai", "agent"], 15);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [calledUrl, calledInit] = fetchMock.mock.calls[0] as [
      string,
      { headers: Record<string, string> }
    ];
    expect(calledUrl).toContain("/search/repositories?");
    expect(calledUrl).toContain("sort=stars");
    expect(calledUrl).toContain("order=desc");
    expect(calledUrl).toContain("per_page=15");
    expect(calledInit.headers.Authorization).toBe("Bearer test-placeholder-token");

    expect(results).toEqual([
      {
        fullName: "acme/agent-kit",
        description: "Agent toolkit",
        stars: 1234,
        language: "TypeScript",
        topics: ["ai", "agent"],
        url: "https://github.com/acme/agent-kit",
      },
    ]);
  });

  it("works without GITHUB_TOKEN", async () => {
    delete process.env.GITHUB_TOKEN;
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        items: [
          {
            full_name: "acme/no-token-repo",
            description: null,
            stargazers_count: 50,
            language: null,
            topics: [],
            html_url: "https://github.com/acme/no-token-repo",
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const results = await searchRepos(["cli"]);
    const [, calledInit] = fetchMock.mock.calls[0] as [
      string,
      { headers: Record<string, string> }
    ];
    expect(calledInit.headers.Authorization).toBeUndefined();
    expect(results[0]).toEqual({
      fullName: "acme/no-token-repo",
      description: "",
      stars: 50,
      language: null,
      topics: [],
      url: "https://github.com/acme/no-token-repo",
    });
  });

  it("falls back to 20 fixture repos on 403 or 429", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 403 })
    );
    const res403 = await searchRepos(["rust"]);
    expect(res403).toHaveLength(20);
    expect(res403).toEqual(getFixtureRepos());

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 429 })
    );
    const res429 = await searchRepos(["rust"]);
    expect(res429).toHaveLength(20);
  });

  it("falls back to fixture repos on network failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network offline"))
    );
    const res = await searchRepos(["nextjs"]);
    expect(res).toHaveLength(20);
  });
});
