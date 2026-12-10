import { describe, expect, it } from "vitest";
import {
  buildBridgeHeaders,
  signSsoHandoffToken,
  verifyBridgeSignature,
  verifySsoHandoffToken,
} from "@/lib/bridge";

describe("GSI Fleet Bridge HMAC-SHA256 & SSO Token Security", () => {
  const testSecret = "test-gsi-fleet-bridge-secret-32-chars-minimum";

  it("signs and verifies valid HMAC-SHA256 bridge headers within 5-minute window", () => {
    const rawBody = JSON.stringify({ eventType: "derby.handover.verified" });
    const nowMs = Date.now();
    const ts = Math.floor(nowMs / 1000).toString();
    const headers = buildBridgeHeaders(rawBody, {
      source: "DERBY",
      timestamp: ts,
      secret: testSecret,
    });

    const verified = verifyBridgeSignature({
      rawBody,
      headers,
      nowMs,
      secret: testSecret,
    });
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.source).toBe("DERBY");
      expect(verified.eventId).toBe(headers["X-GSI-Event-Id"]);
    }
  });

  it("rejects tampered body, invalid signature, and expired timestamp (> 5 minutes)", () => {
    const rawBody = JSON.stringify({ eventType: "derby.handover.verified" });
    const nowMs = Date.now();
    const ts = Math.floor(nowMs / 1000).toString();
    const headers = buildBridgeHeaders(rawBody, {
      source: "DERBY",
      timestamp: ts,
      secret: testSecret,
    });

    // Tampered body
    const tampered = verifyBridgeSignature({
      rawBody: JSON.stringify({ eventType: "tampered" }),
      headers,
      nowMs,
      secret: testSecret,
    });
    expect(tampered.ok).toBe(false);

    // Invalid signature
    const badSig = verifyBridgeSignature({
      rawBody,
      headers: { ...headers, "X-GSI-Signature": "0".repeat(64) },
      nowMs,
      secret: testSecret,
    });
    expect(badSig.ok).toBe(false);

    // Expired timestamp (6 minutes old)
    const expiredTs = Math.floor((nowMs - 360_000) / 1000).toString();
    const expiredHeaders = buildBridgeHeaders(rawBody, {
      source: "DERBY",
      timestamp: expiredTs,
      secret: testSecret,
    });
    const expiredCheck = verifyBridgeSignature({
      rawBody,
      headers: expiredHeaders,
      nowMs,
      secret: testSecret,
    });
    expect(expiredCheck.ok).toBe(false);
  });

  it("signs and verifies 60-second SSO handoff tokens", () => {
    const token = signSsoHandoffToken(
      {
        email: "staff.hc@gsi.co.id",
        role: "HRD",
        fullName: "Sari Wijaya",
        source: "PRESTON",
        target: "DERBY",
      },
      60,
      testSecret
    );

    const nowSec = Math.floor(Date.now() / 1000);
    const okRes = verifySsoHandoffToken(token, nowSec + 30, testSecret);
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.claims.email).toBe("staff.hc@gsi.co.id");
      expect(okRes.claims.target).toBe("DERBY");
    }

    const expiredRes = verifySsoHandoffToken(token, nowSec + 65, testSecret);
    expect(expiredRes.ok).toBe(false);
  });
});
