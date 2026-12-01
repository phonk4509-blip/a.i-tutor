"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Lightbulb,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";
import {
  ClassroomStage,
  type ClassroomStageHandle,
} from "@/components/classroom/classroom-stage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LessonBeat, LessonPlan } from "@/lib/classroom/lesson-types";
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  speakText,
  stopSpeaking,
  type WebSpeechRecognition,
} from "@/lib/classroom/web-voice";

interface ClassroomViewProps {
  model: string;
}

type LessonMode = "teach" | "simpler" | "example" | "quiz" | "tap_explain";

export function ClassroomView({ model }: ClassroomViewProps) {
  const stageRef = useRef<ClassroomStageHandle>(null);
  const recognitionRef = useRef<WebSpeechRecognition | null>(null);
  const cancelSpeakRef = useRef<(() => void) | null>(null);

  const [lesson, setLesson] = useState<LessonPlan | null>(null);
  const [beatIndex, setBeatIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [inputText, setInputText] = useState("");
  const [history, setHistory] = useState<
    Array<{ role: "user" | "assistant"; content: string }>
  >([]);

  const currentBeat: LessonBeat | undefined = lesson?.beats[beatIndex];

  const recordMastery = useCallback(
    async (
      topic: string,
      signal:
        | "lesson_completed"
        | "simpler_requested"
        | "example_requested"
        | "quiz_correct"
        | "quiz_incorrect"
        | "tap_question",
      styleUsed?: string,
    ) => {
      try {
        await fetch("/api/tutor/mastery", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic, signal, styleUsed }),
        });
      } catch {
        // non-blocking telemetry
      }
    },
    [],
  );

  const stopAudio = useCallback(() => {
    cancelSpeakRef.current?.();
    cancelSpeakRef.current = null;
    stopSpeaking();
    stageRef.current?.setSpeaking(false);
  }, []);

  // Play the active beat when beatIndex or isPlaying changes
  useEffect(() => {
    if (!lesson || !currentBeat) return;
    stageRef.current?.applyBeat(currentBeat);

    if (!isPlaying) {
      stopAudio();
      return;
    }

    let cancelled = false;
    cancelSpeakRef.current = speakText(currentBeat.speak, {
      muted,
      onStart: () => {
        if (!cancelled) stageRef.current?.setSpeaking(true, 0.75);
      },
      onBoundary: () => {
        if (!cancelled) stageRef.current?.setSpeaking(true, 0.9);
      },
      onEnd: () => {
        if (cancelled) return;
        stageRef.current?.setSpeaking(false);
        if (beatIndex < lesson.beats.length - 1) {
          setBeatIndex(prev => prev + 1);
        } else {
          setIsPlaying(false);
          void recordMastery(lesson.topic, "lesson_completed", lesson.styleUsed);
        }
      },
    });

    return () => {
      cancelled = true;
      cancelSpeakRef.current?.();
    };
  }, [beatIndex, currentBeat, isPlaying, lesson, muted, recordMastery, stopAudio]);

  useEffect(() => {
    return () => {
      stopAudio();
      recognitionRef.current?.abort();
    };
  }, [stopAudio]);

  const askTeacher = useCallback(
    async (
      question: string,
      mode: LessonMode = "teach",
      boardContext?: string,
    ) => {
      const trimmed = question.trim();
      if (!trimmed || isLoading) return;

      stopAudio();
      setIsPlaying(false);
      setIsLoading(true);
      stageRef.current?.setEmotion("thinking");

      if (lesson?.topic) {
        if (mode === "simpler") {
          void recordMastery(lesson.topic, "simpler_requested");
        } else if (mode === "example") {
          void recordMastery(lesson.topic, "example_requested");
        } else if (mode === "tap_explain") {
          void recordMastery(lesson.topic, "tap_question");
        }
      }

      try {
        const res = await fetch("/api/tutor/lesson", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: trimmed,
            model,
            mode,
            boardContext,
            history: history.slice(-8),
          }),
        });
        const data = (await res.json()) as {
          lesson?: LessonPlan;
          error?: string;
        };
        if (!res.ok || !data.lesson) {
          throw new Error(data.error || "Failed to generate lesson");
        }

        stageRef.current?.resetBoard();
        setLesson(data.lesson);
        setBeatIndex(0);
        setIsPlaying(true);
        setInputText("");
        setHistory(prev => [
          ...prev.slice(-8),
          { role: "user", content: trimmed },
          {
            role: "assistant",
            content: data.lesson!.beats.map(b => b.speak).join(" "),
          },
        ]);
      } catch (err) {
        stageRef.current?.setEmotion("encouraging");
        toast.error(err instanceof Error ? err.message : "Lesson failed");
      } finally {
        setIsLoading(false);
      }
    },
    [history, isLoading, lesson?.topic, model, recordMastery, stopAudio],
  );

  const toggleMic = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      stageRef.current?.setListening(false);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      toast.error(
        "Voice recognition is not supported in this browser. Try Chrome or Edge, or type below.",
      );
      return;
    }

    // "Raise Hand" interrupts teacher immediately
    stopAudio();
    setIsPlaying(false);

    const rec = createSpeechRecognition();
    if (!rec) return;
    recognitionRef.current = rec;

    let finalTranscript = "";
    setIsListening(true);
    stageRef.current?.setListening(true);

    rec.onresult = event => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript ?? "";
        if (event.results[i].isFinal) {
          finalTranscript += chunk + " ";
        } else {
          interim += chunk;
        }
      }
      setInputText((finalTranscript + interim).trim());
    };

    rec.onerror = e => {
      setIsListening(false);
      stageRef.current?.setListening(false);
      if (e.error !== "no-speech" && e.error !== "aborted") {
        toast.error(`Mic error: ${e.error}`);
      }
    };

    rec.onend = () => {
      setIsListening(false);
      stageRef.current?.setListening(false);
      const spoken = finalTranscript.trim();
      if (spoken) {
        void askTeacher(spoken, "teach");
      }
    };

    rec.start();
  }, [askTeacher, isListening, stopAudio]);

  const handleBoardTap = useCallback(
    (payload: { id: string; label: string; content: string }) => {
      void askTeacher(
        `Explain "${payload.label}" on the board in simple terms.`,
        "tap_explain",
        payload.content,
      );
    },
    [askTeacher],
  );

  const handleQuizAnswer = useCallback(
    (payload: { correct: boolean; question?: string }) => {
      if (!lesson?.topic) return;
      void recordMastery(
        lesson.topic,
        payload.correct ? "quiz_correct" : "quiz_incorrect",
      );
    },
    [lesson?.topic, recordMastery],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-zinc-950">
      {/* Lesson Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-900/60 px-4 py-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 font-medium text-sky-400">
            <Sparkles className="size-3" />
            {lesson ? lesson.topic : "Live Classroom"}
          </span>
          {lesson && (
            <span className="text-zinc-400">
              Step {beatIndex + 1} / {lesson.beats.length}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {lesson && (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-zinc-300"
                disabled={beatIndex === 0}
                onClick={() => {
                  stopAudio();
                  setBeatIndex(i => Math.max(0, i - 1));
                  setIsPlaying(true);
                }}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-zinc-300"
                onClick={() => setIsPlaying(p => !p)}
              >
                {isPlaying ? (
                  <Pause className="size-3.5" />
                ) : (
                  <Play className="size-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-zinc-300"
                disabled={beatIndex >= lesson.beats.length - 1}
                onClick={() => {
                  stopAudio();
                  setBeatIndex(i => Math.min(lesson.beats.length - 1, i + 1));
                  setIsPlaying(true);
                }}
              >
                <ChevronRight className="size-4" />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-zinc-400"
            onClick={() => {
              if (!muted) stopAudio();
              setMuted(m => !m);
            }}
            title={muted ? "Unmute Teacher" : "Mute Teacher"}
          >
            {muted ? (
              <VolumeX className="size-4 text-zinc-500" />
            ) : (
              <Volume2 className="size-4 text-sky-400" />
            )}
          </Button>
        </div>
      </div>

      {/* 3D Teacher + Digital Chalkboard */}
      <div className="min-h-0 flex-1">
        <ClassroomStage
          ref={stageRef}
          onBoardTap={handleBoardTap}
          onQuizAnswer={handleQuizAnswer}
        />
      </div>

      {/* Quick Pedagogical Controls + Mic & Input Dock */}
      <div className="border-t border-zinc-800 bg-zinc-900/80 px-3 py-2.5 md:px-4">
        <div className="mx-auto flex max-w-4xl flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 border-zinc-700 bg-zinc-900 text-xs text-zinc-200 hover:border-sky-400/50"
              disabled={!lesson || isLoading}
              onClick={() =>
                void askTeacher(
                  `Explain "${lesson?.topic}" even simpler with an everyday analogy.`,
                  "simpler",
                )
              }
            >
              <Sparkles className="mr-1 size-3 text-sky-400" />
              Explain Simpler
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 border-zinc-700 bg-zinc-900 text-xs text-zinc-200 hover:border-sky-400/50"
              disabled={!lesson || isLoading}
              onClick={() =>
                void askTeacher(
                  `Walk through a concrete example of "${lesson?.topic}" with real numbers.`,
                  "example",
                )
              }
            >
              <Lightbulb className="mr-1 size-3 text-amber-400" />
              Give Example
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 border-zinc-700 bg-zinc-900 text-xs text-zinc-200 hover:border-sky-400/50"
              disabled={!lesson || isLoading}
              onClick={() =>
                void askTeacher(
                  `Give me a quick Socratic quiz on "${lesson?.topic}".`,
                  "quiz",
                )
              }
            >
              <HelpCircle className="mr-1 size-3 text-emerald-400" />
              Quiz Me
            </Button>
            {!lesson && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 border-zinc-700 bg-zinc-900 text-xs text-zinc-300"
                disabled={isLoading}
                onClick={() =>
                  void askTeacher("How does binary search work?", "teach")
                }
              >
                Try: Binary Search
              </Button>
            )}
          </div>

          <form
            className="flex items-center gap-2"
            onSubmit={e => {
              e.preventDefault();
              void askTeacher(inputText, "teach");
            }}
          >
            <Button
              type="button"
              onClick={toggleMic}
              className={
                isListening
                  ? "shrink-0 rounded-full bg-rose-500 text-white hover:bg-rose-600 animate-pulse"
                  : "shrink-0 rounded-full bg-sky-500 text-zinc-950 hover:bg-sky-400"
              }
              size="sm"
              title={isListening ? "Stop Listening" : "Raise Hand & Ask by Voice"}
            >
              {isListening ? (
                <>
                  <MicOff className="mr-1.5 size-4" />
                  Listening…
                </>
              ) : (
                <>
                  <Mic className="mr-1.5 size-4" />
                  Raise Hand
                </>
              )}
            </Button>

            <Input
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder={
                isLoading
                  ? "Teacher is preparing the board..."
                  : "Ask your teacher a question or tap Raise Hand to speak..."
              }
              disabled={isLoading}
              className="h-9 border-zinc-700 bg-zinc-950 text-sm text-zinc-100 placeholder:text-zinc-500"
            />

            <Button
              type="submit"
              size="icon"
              disabled={!inputText.trim() || isLoading}
              className="size-9 shrink-0 rounded-full bg-zinc-100 text-zinc-950 hover:bg-white disabled:opacity-40"
            >
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
