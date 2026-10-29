import { describe, it, expect } from "vitest";

// ATS Scoring Helper Functions for testing
export function calculateKeywordMatchRate(requiredKeywords: string[], resumeText: string): number {
  if (!requiredKeywords.length) return 100;
  const lowerResume = resumeText.toLowerCase();
  const matched = requiredKeywords.filter((kw) => lowerResume.includes(kw.toLowerCase()));
  return Math.round((matched.length / requiredKeywords.length) * 100);
}

export function detectQuantifiedMetrics(bullets: string[]): { hasMetricsCount: number; ratio: number } {
  const metricRegex = /\b\d+(\.\d+)?%?|\b\$\d+|\b\d+x\b|\b\d+\+/i;
  const hasMetrics = bullets.filter((b) => metricRegex.test(b));
  return {
    hasMetricsCount: hasMetrics.length,
    ratio: bullets.length ? Math.round((hasMetrics.length / bullets.length) * 100) : 0,
  };
}

describe("ATS Compatibility Engine Unit Tests", () => {
  it("accurately computes keyword match percentages", () => {
    const required = ["Python", "Flask", "PyTorch", "Redis", "Docker"];
    const resume = "Experienced engineer skilled in Python and Flask building REST APIs with Docker.";

    const score = calculateKeywordMatchRate(required, resume);
    // Python, Flask, Docker matched (3 out of 5 = 60%)
    expect(score).toBe(60);
  });

  it("detects quantified metrics across experience bullets", () => {
    const bullets = [
      "Engineered autonomous AI ordering agent serving 50+ concurrent requests.",
      "Optimized database query throughput by 35% on PostgreSQL.",
      "Worked on improving code reliability and fixing bugs.",
    ];

    const result = detectQuantifiedMetrics(bullets);
    expect(result.hasMetricsCount).toBe(2);
    expect(result.ratio).toBe(67);
  });

  it("handles empty keywords gracefully", () => {
    expect(calculateKeywordMatchRate([], "any resume text")).toBe(100);
  });
});
