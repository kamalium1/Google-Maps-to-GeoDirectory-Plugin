"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot,
  Eraser,
  Globe,
  Image as ImageIcon,
  Loader2,
  Send,
  Sparkles,
  Tags,
  User,
  FileText,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import type { ChatMessage, Place } from "@/lib/types";
import { AIDescribeDialog } from "./AIDescribeDialog";
import { AICategorizeDialog } from "./AICategorizeDialog";
import { AIEnrichDialog } from "./AIEnrichDialog";
import { AIImageDialog } from "./AIImageDialog";

/* ------------------------------------------------------------------ */
/*  Constants & helpers                                               */
/* ------------------------------------------------------------------ */

const SUGGESTIONS = [
  "Summarize my places",
  "Which region has the most mosques?",
  "How do I export to GeoDirectory?",
  "Find top-rated places",
] as const;

const WELCOME: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Assalamu alaikum! I'm **Diriya AI**. Ask me anything about your scraped places, or pick a suggestion below to get started.",
  createdAt: new Date().toISOString(),
};

function newId(): string {
  return `msg_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

/** Render markdown-lite: paragraphs, **bold**, and bullet lists. */
function renderMarkdownLite(text: string): React.ReactNode {
  const blocks = text.split(/\n{2,}/);
  return blocks.map((block, bi) => {
    const lines = block.split(/\n/);
    const isBulletList = lines.every((l) => /^\s*([-*]|\d+\.)\s+/.test(l));
    if (isBulletList && lines.length > 0) {
      const ordered = /^\s*\d+\.\s+/.test(lines[0]);
      const items = lines.map((l) => l.replace(/^\s*([-*]|\d+\.)\s+/, ""));
      const Tag = ordered ? "ol" : "ul";
      return (
        <Tag
          key={bi}
          className={cn(
            "my-1 space-y-1 pl-5",
            ordered ? "list-decimal" : "list-disc"
          )}
        >
          {items.map((it, i) => (
            <li key={i}>{renderInline(it)}</li>
          ))}
        </Tag>
      );
    }
    return (
      <p key={bi} className="my-1 last:mb-0">
        {lines.map((l, i) => (
          <React.Fragment key={i}>
            {renderInline(l)}
            {i < lines.length - 1 && <br />}
          </React.Fragment>
        ))}
      </p>
    );
  });
}

/** Render inline markdown: **bold** and `code`. */
function renderInline(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  // Split on **bold** or `code` while keeping the delimiters.
  const regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    const token = m[0];
    if (token.startsWith("**")) {
      parts.push(
        <strong key={key++} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else {
      parts.push(
        <code
          key={key++}
          className="rounded bg-muted px-1 py-0.5 text-[0.85em] font-mono"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    last = m.index + token.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/* ------------------------------------------------------------------ */
/*  AI tools (open the dialogs)                                        */
/* ------------------------------------------------------------------ */

interface AIToolButton {
  id: string;
  label: string;
  icon: typeof Sparkles;
  description: string;
  onOpen: () => void;
}

/* ------------------------------------------------------------------ */
/*  Message bubble                                                     */
/* ------------------------------------------------------------------ */

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === "user";
  const isError = msg.role === "assistant" && msg.content.startsWith("[error]");
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "flex w-full gap-2",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser && (
        <span
          aria-hidden="true"
          className={cn(
            "mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full",
            isError
              ? "bg-destructive/15 text-destructive"
              : "bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
          )}
        >
          {isError ? <Bot className="size-4" /> : <Sparkles className="size-4" />}
        </span>
      )}
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-sm sm:max-w-[75%]",
          isUser
            ? "rounded-br-md bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
            : isError
              ? "rounded-bl-md border border-destructive/30 bg-destructive/5 text-foreground"
              : "rounded-bl-md border border-border bg-card text-card-foreground"
        )}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap break-words">{msg.content}</p>
        ) : (
          <div className="prose prose-sm max-w-none break-words text-sm leading-relaxed">
            {renderMarkdownLite(msg.content)}
          </div>
        )}
      </div>
      {isUser && (
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
        >
          <User className="size-4" />
        </span>
      )}
    </motion.div>
  );
}

/** Animated typing indicator (three bouncing dots). */
function TypingIndicator() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex w-full justify-start gap-2"
      aria-live="polite"
      aria-label="Assistant is typing"
    >
      <span
        aria-hidden="true"
        className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-chart-2 text-primary-foreground"
      >
        <Sparkles className="size-4" />
      </span>
      <div className="inline-flex items-center gap-1 rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-3">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-2 rounded-full bg-primary"
            animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
            transition={{
              duration: 0.9,
              repeat: Infinity,
              delay: i * 0.15,
              ease: "easeInOut",
            }}
          />
        ))}
      </div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main tab component                                                 */
/* ------------------------------------------------------------------ */

export function AIAssistantTab() {
  const places = useStore((s) => s.places);
  const selectedIds = useStore((s) => s.selectedIds);
  const { toast } = useToast();

  const [messages, setMessages] = React.useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Dialog open state for each AI tool.
  const [describeOpen, setDescribeOpen] = React.useState(false);
  const [categorizeOpen, setCategorizeOpen] = React.useState(false);
  const [enrichOpen, setEnrichOpen] = React.useState(false);
  const [imageOpen, setImageOpen] = React.useState(false);

  // The place used for Enrich/Image tools — defaults to first selected,
  // else first place overall. May be null if no places exist.
  const enrichPlace: Place | null = React.useMemo(() => {
    if (places.length === 0) return null;
    const sel = places.find((p) => selectedIds.includes(p.id));
    return sel ?? places[0] ?? null;
  }, [places, selectedIds]);

  // Auto-scroll to bottom on new messages / loading.
  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  const send = React.useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;

      const userMsg: ChatMessage = {
        id: newId(),
        role: "user",
        content: trimmed,
        createdAt: new Date().toISOString(),
      };
      const history = [...messages, userMsg];
      setMessages(history);
      setInput("");
      setLoading(true);
      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history, places }),
        });
        if (!res.ok) {
          const t = await res.text().catch(() => "");
          throw new Error(
            `Status ${res.status}${t ? `: ${t.slice(0, 200)}` : ""}`
          );
        }
        const data = (await res.json()) as { reply?: string };
        const reply =
          typeof data.reply === "string" && data.reply.trim().length > 0
            ? data.reply.trim()
            : "Sorry, I couldn't generate a response. Please try again.";
        setMessages((prev) => [
          ...prev,
          {
            id: newId(),
            role: "assistant",
            content: reply,
            createdAt: new Date().toISOString(),
          },
        ]);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to reach the AI service.";
        toast({
          variant: "destructive",
          title: "AI request failed",
          description: msg,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: newId(),
            role: "assistant",
            content: `[error] I couldn't complete that request. ${msg}`,
            createdAt: new Date().toISOString(),
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, places, toast]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(input);
    }
  };

  const handleClear = () => {
    setMessages([WELCOME]);
    setInput("");
    toast({ title: "Chat cleared", description: "Started a fresh conversation." });
  };

  const tools: AIToolButton[] = [
    {
      id: "describe",
      label: "AI Descriptions",
      icon: FileText,
      description: "Generate marketing copy for selected places.",
      onOpen: () => setDescribeOpen(true),
    },
    {
      id: "categorize",
      label: "Auto-categorize",
      icon: Tags,
      description: "Let AI assign a category to each place.",
      onOpen: () => setCategorizeOpen(true),
    },
    {
      id: "enrich",
      label: "Web Enrich",
      icon: Globe,
      description: "Pull extra info from the web for a place.",
      onOpen: () => setEnrichOpen(true),
    },
    {
      id: "image",
      label: "AI Image",
      icon: ImageIcon,
      description: "Generate a representative image for a place.",
      onOpen: () => setImageOpen(true),
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header / hero card */}
      <Card className="overflow-hidden">
        <CardHeader className="gap-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="inline-flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm"
              >
                <Sparkles className="size-5" />
              </span>
              <div>
                <CardTitle className="text-lg">
                  Diriya AI Assistant
                </CardTitle>
                <CardDescription>
                  Ask about your data or how to use the tool — answers are
                  grounded in the {places.length}{" "}
                  {places.length === 1 ? "place" : "places"} you currently have
                  loaded.
                </CardDescription>
              </div>
            </div>
            <Badge className="gap-1 border-primary/20 bg-primary/10 text-primary">
              <Bot className="size-3" />
              {places.length} {places.length === 1 ? "place" : "places"} in context
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Suggestion chips */}
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <Button
                key={s}
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => send(s)}
                className="h-9 gap-1.5 rounded-full border-primary/30 text-primary hover:bg-primary/10"
              >
                <Sparkles className="size-3.5" />
                {s}
              </Button>
            ))}
          </div>

          {/* Messages list */}
          <div
            ref={scrollRef}
            className="emerald-scroll flex max-h-[55vh] min-h-[280px] flex-col gap-3 overflow-y-auto rounded-lg border border-border/60 bg-muted/30 p-3"
            role="log"
            aria-live="polite"
            aria-label="Chat messages"
          >
            <AnimatePresence initial={false}>
              {messages.map((m) => (
                <MessageBubble key={m.id} msg={m} />
              ))}
            </AnimatePresence>
            {loading && <TypingIndicator />}
            {messages.length === 1 && !loading && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Tip: press{" "}
                <kbd className="rounded border bg-background px-1 font-mono text-[10px]">
                  Enter
                </kbd>{" "}
                to send,{" "}
                <kbd className="rounded border bg-background px-1 font-mono text-[10px]">
                  Shift+Enter
                </kbd>{" "}
                for a newline.
              </p>
            )}
          </div>

          {/* Input row */}
          <div className="flex items-end gap-2">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Diriya AI… (e.g. list the top 5 rated places)"
              rows={1}
              disabled={loading}
              aria-label="Message Diriya AI"
              className="min-h-11 max-h-40 flex-1 resize-none"
            />
            <Button
              type="button"
              onClick={() => send(input)}
              disabled={loading || input.trim().length === 0}
              className="h-11 gap-2 bg-gradient-to-br from-primary to-chart-2 text-primary-foreground shadow-sm hover:opacity-95"
              aria-label="Send message"
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              {loading
                ? "Thinking…"
                : `${messages.length} message${
                    messages.length === 1 ? "" : "s"
                  } in this conversation`}
            </p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={loading || messages.length <= 1}
              className="h-8 gap-1.5 text-muted-foreground hover:text-foreground"
              aria-label="Clear chat"
            >
              <Eraser className="size-3.5" />
              Clear chat
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI tools row */}
      <div>
        <div className="mb-2 flex items-center gap-2">
          <Sparkles className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-semibold">AI tools</h2>
          <span className="text-xs text-muted-foreground">
            Operate on selected places or your whole dataset
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {tools.map((t) => {
            const Icon = t.icon;
            const disabled = places.length === 0;
            return (
              <Button
                key={t.id}
                type="button"
                variant="outline"
                onClick={t.onOpen}
                disabled={disabled}
                className="h-auto flex-col items-start gap-1.5 border-primary/20 p-4 text-left hover:border-primary/50 hover:bg-primary/5"
                aria-label={t.label}
              >
                <span className="flex w-full items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary"
                  >
                    <Icon className="size-4" />
                  </span>
                  <span className="text-sm font-semibold">{t.label}</span>
                </span>
                <span className="text-xs font-normal text-muted-foreground">
                  {t.description}
                </span>
              </Button>
            );
          })}
        </div>
        {places.length === 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Load demo data or run a scrape to enable the AI tools.
          </p>
        )}
      </div>

      {/* Dialogs */}
      <AIDescribeDialog open={describeOpen} onClose={() => setDescribeOpen(false)} />
      <AICategorizeDialog
        open={categorizeOpen}
        onClose={() => setCategorizeOpen(false)}
      />
      <AIEnrichDialog
        open={enrichOpen}
        onClose={() => setEnrichOpen(false)}
        place={enrichPlace}
      />
      <AIImageDialog
        open={imageOpen}
        onClose={() => setImageOpen(false)}
        place={enrichPlace}
      />
    </div>
  );
}

export default AIAssistantTab;
