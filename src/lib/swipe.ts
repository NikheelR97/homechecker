import {
  SWIPE_DECREMENT_THRESHOLD_PX,
  SWIPE_DELETE_THRESHOLD_PX,
  SWIPE_INCREMENT_THRESHOLD_PX,
} from "@/lib/constants";

export type SwipeAction = "increment" | "decrement" | "delete" | null;

/**
 * Maps a horizontal drag offset to a discrete swipe action.
 * Returns null when the offset does not cross any threshold.
 */
export function decideDragAction(offsetX: number): SwipeAction {
  if (offsetX >= SWIPE_DECREMENT_THRESHOLD_PX) {
    return "decrement";
  }

  if (offsetX >= SWIPE_INCREMENT_THRESHOLD_PX) {
    return "increment";
  }

  if (offsetX <= SWIPE_DELETE_THRESHOLD_PX) {
    return "delete";
  }

  return null;
}
