import {
  SWIPE_DECREMENT_THRESHOLD_PX,
  SWIPE_DELETE_THRESHOLD_PX,
  SWIPE_INCREMENT_THRESHOLD_PX,
} from "@/lib/constants";
import { decideDragAction } from "@/lib/swipe";

describe("decideDragAction", () => {
  it("returns null for zero offset", () => {
    expect(decideDragAction(0)).toBeNull();
  });

  it("returns null just below the increment threshold", () => {
    expect(decideDragAction(SWIPE_INCREMENT_THRESHOLD_PX - 1)).toBeNull();
  });

  it("returns null just inside the delete threshold from the right", () => {
    expect(decideDragAction(SWIPE_DELETE_THRESHOLD_PX + 1)).toBeNull();
  });

  it("returns increment exactly at the increment threshold", () => {
    expect(decideDragAction(SWIPE_INCREMENT_THRESHOLD_PX)).toBe("increment");
  });

  it("returns increment between the two right thresholds", () => {
    const mid = Math.floor(
      (SWIPE_INCREMENT_THRESHOLD_PX + SWIPE_DECREMENT_THRESHOLD_PX) / 2,
    );
    expect(decideDragAction(mid)).toBe("increment");
  });

  it("returns decrement exactly at the decrement threshold", () => {
    expect(decideDragAction(SWIPE_DECREMENT_THRESHOLD_PX)).toBe("decrement");
  });

  it("returns decrement well beyond the decrement threshold", () => {
    expect(decideDragAction(SWIPE_DECREMENT_THRESHOLD_PX + 100)).toBe("decrement");
  });

  it("returns delete exactly at the delete threshold", () => {
    expect(decideDragAction(SWIPE_DELETE_THRESHOLD_PX)).toBe("delete");
  });

  it("returns delete well beyond the delete threshold", () => {
    expect(decideDragAction(SWIPE_DELETE_THRESHOLD_PX - 100)).toBe("delete");
  });
});
