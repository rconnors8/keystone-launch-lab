"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import type { PhaseId } from "@/lib/state/venture-state";

type Msg = { id: string; role: "user" | "assistant"; content: string };

/** Streamed chat with the mentor persona. History is saved per venture. */
export function MentorPanel({ ventureId, phase }: { ventureId: string; phase: PhaseId }) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ messages: Msg[] }>(`/api/ventures/${ventureId}/chat`)
      .then((r) => setMessages(r.messages))
      .catch(() => setError("Could not load the chat."));
  }, [ventureId]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || streaming) return;
    setInput("");
    setError(null);
    setStreaming(true);
    const reply: Msg = { id: `a${Date.now()}`, role: "assistant", content: "" };
    setMessages((m) => [...m, { id: `u${Date.now()}`, role: "user", content: text }, reply]);
    try {
      const res = await fetch(`/api/ventures/${ventureId}/chat`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text, phase }),
      });
      if (!res.ok || !res.body) throw new Error("The mentor is unavailable right now.");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((m) => m.map((x) => (x.id === reply.id ? { ...x, content: x.content + chunk } : x)));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setStreaming(false);
    }
  }

  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4">
        <CardTitle className="text-sm">Mentor</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 px-4">
        <div className="flex max-h-80 flex-col gap-2 overflow-y-auto text-sm" data-testid="mentor-messages" aria-live="polite">
          {messages.length === 0 && <p className="text-muted-foreground">Ask anything about this phase.</p>}
          {messages.map((m) => (
            <p
              key={m.id}
              className={m.role === "user" ? "bg-accent ml-6 rounded-lg px-3 py-2" : "bg-muted mr-6 rounded-lg px-3 py-2 whitespace-pre-wrap"}
            >
              {m.content || "…"}
            </p>
          ))}
          <div ref={end} />
        </div>
        {error && <p className="text-destructive text-xs">{error}</p>}
        <form onSubmit={send} className="flex flex-col gap-2">
          <Textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask the mentor"
            aria-label="Message the mentor"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <Button type="submit" size="sm" disabled={streaming || !input.trim()}>
            {streaming ? "Thinking" : "Send"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
