import { describe, expect, it } from "vitest";
import { getContrastTextColor, getRelativeLuminance, isValidHex } from "@/lib/color-contrast";
import { hexColorSchema, taskValidateSchema } from "@/lib/validators/tasks";

describe("HEX Color Validation & WCAG Contrast", () => {
  it("accepts valid #RRGGBB hex codes and normalizes uppercase", () => {
    expect(isValidHex("#0284C7")).toBe(true);
    expect(isValidHex("#a3e635")).toBe(true);
    expect(hexColorSchema.parse("#0284c7")).toBe("#0284C7");
  });

  it("rejects invalid hex formats", () => {
    expect(isValidHex("#FFF")).toBe(false);
    expect(isValidHex("0284C7")).toBe(false);
    expect(isValidHex("#GGGGGG")).toBe(false);
    expect(hexColorSchema.safeParse("#FFF").success).toBe(false);
    expect(hexColorSchema.safeParse("red").success).toBe(false);
  });

  it("returns dark text (#0F172A) on light backgrounds and light text (#F8FAFC) on dark backgrounds", () => {
    expect(getContrastTextColor("#FEF08A")).toBe("#0F172A");
    expect(getContrastTextColor("#FFFFFF")).toBe("#0F172A");
    expect(getContrastTextColor("#1E3A8A")).toBe("#F8FAFC");
    expect(getContrastTextColor("#0F172A")).toBe("#F8FAFC");
    expect(getRelativeLuminance("#FFFFFF")).toBeCloseTo(1, 4);
    expect(getRelativeLuminance("#000000")).toBeCloseTo(0, 4);
  });

  it("requires non-empty rejectionNotes when rejecting an ad-hoc task", () => {
    const missingNotes = taskValidateSchema.safeParse({ action: "REJECT" });
    expect(missingNotes.success).toBe(false);

    const blankNotes = taskValidateSchema.safeParse({ action: "REJECT", rejectionNotes: "   " });
    expect(blankNotes.success).toBe(false);

    const validReject = taskValidateSchema.safeParse({
      action: "REJECT",
      rejectionNotes: "Scope di luar tanggung jawab intern Digital Solution.",
    });
    expect(validReject.success).toBe(true);

    const validApprove = taskValidateSchema.safeParse({ action: "APPROVE" });
    expect(validApprove.success).toBe(true);
  });
});
