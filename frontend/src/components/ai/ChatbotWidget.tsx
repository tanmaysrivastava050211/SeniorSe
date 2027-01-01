import { useState, useRef, useEffect } from "react";
import { useChatbotMessage } from "@/hooks/useAI";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  disclaimer?: string;
}

const QUICK_PROMPTS = [
  "How does the handover code work?",
  "Is payment safe on SeniorSe?",
  "Why is there no buyer-seller chat?",
  "How do I boost my listing?",
];

export function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "init",
      sender: "bot",
      text: "Hi! I am your SeniorSe Campus Assistant. How can I help you with buying, selling, or escrow protection today?",
      disclaimer: "Zero-cost offline assistant. Campus guidelines strictly enforced.",
    },
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatMutation = useChatbotMessage();

  useEffect(() => {
    if (isOpen && typeof messagesEndRef.current?.scrollIntoView === "function") {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSend = (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || chatMutation.isPending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    chatMutation.mutate(text, {
      onSuccess: (data) => {
        setMessages((prev) => [
          ...prev,
          {
            id: `b-${Date.now()}`,
            sender: "bot",
            text: data.reply,
            disclaimer: data.disclaimer,
          },
        ]);
      },
      onError: () => {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            sender: "bot",
            text: "Sorry, I could not process your query right now. Please check our Help Center or contact campus admin.",
          },
        ]);
      },
    });
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 sm:bottom-6 sm:right-6">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 rounded-full bg-primary-600 px-4 py-3 font-medium text-white shadow-lg transition-transform hover:scale-105 hover:bg-primary-700 focus:outline-none"
          aria-label="Open SeniorSe Assistant"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-black text-primary-600">
            ?
          </span>
          <span className="text-xs font-bold">Campus Help</span>
        </button>
      )}

      {/* Expanded Chat Window */}
      {isOpen && (
        <div className="flex h-[480px] w-[340px] flex-col overflow-hidden rounded-2xl border border-sage-200 bg-white shadow-2xl dark:border-ink-800 dark:bg-ink-900 sm:w-[380px]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-sage-100 bg-primary-600 px-4 py-3 text-white dark:border-ink-800">
            <div className="flex items-center gap-2">
              <img
                src="/logo.png"
                alt="SeniorSe"
                className="h-7 w-7 rounded-lg bg-white object-cover p-0.5"
              />
              <div>
                <h4 className="text-xs font-bold">SeniorSe Assistant</h4>
                <p className="text-[10px] text-primary-100">Zero-cost Campus Bot</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-lg p-1 text-white hover:bg-primary-700 focus:outline-none"
              aria-label="Close Assistant"
            >
              ✕
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.sender === "user"
                      ? "bg-primary-600 text-white"
                      : "bg-sage-100 text-ink-900 dark:bg-ink-800 dark:text-background"
                  }`}
                >
                  {m.text}
                </div>
                {m.disclaimer && (
                  <span className="mt-1 text-[10px] text-ink-500">
                    {m.disclaimer}
                  </span>
                )}
              </div>
            ))}
            {chatMutation.isPending && (
              <div className="flex items-center gap-1.5 text-[11px] text-ink-500">
                <span className="animate-pulse">Thinking...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts */}
          <div className="border-t border-sage-100 bg-sage-50/70 p-2 dark:border-ink-800 dark:bg-ink-950">
            <p className="text-[10px] font-semibold text-ink-500">Suggested questions:</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="rounded-full border border-sage-200 bg-white px-2 py-1 text-[10px] font-medium text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:bg-ink-900 dark:text-background dark:hover:bg-ink-800"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-sage-200 p-2.5 dark:border-ink-800 dark:bg-ink-900"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about payments, handover..."
              className="flex-1 rounded-xl border border-sage-300 px-3 py-2 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            />
            <button
              type="submit"
              disabled={!input.trim() || chatMutation.isPending}
              className="rounded-xl bg-primary-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-primary-700 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
