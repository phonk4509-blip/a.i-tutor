import type { LessonPlan } from "@/lib/classroom/lesson-types";

type LessonMode = "teach" | "simpler" | "example" | "quiz" | "tap_explain";

interface FallbackInput {
  question: string;
  mode: LessonMode;
  boardContext?: string;
}

function cleanTopicTitle(question: string): string {
  const cleaned = question
    .replace(/^(how\s+does|how\s+do|what\s+is|what\s+are|explain|teach\s+me|show\s+me|tell\s+me\s+about)\s+/i, "")
    .replace(/[?.!]+$/g, "")
    .trim();
  if (!cleaned) return "Core Concept";
  return cleaned
    .split(/\s+/)
    .slice(0, 6)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Local pedagogical lesson synthesizer used when external LLM providers
 * hit quota/403/429 limits or network timeouts, ensuring uninterrupted learning.
 */
export function buildPedagogicalLesson({
  question,
  mode,
  boardContext,
}: FallbackInput): LessonPlan {
  const q = question.toLowerCase();
  const topic = cleanTopicTitle(question);

  if (mode === "tap_explain" && boardContext) {
    return {
      topic: `Deep Dive: ${topic}`,
      styleUsed: "analogy",
      beats: [
        {
          id: "beat-1",
          emotion: "happy",
          gesture: "point_board",
          speak: "Great question! Let's zoom right into the card you tapped on the board.",
          boardAction: {
            type: "title",
            id: "tap-title",
            content: `Closer Look: ${topic}`,
          },
        },
        {
          id: "beat-2",
          emotion: "explaining",
          gesture: "open_hands",
          speak: "Think of this piece as one focused worker on an assembly line: it takes a clear input, applies one rule, and hands the result to the next stage.",
          boardAction: {
            type: "bullet",
            id: "tap-meaning",
            label: "What It Actually Does",
            content: boardContext.slice(0, 220),
          },
        },
        {
          id: "beat-3",
          emotion: "encouraging",
          gesture: "nod",
          speak: "When you trace a real example through just this step, notice how it prevents errors downstream.",
          boardAction: {
            type: "checkpoint",
            id: "tap-quiz",
            question: "Why do we isolate steps like this when learning a system?",
            options: [
              "So each part's input, rule, and output are easy to verify",
              "To make the code run slower on purpose",
              "Because computers cannot run more than one step",
            ],
            correctIndex: 0,
            explanation: "Breaking systems into verifiable stages makes debugging and reasoning straightforward.",
          },
        },
      ],
    };
  }

  if (q.includes("binary search") || (q.includes("search") && q.includes("sorted"))) {
    if (mode === "simpler") {
      return {
        topic: "Binary Search (Simple Analogy)",
        styleUsed: "analogy",
        beats: [
          {
            id: "beat-1",
            emotion: "happy",
            gesture: "open_hands",
            speak: "Forget code for a second! Imagine looking up a word in a thick paper dictionary.",
            boardAction: { type: "title", id: "bs-s1", content: "Binary Search = Opening a Dictionary" },
          },
          {
            id: "beat-2",
            emotion: "explaining",
            gesture: "point_board",
            speak: "You never start at page 1 and flip one page at a time. You open right in the middle and check where your word falls.",
            boardAction: {
              type: "bullet",
              id: "bs-s2",
              label: "Everyday Analogy",
              content: "Open to the middle page. Too far? Tear off the right half in your mind and repeat on the left half.",
            },
          },
          {
            id: "beat-3",
            emotion: "encouraging",
            gesture: "nod",
            speak: "Because you throw away half the pages every guess, even a million items takes only 20 checks!",
            boardAction: {
              type: "checkpoint",
              id: "bs-s3",
              question: "In a sorted list of 1,000 names, roughly how many checks does binary search need?",
              options: ["About 10 checks", "500 checks", "1,000 checks"],
              correctIndex: 0,
              explanation: "Cutting 1,000 in half 10 times brings you down to 1 item (2^10 = 1,024).",
            },
          },
        ],
      };
    }

    return {
      topic: "Binary Search Algorithm",
      styleUsed: "visual",
      beats: [
        {
          id: "beat-1",
          emotion: "happy",
          gesture: "open_hands",
          speak: "Binary search finds a target value inside a sorted list without checking every single item.",
          boardAction: { type: "title", id: "bs-1", content: "Binary Search — O(log n)" },
        },
        {
          id: "beat-2",
          emotion: "explaining",
          gesture: "point_board",
          speak: "Watch the simulation on the board: we compare the target 31 against the middle element, then discard half the array each step.",
          boardAction: { type: "animation", id: "bs-anim", animationId: "binary-search" },
        },
        {
          id: "beat-3",
          emotion: "explaining",
          gesture: "point_board",
          speak: "In code, we only track two pointers, low and high, and update mid until we hit the target.",
          boardAction: {
            type: "code",
            id: "bs-code",
            label: "Python Implementation",
            language: "python",
            content: "def binary_search(nums, target):\n  low, high = 0, len(nums) - 1\n  while low <= high:\n    mid = (low + high) // 2\n    if nums[mid] == target: return mid\n    if nums[mid] < target: low = mid + 1\n    else: high = mid - 1\n  return -1",
          },
        },
        {
          id: "beat-4",
          emotion: "encouraging",
          gesture: "nod",
          speak: "Let's check your intuition before moving on! What requirement must the list satisfy first?",
          boardAction: {
            type: "checkpoint",
            id: "bs-quiz",
            question: "What must be true before you can run Binary Search on a list?",
            options: [
              "The list must already be sorted",
              "All numbers must be positive",
              "The list length must be a power of 2",
            ],
            correctIndex: 0,
            explanation: "Without sorted order, checking the middle value cannot tell you which half to discard.",
          },
        },
      ],
    };
  }

  if (q.includes("internet") || q.includes("http") || q.includes("dns") || q.includes("web")) {
    return {
      topic: "How the Internet Works",
      styleUsed: "visual",
      beats: [
        {
          id: "beat-1",
          emotion: "happy",
          gesture: "open_hands",
          speak: "Think of the internet like a super-fast postal service that delivers tiny digital envelopes called packets.",
          boardAction: { type: "title", id: "net-1", content: "How the Internet Delivers a Web Page" },
        },
        {
          id: "beat-2",
          emotion: "explaining",
          gesture: "point_board",
          speak: "First, DNS acts like a phonebook turning a readable website name into a numeric IP address.",
          boardAction: { type: "diagram_node", id: "net-n1", label: "1. Browser + DNS Lookup" },
        },
        {
          id: "beat-3",
          emotion: "explaining",
          gesture: "point_board",
          speak: "Next, your request travels through routers as packets to the server, which sends back HTML and data.",
          boardAction: { type: "animation", id: "net-anim", animationId: "how-the-internet-works" },
        },
        {
          id: "beat-4",
          emotion: "encouraging",
          gesture: "nod",
          speak: "Quick check! Which system translates a human domain name into an IP address?",
          boardAction: {
            type: "checkpoint",
            id: "net-quiz",
            question: "What turns 'example.com' into an IP address like 93.184.216.34?",
            options: ["DNS (Domain Name System)", "CSS", "USB Controller"],
            correctIndex: 0,
            explanation: "DNS maps human-friendly domain names to machine-routable IP addresses.",
          },
        },
      ],
    };
  }

  if (q.includes("loop") || q.includes("for ") || q.includes("while")) {
    return {
      topic: "How Loops Work",
      styleUsed: "visual",
      beats: [
        {
          id: "beat-1",
          emotion: "happy",
          gesture: "open_hands",
          speak: "A loop lets your computer repeat the same task cleanly without copying and pasting code a hundred times.",
          boardAction: { type: "title", id: "loop-1", content: "Loops: Repeat Until a Condition Fails" },
        },
        {
          id: "beat-2",
          emotion: "explaining",
          gesture: "point_board",
          speak: "Look at the live loop trace on the board: each pass checks the condition, runs the body, and updates the counter.",
          boardAction: { type: "animation", id: "loop-anim", animationId: "how-loops-work" },
        },
        {
          id: "beat-3",
          emotion: "explaining",
          gesture: "point_board",
          speak: "Notice the update step—without advancing i, a while loop would run forever!",
          boardAction: {
            type: "code",
            id: "loop-code",
            label: "Loop Anatomy",
            language: "python",
            content: "for i in range(4):\n  print('Step', i)  # runs for i = 0, 1, 2, 3",
          },
        },
        {
          id: "beat-4",
          emotion: "encouraging",
          gesture: "nod",
          speak: "Let's test that! What happens if a loop's condition never becomes false?",
          boardAction: {
            type: "checkpoint",
            id: "loop-quiz",
            question: "What causes an infinite loop?",
            options: [
              "The stop condition stays true forever",
              "Using the variable name i",
              "Running a loop more than 3 times",
            ],
            correctIndex: 0,
            explanation: "A loop stops only when its condition becomes false (or a break statement runs).",
          },
        },
      ],
    };
  }

  if (q.includes("database") || q.includes("sql") || q.includes("index")) {
    return {
      topic: "How Databases Work",
      styleUsed: "mixed",
      beats: [
        {
          id: "beat-1",
          emotion: "happy",
          gesture: "open_hands",
          speak: "A database is like a spreadsheet with superpowers—it stays safe on disk and answers complex questions in milliseconds.",
          boardAction: { type: "title", id: "db-1", content: "Databases: Tables, Queries & Indexes" },
        },
        {
          id: "beat-2",
          emotion: "explaining",
          gesture: "point_board",
          speak: "Without an index, finding one user forces the database to scan every row. An index acts like a book's alphabetical index.",
          boardAction: { type: "animation", id: "db-anim", animationId: "how-databases-work" },
        },
        {
          id: "beat-3",
          emotion: "explaining",
          gesture: "point_board",
          speak: "Here is how you ask for matching rows cleanly using SQL.",
          boardAction: {
            type: "code",
            id: "db-sql",
            label: "SQL Query",
            language: "sql",
            content: "SELECT name, score\nFROM students\nWHERE score >= 90\nORDER BY score DESC;",
          },
        },
        {
          id: "beat-4",
          emotion: "encouraging",
          gesture: "nod",
          speak: "Check your intuition: why do indexes speed up reads dramatically?",
          boardAction: {
            type: "checkpoint",
            id: "db-quiz",
            question: "How does a database index speed up a WHERE lookup?",
            options: [
              "It jumps straight to matching rows via a sorted tree instead of scanning every row",
              "It deletes half the table",
              "It turns SQL into HTML",
            ],
            correctIndex: 0,
            explanation: "B-tree indexes let the engine locate keys in O(log n) steps instead of scanning every row.",
          },
        },
      ],
    };
  }

  if (mode === "quiz") {
    return {
      topic: `Quiz: ${topic}`,
      styleUsed: "mixed",
      beats: [
        {
          id: "q-1",
          emotion: "encouraging",
          gesture: "open_hands",
          speak: `Let's test your mastery of ${topic} with two quick checkpoints!`,
          boardAction: { type: "title", id: "qt-1", content: `Checkpoint Challenge: ${topic}` },
        },
        {
          id: "q-2",
          emotion: "explaining",
          gesture: "point_board",
          speak: "First question is on the board—think about how inputs turn into outputs.",
          boardAction: {
            type: "checkpoint",
            id: "qc-1",
            question: `When analyzing ${topic}, what should you identify first?`,
            options: [
              "The core problem it solves and its inputs/outputs",
              "Random variable names before reading the goal",
              "Skipping edge cases completely",
            ],
            correctIndex: 0,
            explanation: "Understanding the problem, inputs, and expected output anchors every technical concept.",
          },
        },
        {
          id: "q-3",
          emotion: "happy",
          gesture: "nod",
          speak: "Nice! Now try the second check on practical trade-offs.",
          boardAction: {
            type: "checkpoint",
            id: "qc-2",
            question: `What is the best way to verify you truly understand ${topic}?`,
            options: [
              "Trace a small concrete example step-by-step",
              "Memorize definitions word for word without examples",
              "Avoid testing edge cases",
            ],
            correctIndex: 0,
            explanation: "Walking through a concrete example exposes hidden assumptions immediately.",
          },
        },
      ],
    };
  }

  if (mode === "simpler") {
    return {
      topic: `${topic} (Simple Analogy)`,
      styleUsed: "analogy",
      beats: [
        {
          id: "s-1",
          emotion: "happy",
          gesture: "open_hands",
          speak: `Let's strip away all jargon and look at ${topic} using an everyday picture.`,
          boardAction: { type: "title", id: "st-1", content: `${topic} — Zero Jargon` },
        },
        {
          id: "s-2",
          emotion: "explaining",
          gesture: "point_board",
          speak: `Imagine ${topic} like a well-organized kitchen station: ingredients arrive, one clear recipe step transforms them, and a finished plate leaves.`,
          boardAction: {
            type: "bullet",
            id: "sb-1",
            label: "Simple Mental Model",
            content: `1. Input arrives (the raw ingredients)\n2. Rule runs (${topic}'s core step)\n3. Output leaves cleanly for the next stage`,
          },
        },
        {
          id: "s-3",
          emotion: "encouraging",
          gesture: "nod",
          speak: "Tap any card above if you want me to zoom in, or tell me what part still feels fuzzy!",
          boardAction: {
            type: "checkpoint",
            id: "sc-1",
            question: `Does this mental model of ${topic} as Input → Rule → Output make sense?`,
            options: [
              "Yes, show me a concrete example next!",
              "Almost — let's break down the Rule step even more",
            ],
            correctIndex: 0,
            explanation: "You can tap 'Give Example' below anytime to trace real numbers through it.",
          },
        },
      ],
    };
  }

  // General structured lesson for any topic
  return {
    topic,
    styleUsed: "mixed",
    beats: [
      {
        id: "g-1",
        emotion: "happy",
        gesture: "open_hands",
        speak: `Great question! Let's break down ${topic} step-by-step on the digital chalkboard.`,
        boardAction: { type: "title", id: "gt-1", content: topic },
      },
      {
        id: "g-2",
        emotion: "explaining",
        gesture: "point_board",
        speak: `First, the big picture: ${topic} exists to turn raw inputs into reliable, predictable results without manual guesswork.`,
        boardAction: {
          type: "bullet",
          id: "gb-1",
          label: "1. Core Intuition",
          content: `${topic} organizes work into clear stages: receive input, apply a consistent rule, and produce a verifiable result.`,
        },
      },
      {
        id: "g-3",
        emotion: "explaining",
        gesture: "point_board",
        speak: "Watch how information flows through the three stages on the board diagram.",
        boardAction: { type: "diagram_node", id: "gn-1", label: "Input" },
      },
      {
        id: "g-4",
        emotion: "explaining",
        gesture: "point_board",
        speak: `In the middle stage, ${topic} processes the data cleanly before handing off the output.`,
        boardAction: { type: "diagram_node", id: "gn-2", label: topic },
      },
      {
        id: "g-5",
        emotion: "explaining",
        gesture: "point_board",
        speak: "And here is a live simulation showing the flow in motion!",
        boardAction: { type: "animation", id: "ga-1", animationId: "how-the-internet-works" },
      },
      {
        id: "g-6",
        emotion: "encouraging",
        gesture: "nod",
        speak: "Before we go deeper, check this quick question—and remember you can tap any card on the board or click Give Example!",
        boardAction: {
          type: "checkpoint",
          id: "gq-1",
          question: `What is the best next step to master ${topic}?`,
          options: [
            "Trace a concrete example with real values",
            "Guess without checking edge cases",
            "Skip testing how inputs affect outputs",
          ],
          correctIndex: 0,
          explanation: "Tracing concrete values makes abstract ideas click right away.",
        },
      },
    ],
  };
}
