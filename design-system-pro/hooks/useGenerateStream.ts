/**
 * useGenerateStream
 *
 * Hook for streaming code generation from the backend via Server-Sent Events.
 * Uses fetch + ReadableStream (not EventSource) so we can send POST body + auth headers.
 *
 * Backend endpoint: POST /api/generate/stream
 *
 * SSE events received:
 *  { type: 'progress', message: string }
 *  { type: 'plan',     data: BuildPlan }
 *  { type: 'file',     data: { path: string; content: string } }
 *  { type: 'complete', data: { success, pipeline, outputDir, duration, filesCreated, flows } }
 *  { type: 'error',    message: string }
 */

import { useRef, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const API_URL = import.meta.env.VITE_API_URL ?? '';

export type SSEEventType = 'start' | 'progress' | 'plan' | 'file' | 'complete' | 'error' | 'abort';

export interface SSEStartEvent {
  type: 'start';
  data?: {
    pipeline?: string;
    prompt?: string;
  };
}

export interface SSEProgressEvent {
  type: 'progress';
  message: string;
}

export interface SSEPlanEvent {
  type: 'plan';
  data: {
    flows: Array<{ name: string; frames: string[]; estimatedTime: number }>;
    totalFrames: number;
    estimatedMinutes: number;
  };
}

export interface SSEFileEvent {
  type: 'file';
  data: { path: string; content: string };
}

export interface SandpackFileMap {
  [path: string]: { code: string; hidden?: boolean };
}

export interface SSECompleteEvent {
  type: 'complete';
  data: {
    success: boolean;
    pipeline: 'quick' | 'full' | 'chat';
    outputDir: string;
    duration: number;
    filesCreated: string[];
    flows?: string[];
    sandpackFiles?: SandpackFileMap;
    chatResponse?: string;
    repoUrl?: string;
    journey?: any; // Structured agent execution timeline from JourneyTracker
  };
}

export interface SSEErrorEvent {
  type: 'error';
  message: string;
  errorType?: 'insufficient_credits' | 'server_error' | 'unknown';
  balance?: number;
  required?: number;
}

export interface SSEAbortEvent {
  type: 'abort';
  message: string;
}

export type SSEEvent =
  | SSEStartEvent
  | SSEProgressEvent
  | SSEPlanEvent
  | SSEFileEvent
  | SSECompleteEvent
  | SSEErrorEvent
  | SSEAbortEvent;

export interface GenerateOptions {
  prompt?: string;
  sessionId?: string;
  figmaFileKey?: string;
  figmaFrameIds?: string[];   // Selected frame node IDs to build (empty = build all)
  forcePipeline?: 'quick' | 'full';
}

export function useGenerateStream() {
  const [isGenerating, setIsGenerating] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(
    async (options: GenerateOptions, onEvent: (event: SSEEvent) => void) => {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;

      abortRef.current = new AbortController();
      setIsGenerating(true);

      try {
        const response = await fetch(`${API_URL}/api/generate/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {})
          },
          body: JSON.stringify(options),
          signal: abortRef.current.signal
        });

        if (!response.ok) {
          // Handle 402 Payment Required (insufficient credits) specially
          if (response.status === 402) {
            try {
              const errorData = await response.json();
              // Send structured credit error event
              onEvent({
                type: 'error',
                message: errorData.message || 'Insufficient balance',
                errorType: 'insufficient_credits',
                balance: errorData.balance,
                required: errorData.required
              });
              setIsGenerating(false);
              return;
            } catch {
              // If JSON parsing fails, fall through to generic error
            }
          }

          // Generic server error
          throw new Error(`Server error: HTTP ${response.status}`);
        }

        if (!response.body) {
          throw new Error('No response body from server');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        // Read the stream chunk by chunk
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // SSE format: events are separated by double newlines
          // Each event looks like: "data: {...}\n\n"
          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? ''; // Keep incomplete last chunk

          for (const part of parts) {
            const trimmed = part.trim();
            if (!trimmed.startsWith('data: ')) continue;

            try {
              const event: SSEEvent = JSON.parse(trimmed.slice(6));
              onEvent(event);

              // Stream ends naturally after complete, error, or abort
              if (event.type === 'complete' || event.type === 'error' || event.type === 'abort') {
                setIsGenerating(false);
                return;
              }
            } catch {
              // Malformed JSON — skip silently
            }
          }
        }
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          onEvent({ type: 'error', message: err.message ?? 'Unknown error' });
        }
      } finally {
        setIsGenerating(false);
      }
    },
    []
  );

  const abort = useCallback(() => {
    abortRef.current?.abort();
    setIsGenerating(false);
  }, []);

  return { start, abort, isGenerating };
}
