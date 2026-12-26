"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { siteConfig } from "@/lib/siteConfig";
import ChatTextarea from "./ChatTextarea";
import MobileContactMenu from "./MobileContactMenu";
import { connectChatSocket } from "@/lib/chatSocket";
import {
  CHAT_WELCOME_TEXT,
  CHAT_WELCOME_TEXT_EN,
  buildAutoReplyText,
} from "@/lib/chatWelcomeMessage";

interface Message {
  id: number;
  conversationId?: number;
  senderType: "SYSTEM" | "CUSTOMER" | "ADMIN" | "AGENT";
  senderName?: string | null;
  text: string;
  createdAt: string;
}

/* ─── Soft notify sound (autoplay-safe after first tap) ─── */
let audioCtx: AudioContext | null = null;

async function unlockVisitorAudio() {
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") await audioCtx.resume();
  } catch {
    /* ignore */
  }
}

function playVisitorNotify() {
  void (async () => {
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === "suspended") await audioCtx.resume();
      const now = audioCtx.currentTime;
      const beep = (freq: number, start: number, dur: number) => {
        const osc = audioCtx!.createOscillator();
        const gain = audioCtx!.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + start);
        gain.gain.setValueAtTime(0.0001, now + start);
        gain.gain.exponentialRampToValueAtTime(0.2, now + start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        osc.connect(gain);
        gain.connect(audioCtx!.destination);
        osc.start(now + start);
        osc.stop(now + start + dur + 0.02);
      };
      beep(988, 0, 0.16);
      beep(1319, 0.14, 0.2);
    } catch {
      /* blocked */
    }
  })();
}

function FacebookIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-3.5 h-3.5 inline-block align-[-2px] mr-1 shrink-0"
    >
      <path
        fill="#1877F2"
        d="M22 12.06C22 6.51 17.52 2 12 2S2 6.51 2 12.06c0 5 3.66 9.15 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.23.2 2.23.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.91h-2.34V22c4.78-.79 8.44-4.94 8.44-9.94Z"
      />
    </svg>
  );
}

function YoutubeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-3.5 h-3.5 inline-block align-[-2px] mr-1 shrink-0"
    >
      <path
        fill="#FF0000"
        d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.53 3.5 12 3.5 12 3.5s-7.53 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14C4.47 20.5 12 20.5 12 20.5s7.53 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8Z"
      />
      <path fill="#fff" d="M9.75 15.5v-7l6.25 3.5-6.25 3.5Z" />
    </svg>
  );
}

const CHAT_MIN_KEY = "fk_chat_min_at"; // মিনিমাইজ করার সময়
const CHAT_MIN_MS = 24 * 60 * 60 * 1000; // ২৪ ঘণ্টা

export default function ChatWidget() {
  const pathname = usePathname();
  const isEn = pathname?.startsWith("/en") ?? false;
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [typing, setTyping] = useState(false);
  const [minimized, setMinimized] = useState<boolean | null>(null);
  const minimizedRef = useRef(false);
  const [live, setLive] = useState(false);
  const [unread, setUnread] = useState(0);
  const [preview, setPreview] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  // 💬 "লাইভ চ্যাট – কিছু জানতে চান?" বাবল মিনিমাইজ অবস্থাতেও আসবে; রিপ্লাই এলে মোবাইলে প্রিভিউ দেখাবে
  const [menuOpen, setMenuOpen] = useState(false);
  const bubbleVisible = (showTooltip || unread > 0) && !isOpen && !menuOpen;

  // 📱 মোবাইলে অন্য পেজে গেলে শুরুর অবস্থায়
  useEffect(() => {
    setMenuOpen(false);
    if (window.matchMedia("(max-width: 767px)").matches) setIsOpen(false);
  }, [pathname]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isOpenRef = useRef(false);
  const conversationIdRef = useRef<number | null>(null);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  // 💬 স্পিচ বাবল: ৩.৫ সেকেন্ড পর আসবে, টাইপিং "..." তারপর লেখা, ৭ সেকেন্ডে মিলিয়ে যাবে,
  // প্রতি ৩০ সেকেন্ডে আবার। চ্যাট খুললে/বাবলে ক্লিক করলে এই সেশনে আর আসবে না।
  useEffect(() => {
    const isOff = () => {
      try {
        return sessionStorage.getItem("fk_chat_bubble_off") === "1";
      } catch {
        return false;
      }
    };
    if (isOff()) return;

    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const run = () => {
      if (!alive || isOff() || isOpenRef.current) return;
      setTyping(true);
      setShowTooltip(true);
      timers.push(setTimeout(() => setTyping(false), 1300));
      timers.push(setTimeout(() => setShowTooltip(false), 7500));
      timers.push(setTimeout(run, 30000));
    };

    timers.push(setTimeout(run, 3500));
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unlock = () => {
      timer = setTimeout(() => void unlockVisitorAudio(), 300);
    };
    window.addEventListener("pointerup", unlock, {
      once: true,
      capture: true,
    });
    return () => {
      window.removeEventListener("pointerup", unlock, true);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const toggleChat = () => {
    void unlockVisitorAudio();
    if (!isOpen) {
      setShowTooltip(false);
      setTyping(false);
      try {
        sessionStorage.setItem("fk_chat_bubble_off", "1");
      } catch {}
      setUnread(0);
      // ⏱️ ৩ সেকেন্ডের deferred timer শেষ হওয়ার আগেই user চ্যাট খুললে সাথে সাথে init করা
      if (!initialized) {
        void fetchInitChat();
      }
    }
    setIsOpen(!isOpen);
  };

  // ➖ মিনিমাইজ: ✕ চাপলে ২৪ ঘণ্টার জন্য ডান কিনারায় ছোট ট্যাব হয়ে থাকবে
  const minimizeChat = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowTooltip(false);
    setTyping(false);
    setMinimized(true);
    try {
      localStorage.setItem(CHAT_MIN_KEY, Date.now().toString());
    } catch {}
  };

  const restoreChat = () => {
    setMinimized(false);
    try {
      localStorage.removeItem(CHAT_MIN_KEY);
    } catch {}
  };

  useEffect(() => {
    minimizedRef.current = minimized === true;
  }, [minimized]);

  useEffect(() => {
    // 📱 মোবাইলে শুরু থেকেই মিনিমাইজ, ইউজার খুললে খুলবে। পিসিতে আগের মতো ডিফল্ট খোলা
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    let initial = mobile;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const saved = mobile ? null : localStorage.getItem(CHAT_MIN_KEY);
      if (saved) {
        const left = CHAT_MIN_MS - (Date.now() - parseInt(saved, 10));
        if (left > 0) {
          initial = true;
          timer = setTimeout(restoreChat, left);
        } else {
          localStorage.removeItem(CHAT_MIN_KEY);
        }
      }
    } catch {}
    setMinimized(initial);
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  // ⏱️ অটো-লুকানো: প্রথম ভিজিটে ১ মিনিট, রিলোড/অন্য পেজে গেলে আবার ৩০ সেকেন্ড
  const autoHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoHiddenRef = useRef(false);
  const firstPathRef = useRef(true);

  const userMinimized = () => {
    try {
      return !!localStorage.getItem(CHAT_MIN_KEY);
    } catch {
      return false;
    }
  };

  const scheduleAutoHide = useCallback((ms: number) => {
    if (autoHideTimer.current) clearTimeout(autoHideTimer.current);
    autoHideTimer.current = setTimeout(function check() {
      // চ্যাট খোলা থাকলে (কথা চলছে) লুকাবে না, ১০ সেকেন্ড পর আবার দেখবে
      if (isOpenRef.current) {
        autoHideTimer.current = setTimeout(check, 10000);
        return;
      }
      autoHiddenRef.current = true;
      setMinimized(true); // localStorage এ লেখা হয় না, তাই রিলোডে ফিরে আসবে
    }, ms);
  }, []);

  useEffect(() => {
    // 📱 মোবাইলে অটো-লুকানো নেই (শুরু থেকেই মিনিমাইজ)
    if (window.matchMedia("(max-width: 767px)").matches) return;
    if (userMinimized()) return; // ইউজার নিজে ✕ দিয়ে থাকলে ২৪ ঘণ্টার নিয়মই চলবে
    let first = true;
    try {
      first = sessionStorage.getItem("fk_chat_seen") !== "1";
      sessionStorage.setItem("fk_chat_seen", "1");
    } catch {}
    scheduleAutoHide(first ? 60000 : 30000);
    return () => {
      if (autoHideTimer.current) clearTimeout(autoHideTimer.current);
    };
  }, [scheduleAutoHide]);

  // অন্য পেজে গেলে (রিলোড ছাড়া) অটো-লুকানো চ্যাট আবার ৩০ সেকেন্ডের জন্য আসবে
  useEffect(() => {
    if (firstPathRef.current) {
      firstPathRef.current = false;
      return;
    }
    if (userMinimized() || !autoHiddenRef.current) return;
    autoHiddenRef.current = false;
    setMinimized(false);
    scheduleAutoHide(30000);
  }, [pathname, scheduleAutoHide]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen]);

  const fetchInitChat = useCallback(async () => {
    try {
      // 🔒 ক্যাশড init = দুই ডিভাইসে একই visitorId — আটকানো
      const res = await fetch("/api/chat/init", {
        cache: "no-store",
        credentials: "same-origin",
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();
      if (data.conversationId) {
        conversationIdRef.current = Number(data.conversationId);
      }
      if (data.messages) {
        setMessages(
          data.messages.length > 0
            ? data.messages
            : [
                {
                  id: -1,
                  senderType: "SYSTEM",
                  text: isEn ? CHAT_WELCOME_TEXT_EN : CHAT_WELCOME_TEXT,
                  createdAt: new Date().toISOString(),
                },
              ],
        );
        setInitialized(true);
      }
    } catch (err) {
      console.error("Failed to load chat history:", err);
    }
  }, [isEn]);

  // 🚀 পেজ লোডের সাথে সাথে চ্যাট init/WebSocket যুক্ত না করে, ৩ সেকেন্ড পর ব্যাকগ্রাউন্ডে যুক্ত হচ্ছে —
  // যাতে প্রথম রেন্ডার/LCP-তে এক্সট্রা নেটওয়ার্ক কল বাধা না দেয়
  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchInitChat();
    }, 3000);
    return () => clearTimeout(timer);
  }, [fetchInitChat]);

  useEffect(() => {
    if (!initialized) return;

    let closedByUs = false;

    const connect = () => {
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {
          /* ignore */
        }
      }

      const ws = connectChatSocket({
        onConnected: () => setLive(true),
        onMessage: (data) => {
          const msg = data as Message;
          // 🔒 অন্য কনভারসেশনের মেসেজ ক্লায়েন্টেও ফেলে দাও (সার্ভার ফিল্টারের ব্যাকআপ)
          if (
            msg.conversationId != null &&
            conversationIdRef.current != null &&
            Number(msg.conversationId) !== conversationIdRef.current
          ) {
            return;
          }

          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            const withoutTemp = prev.filter(
              (m) =>
                !(
                  m.id > 1e12 &&
                  m.text === msg.text
                ),
            );
            return [...withoutTemp, msg];
          });

          const isStaff =
            msg.senderType === "ADMIN" ||
            msg.senderType === "AGENT" ||
            msg.senderType === "SYSTEM";

          if (isStaff && !isOpenRef.current) {
            setUnread((n) => n + 1);
            setPreview(msg.text);
            playVisitorNotify();
            setShowTooltip(true);
            restoreChat();
          }
        },
        onError: () => setLive(false),
        onClose: () => {
          setLive(false);
          if (!closedByUs) {
            reconnectTimer.current = setTimeout(connect, 2000);
          }
        },
      });
      wsRef.current = ws;
    };

    connect();

    return () => {
      closedByUs = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
      wsRef.current = null;
      setLive(false);
    };
  }, [initialized]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || loading) return;

    const userText = inputText;
    setInputText("");

    const tempMessage: Message = {
      id: Date.now(),
      senderType: "CUSTOMER",
      text: userText,
      createdAt: new Date().toISOString(),
    };
    // প্রথম মেসেজ হলে সার্ভারের অপেক্ষা না করে স্বয়ংক্রিয় বার্তা দেখানো
    const tempReplyId = tempMessage.id + 1;
    const isFirst = initialized && conversationIdRef.current === null;
    const instantReply: Message = {
      id: tempReplyId,
      senderType: "SYSTEM",
      text: buildAutoReplyText(
        siteConfig.contact.whatsapp,
        siteConfig.contact.phoneDisplay,
        userText.trim(),
        isEn,
      ),
      createdAt: tempMessage.createdAt,
    };
    setMessages((prev) =>
      isFirst ? [...prev, tempMessage, instantReply] : [...prev, tempMessage],
    );
    setLoading(true);

    try {
      const res = await fetch("/api/chat/send", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "x-locale": isEn ? "en" : "bn",
        },
        body: JSON.stringify({ text: userText }),
      });

      if (!res.ok) throw new Error("Failed to send message");

      const data = await res.json();
      if (data?.conversationId) {
        conversationIdRef.current = Number(data.conversationId);
      }
      // অস্থায়ী বার্তা সরিয়ে সার্ভারের আসল বার্তা বসানো
      setMessages((prev) => {
        const rest = prev.filter((m) => m.id !== tempReplyId);
        const real: Message | null = data?.autoReply ?? null;
        return real && !rest.some((m) => m.id === real.id)
          ? [...rest, real]
          : rest;
      });
    } catch (err) {
      console.error("Message send failed:", err);
      setMessages((prev) => prev.filter((m) => m.id !== tempReplyId));
    } finally {
      setLoading(false);
    }
  };

  const renderMessageText = (text: string, isCustomer: boolean) => {
    // [লেবেল](url) ফরম্যাট আর সাধারণ বেয়ার URL — দুটোই চিনবে
    const linkRegex =
      /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s]+)/g;
    const linkClass = `underline font-medium break-all transition-colors ${
      isCustomer
        ? "text-emerald-100 hover:text-white"
        : "text-blue-600 hover:text-blue-800"
    }`;

    const renderLine = (line: string, lineKey: number) => {
      const nodes: (string | ReactNode)[] = [];
      let lastIndex = 0;
      let partIndex = 0;
      let match: RegExpExecArray | null;
      linkRegex.lastIndex = 0;
      while ((match = linkRegex.exec(line)) !== null) {
        if (match.index > lastIndex) {
          nodes.push(line.slice(lastIndex, match.index));
        }
        const [, label, labeledUrl, bareUrl] = match;
        const url = labeledUrl || bareUrl;
        const lower = (label || url).toLowerCase();
        nodes.push(
          <a
            key={`${lineKey}-${partIndex++}`}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={`${linkClass} inline-flex items-center`}
          >
            {lower.includes("facebook") && <FacebookIcon />}
            {lower.includes("youtube") && <YoutubeIcon />}
            {label || url}
          </a>,
        );
        lastIndex = match.index + match[0].length;
      }
      if (lastIndex < line.length) nodes.push(line.slice(lastIndex));
      return nodes;
    };

    return text.split("\n").map((line, i) => (
      <span key={i}>
        {renderLine(line, i)}
        <br />
      </span>
    ));
  };

  if (minimized === null) return null;

  return (
    <div className="fixed right-4 bottom-20 md:bottom-24 z-[60]">
      {/* চ্যাট মেনু বা চ্যাট বক্স খোলা থাকলে উপরে যান বাটন লুকাবে */}
      {(menuOpen || isOpen) && <style>{".fk-top-btn{display:none !important}"}</style>}
      {isOpen && (
        <div className="bg-white w-[calc(100vw-2rem)] max-w-[360px] h-[min(470px,72vh)] rounded-3xl shadow-2xl flex flex-col border border-gray-100 overflow-hidden mb-3 transition-all duration-300">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#055a36] to-[#034026] text-white px-4 py-3.5 flex justify-between items-center shadow-md">
            <span aria-hidden className="pointer-events-none absolute -top-8 -right-6 h-24 w-24 rounded-full bg-white/10" />
            <span aria-hidden className="pointer-events-none absolute -bottom-10 left-16 h-20 w-20 rounded-full bg-white/5" />
            <div className="relative z-10 flex items-center gap-3">
              <div className="relative">
                <Image
                  src={siteConfig.domain.logo}
                  alt={siteConfig.brand.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 rounded-full object-cover border-2 border-white/80 shadow"
                />
                <span
                  className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#055a36] ${live ? "bg-green-400" : "bg-yellow-300 animate-pulse"}`}
                />
              </div>
              <div>
                <h3 className="font-bold text-sm sm:text-[15px] tracking-wide leading-tight">
                  Farmer Kamol
                </h3>
                <p className="text-[10px] sm:text-[11px] text-emerald-100">
                  {live
                    ? isEn
                      ? "Support · Online"
                      : "সাপোর্ট · অনলাইন"
                    : isEn
                      ? "Connecting..."
                      : "সংযোগ হচ্ছে..."}
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="relative z-10 text-white/80 hover:text-white p-1.5 rounded-full hover:bg-white/15 transition cursor-pointer"
            >
              <svg
                className="w-4 h-4 sm:w-5 sm:h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          <div className="flex-1 p-3.5 overflow-y-auto bg-gradient-to-b from-[#f2faf5] to-white space-y-3 text-xs sm:text-sm">
            {messages.map((msg) => {
              const isCustomer = msg.senderType === "CUSTOMER";
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-1.5 ${isCustomer ? "justify-end" : "justify-start"}`}
                >
                  {!isCustomer && (
                    <Image
                      src={siteConfig.domain.logo}
                      alt=""
                      width={24}
                      height={24}
                      className="h-6 w-6 shrink-0 rounded-full object-cover border border-gray-200"
                    />
                  )}
                  <div
                    className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-[12px] sm:text-[13px] leading-relaxed ${
                      isCustomer
                        ? "bg-gradient-to-br from-[#055a36] to-[#034026] text-white rounded-br-md shadow-md"
                        : "bg-white text-gray-800 border border-emerald-100 rounded-bl-md shadow-sm"
                    }`}
                  >
                    {(msg.senderType === "ADMIN" ||
                      msg.senderType === "AGENT") && (
                      <span className="block text-[10px] font-semibold text-green-700 mb-0.5">
                        {msg.senderName ||
                          (msg.senderType === "AGENT"
                            ? isEn
                              ? "Agent"
                              : "এজেন্ট"
                            : isEn
                              ? "Support"
                              : "সাপোর্ট")}
                      </span>
                    )}
                    {renderMessageText(msg.text, isCustomer)}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          <form
            onSubmit={handleSendMessage}
            className="p-3 bg-white border-t border-gray-100 flex items-center gap-2"
          >
            <ChatTextarea
              value={inputText}
              onChange={setInputText}
              placeholder={isEn ? "Type your question..." : "আপনার প্রশ্নটি লিখুন..."}
              className="flex-1 min-w-0 border border-gray-200 bg-gray-50 rounded-2xl px-4 py-2 text-xs sm:text-[13px] focus:outline-none focus:bg-white focus:border-[#055a36] text-gray-800"
            />
            <button
              type="submit"
              disabled={!inputText.trim() || loading}
              className="bg-gradient-to-br from-[#055a36] to-[#034026] text-white p-2.5 rounded-full shadow-md hover:brightness-110 disabled:opacity-50 transition cursor-pointer hover:scale-105 active:scale-95"
            >
              <svg
                className="w-3.5 h-3.5 sm:w-4 sm:h-4 transform rotate-90"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
              </svg>
            </button>
          </form>
        </div>
      )}

<div className="relative flex items-center justify-end">
        {/* 💬 স্পিচ বাবল (মিনিমাইজ হলে ট্যাবের পাশে সরে যায়) */}
        <div
          className={`absolute right-full mr-3 transition-transform duration-500 ease-in-out motion-reduce:transition-none ${
            minimized ? "md:translate-x-[164px]" : "translate-x-0"
          }`}
        >
          <button
            type="button"
            onClick={() => {
              if (minimized) restoreChat();
              toggleChat();
            }}
            aria-hidden={!bubbleVisible}
            tabIndex={bubbleVisible ? 0 : -1}
            className={`relative whitespace-nowrap bg-gray-900 text-white text-[11px] sm:text-xs py-2 px-3 rounded-2xl shadow-lg flex items-center gap-1.5 border border-gray-700 cursor-pointer transition-all duration-500 motion-reduce:transition-none ${
              bubbleVisible
                ? "opacity-100 translate-x-0"
                : "opacity-0 translate-x-4 pointer-events-none"
            }`}
          >
            {typing && unread === 0 ? (
              <span className="flex items-center gap-1 px-1 py-0.5" aria-label="typing">
                <span className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce motion-reduce:animate-none" />
                <span className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce [animation-delay:150ms] motion-reduce:animate-none" />
                <span className="w-1.5 h-1.5 rounded-full bg-gray-300 animate-bounce [animation-delay:300ms] motion-reduce:animate-none" />
              </span>
            ) : unread > 0 ? (
              isMobile && preview ? (
                <span className="block max-w-[200px] whitespace-normal break-words text-left leading-snug line-clamp-2">
                  {preview}
                </span>
              ) : (
                <span>
                  {isEn
                    ? `💬 New reply (${unread})`
                    : `💬 নতুন রিপ্লাই এসেছে (${unread})`}
                </span>
              )
            ) : (
              <>
                <span className="hidden sm:inline">
                  {isEn ? "💬 Live Chat – Need any help?" : "💬 লাইভ চ্যাট – কিছু জানতে চান?"}
                </span>
                <span className="sm:hidden">
                  {isEn ? "Live Chat 💬" : "লাইভ চ্যাট 💬"}
                </span>
              </>
            )}
            <div className="absolute right-[-5px] top-1/2 -translate-y-1/2 w-0 h-0 border-t-[5px] border-t-transparent border-b-[5px] border-b-transparent border-l-[6px] border-l-gray-900" />
          </button>
        </div>

        {/* ◀ মিনিমাইজ অবস্থায় ডান কিনারার ছোট ট্যাব (স্মুথ স্লাইড ইন) */}
        <button
          type="button"
          onClick={restoreChat}
          tabIndex={minimized ? 0 : -1}
          aria-label={isEn ? "Show live chat" : "লাইভ চ্যাট দেখান"}
          className={`max-md:hidden absolute -right-4 top-1/2 -mt-6 flex h-12 w-7 items-center justify-center rounded-l-full bg-[#055a36] text-white shadow-lg cursor-pointer transition-all duration-500 ease-in-out hover:w-9 motion-reduce:transition-none ${
            minimized
              ? "translate-x-0 opacity-100"
              : "translate-x-full opacity-0 pointer-events-none"
          }`}
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>

        {/* মূল বাটন (মিনিমাইজ হলে ডানে স্লাইড করে বেরিয়ে যায়) */}
        <div
          aria-hidden={minimized}
          className={`max-md:hidden relative transition-all duration-500 ease-in-out motion-reduce:transition-none ${
            minimized
              ? "translate-x-[calc(100%+1rem)] opacity-0 pointer-events-none"
              : "translate-x-0 opacity-100"
          }`}
        >
          {/* ✨ ঘুরন্ত সোনালি রিং — শুধু মোবাইলে */}
          {!isOpen && (
            <span
              aria-hidden
              className="pointer-events-none absolute right-[-3px] top-1/2 -mt-[34px] h-[68px] w-[68px] rounded-full bg-[conic-gradient(from_0deg,rgba(251,191,36,0.18)_0deg,#fbbf24_70deg,rgba(251,191,36,0.18)_130deg,rgba(251,191,36,0.18)_360deg)] animate-[spin_4s_linear_infinite] motion-reduce:animate-none md:hidden"
            />
          )}

          <button
            onClick={toggleChat}
            tabIndex={minimized ? -1 : 0}
            className={`group relative flex h-[60px] md:h-14 items-center rounded-full bg-[#055a36] hover:bg-[#034026] text-white shadow-xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer ${
              isOpen
                ? "w-[60px] md:w-8 justify-center"
                : "w-[60px] justify-center md:w-34 md:justify-start md:pl-1.5"
            }`}
            aria-label="Toggle Chat"
          >
            {isOpen ? (
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <>
                {/* মোবাইল: শুধু আইকন */}
                <svg
                  className="w-7 h-7 md:hidden"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9a1 1 0 100-2 1 1 0 000 2zm3 0a1 1 0 100-2 1 1 0 000 2zm3 0a1 1 0 100-2 1 1 0 000 2z"
                    clipRule="evenodd"
                  />
                </svg>
                {/* পিসি: সোনালি গোল বাবল + লেখা */}
                <span className="relative hidden md:flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[#055a36] shadow">
                  <svg
                    className="w-6 h-6"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9a1 1 0 100-2 1 1 0 000 2zm3 0a1 1 0 100-2 1 1 0 000 2zm3 0a1 1 0 100-2 1 1 0 000 2z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span
                    aria-hidden
                    className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-400 border-2 border-white"
                  />
                </span>
                <span className="hidden md:block ml-2.5 whitespace-nowrap text-base font-bold">
                  {isEn ? "Live Chat" : "লাইভ চ্যাট"}
                </span>
                {/* অনলাইন ডট — মোবাইল */}
                <span
                  aria-hidden
                  className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full bg-green-400 border-2 border-white md:hidden"
                />
              </>
            )}
            {!isOpen && unread > 0 && (
              <span className="absolute -top-1 -left-1 min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-white shadow">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>

          {/* ➖ মিনিমাইজ বাটন (কার্টের ক্রস বাটনের মতো, ডান কোণায়) */}
          {!isOpen && (
            <button
              type="button"
              onClick={minimizeChat}
              tabIndex={minimized ? -1 : 0}
              aria-label={isEn ? "Minimize chat" : "চ্যাট ছোট করুন"}
              className="absolute -top-1.5 -right-1.5 md:-top-2 md:right-3 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-gray-700 text-white shadow-md ring-2 ring-white active:scale-90 transition-transform cursor-pointer"
            >
              <svg
                className="h-3 w-3"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3.5"
                strokeLinecap="round"
              >
                <path d="M6 12h12" />
              </svg>
            </button>
          )}
        </div>
        <MobileContactMenu
          isEn={isEn}
          open={menuOpen}
          setOpen={setMenuOpen}
          chatOpen={isOpen}
          onChat={toggleChat}
          onCloseChat={() => setIsOpen(false)}
          unread={unread}
        />
      </div>
    </div>
  );
}
