"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import { buildClassroomHtml } from "@/lib/classroom/classroom-html";
import type { LessonBeat, TeacherEmotion } from "@/lib/classroom/lesson-types";

export interface ClassroomStageHandle {
  resetBoard: () => void;
  applyBeat: (beat: LessonBeat) => void;
  setSpeaking: (speaking: boolean, intensity?: number) => void;
  setListening: (listening: boolean) => void;
  setEmotion: (emotion: TeacherEmotion) => void;
}

interface ClassroomStageProps {
  onBoardTap?: (payload: { id: string; label: string; content: string }) => void;
  onQuizAnswer?: (payload: { correct: boolean; question?: string }) => void;
}

export const ClassroomStage = forwardRef<
  ClassroomStageHandle,
  ClassroomStageProps
>(function ClassroomStage({ onBoardTap, onQuizAnswer }, ref) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const html = useMemo(() => buildClassroomHtml(), []);

  const post = (data: Record<string, unknown>) => {
    iframeRef.current?.contentWindow?.postMessage(data, "*");
  };

  useImperativeHandle(ref, () => ({
    resetBoard: () => post({ cmd: "resetBoard" }),
    applyBeat: (beat: LessonBeat) => post({ cmd: "applyBeat", beat }),
    setSpeaking: (speaking: boolean, intensity = 0.7) =>
      post({ cmd: "setSpeaking", speaking, intensity }),
    setListening: (listening: boolean) => post({ cmd: "setListening", listening }),
    setEmotion: (emotion: TeacherEmotion) => post({ cmd: "setEmotion", emotion }),
  }));

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      const data = event.data as
        | { source?: string; type?: string; payload?: unknown }
        | undefined;
      if (!data || data.source !== "ai-tutor-classroom") return;
      if (data.type === "board_tap" && onBoardTap) {
        onBoardTap(
          data.payload as { id: string; label: string; content: string },
        );
      } else if (data.type === "quiz_answer" && onQuizAnswer) {
        onQuizAnswer(data.payload as { correct: boolean; question?: string });
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onBoardTap, onQuizAnswer]);

  return (
    <iframe
      ref={iframeRef}
      title="3D AI Tutor Classroom"
      srcDoc={html}
      sandbox="allow-scripts allow-same-origin"
      className="h-full w-full border-0 bg-zinc-950"
    />
  );
});
