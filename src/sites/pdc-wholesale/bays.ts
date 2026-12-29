/** Where the three yellow doors hang in the opening's photo. tools/doors.py cuts the pictures to the same places. */
export type DoorId = "bananas" | "cold" | "dry";

/** The photo with every door down, in its own pixels. */
export const FRONT = { width: 1365, height: 1420 };
/** One way in, a little wider than the door over it. The three differ by a few pixels, so each has its own box. */
export const BAY = { width: 348, height: 278 };

/** What's painted on each door for this site. The real ones are numbered, and all three are banana rooms. */
export const PAINTED: Record<DoorId, string> = { bananas: "BANANAS", cold: "COLD", dry: "DRY" };

export const DOORS: { id: DoorId; box: [x: number, y: number, width: number, height: number] }[] = [
  { id: "bananas", box: [200, 538, 353, 278] },
  { id: "cold", box: [592, 539, 344, 278] },
  { id: "dry", box: [976, 543, 342, 276] },
];
/** The posts and the bench that stand in front of them. */
export const POSTS: [number, number, number, number] = [183, 748, 1138, 76];
