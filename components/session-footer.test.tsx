import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SessionFooter, SessionFooterTip } from "./session-footer";
import { sessionIndicatorParts, type SessionIndicatorData } from "../lib/session-indicator";

const data = (overrides: Partial<SessionIndicatorData> = {}): SessionIndicatorData => ({
  available: true, source: "pi-session",
  inputTokens: 6, outputTokens: 3_329, cacheReadTokens: 100_381, cacheWriteTokens: 6_487,
  latestCacheHitRate: 98.5, costUsd: 0.412, costEstimated: false, pricedModel: null,
  subscription: true, autoCompaction: true, autoCompactAtTokens: null,
  contextUsedTokens: 58_442, contextWindowTokens: 1_000_000, contextEstimated: true,
  breakdown: [], ...overrides,
});

const footer = (overrides: Partial<SessionIndicatorData> = {}) =>
  renderToStaticMarkup(<SessionFooter data={data(overrides)} />);
const tip = (overrides: Partial<SessionIndicatorData> = {}) => {
  const value = data(overrides);
  return renderToStaticMarkup(<SessionFooterTip data={value} parts={sessionIndicatorParts(value)!} />);
};
const text = (html: string) => html.replace(/<[^>]*>/g, "");

describe("SessionFooter", () => {
  it("shows only the price inline, in muted mono 11px at every width", () => {
    const html = footer();
    expect(text(html)).toBe("$0.412");
    expect(html).toContain("text-[11px]");
    expect(html).toContain("JetBrains Mono");
    expect(html).toContain("var(--muted-foreground");
    expect(html).not.toContain("hidden");
  });

  it("keeps the ~ prefix for estimated cost", () => {
    expect(text(footer({ source: "bb-events", costEstimated: true }))).toBe("~$0.412");
  });

  it("keeps the details reachable when the price is unknown", () => {
    expect(text(footer({ costUsd: null }))).toBe("$?");
  });

  it("renders nothing without usage to show", () => {
    expect(footer({ available: false })).toBe("");
    expect(footer({ inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, costUsd: 0 })).toBe("");
  });
});

describe("SessionFooterTip", () => {
  it("has every value the inline price leaves out", () => {
    const content = text(tip());
    for (const part of [
      "↑6", "↓3.3k", "R100k", "W6.5k", "CH98.5%", "$0.412 (sub)", "Context 5.8%/1.0M",
      "About 58,442 of 1,000,000 tokens in context", "Automatic compaction on", "Running on a subscription",
    ]) expect(content).toContain(part);
  });

  it("colours only the context line above the thresholds", () => {
    expect(tip()).not.toContain("color:");
    const warning = tip({ contextUsedTokens: 750_000 });
    expect(warning).toContain('style="color:var(--warning-text, var(--warning, #b45309))">Context 75.0%/1.0M');
    expect(warning.match(/--warning-text/g)).toHaveLength(1);
    expect(tip({ contextUsedTokens: 950_000 })).toContain("color:var(--destructive");
  });
});
