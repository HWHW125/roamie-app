import { describe, expect, it } from "vitest";
import { cn } from "./classNames.js";

describe("cn", () => {
  it("joins truthy class names", () => {
    expect(cn("card", false, undefined, "active")).toBe("card active");
  });
});
