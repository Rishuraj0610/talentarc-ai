import { describe, it, expect } from "vitest";
import { getFriendlyAuthErrorMessage } from "../features/auth/authErrors";

describe("Firebase Auth Error Code Mapper", () => {
  it("silently ignores popup closed by user or cancelled requests", () => {
    expect(getFriendlyAuthErrorMessage("auth/popup-closed-by-user")).toBeNull();
    expect(getFriendlyAuthErrorMessage("auth/cancelled-popup-request")).toBeNull();
  });

  it("returns user-friendly message for invalid credentials", () => {
    const msg = getFriendlyAuthErrorMessage("auth/invalid-credential");
    expect(msg).toContain("Incorrect email or password");
  });

  it("returns user-friendly message for email already in use", () => {
    const msg = getFriendlyAuthErrorMessage("auth/email-already-in-use");
    expect(msg).toContain("already exists");
  });

  it("returns actionable advice for unauthorized domain in Firebase", () => {
    const msg = getFriendlyAuthErrorMessage("auth/unauthorized-domain");
    expect(msg).toContain("Authorized Domains");
  });

  it("handles too many requests with a rate limit message", () => {
    const msg = getFriendlyAuthErrorMessage("auth/too-many-requests");
    expect(msg).toContain("Too many failed attempts");
  });

  it("handles operation-not-allowed with helpful advice and local fallback guidance", () => {
    const msg = getFriendlyAuthErrorMessage("auth/operation-not-allowed");
    expect(msg).toContain("Firebase Console");
  });

  it("handles admin-restricted-operation gracefully", () => {
    const msg = getFriendlyAuthErrorMessage("auth/admin-restricted-operation");
    expect(msg).toContain("local candidate session");
  });

  it("handles invalid-email clearly", () => {
    const msg = getFriendlyAuthErrorMessage("auth/invalid-email");
    expect(msg).toContain("valid email address");
  });
});
