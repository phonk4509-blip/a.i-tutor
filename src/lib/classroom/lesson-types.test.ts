import { describe, expect, it } from "vitest";
import { parseLessonPlan } from "./lesson-types";

describe("parseLessonPlan", () => {
  it("parses valid structured JSON lesson beats", () => {
    const raw = `\`\`\`json
    {
      "topic": "Binary Search",
      "styleUsed": "visual",
      "beats": [
        {
          "id": "beat-1",
          "emotion": "happy",
          "gesture": "open_hands",
          "speak": "Let's learn how binary search cuts a sorted list in half.",
          "boardAction": { "type": "title", "id": "t1", "content": "Binary Search" }
        },
        {
          "id": "beat-2",
          "emotion": "explaining",
          "gesture": "point_board",
          "speak": "We check the middle element first.",
          "boardAction": { "type": "animation", "id": "a1", "animationId": "binary-search" }
        }
      ]
    }
    \`\`\``;

    const plan = parseLessonPlan(raw, "Binary Search");
    expect(plan.topic).toBe("Binary Search");
    expect(plan.styleUsed).toBe("visual");
    expect(plan.beats).toHaveLength(2);
    expect(plan.beats[0].emotion).toBe("happy");
    expect(plan.beats[1].boardAction?.animationId).toBe("binary-search");
  });

  it("falls back gracefully on plain text output", () => {
    const raw = "First, imagine a dictionary.\n\nSecond, open right to the middle.";
    const plan = parseLessonPlan(raw, "Dictionary Search");
    expect(plan.topic).toBe("Dictionary Search");
    expect(plan.beats.length).toBe(2);
    expect(plan.beats[0].boardAction?.type).toBe("title");
    expect(plan.beats[1].boardAction?.type).toBe("bullet");
  });
});
