import { invariant } from "@/lib/assert";

describe("invariant", () => {
  it("does not throw when the condition is truthy", () => {
    expect(() => {
      invariant(true, "should not throw");
    }).not.toThrow();
  });

  it("throws the provided message when the condition is falsy", () => {
    expect(() => {
      invariant(false, "item.id is required");
    }).toThrow("item.id is required");
  });
});
