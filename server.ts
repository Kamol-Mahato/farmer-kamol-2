/**
 * Custom Node server: Next.js + WebSocket (own server, no Pusher/SSE).
 * Run: npm run dev / npm start  →  tsx server.ts
 */
import "dotenv/config";
import { createServer, type IncomingMessage } from "http";
import { parse } from "url";
import next from "next";
import { WebSocketServer, WebSocket } from "ws";
import { parse as parseCookie } from "cookie";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0"; // ⚠️ process.env.HOSTNAME ব্যবহার করা যাবে না —
// Docker/Render কন্টেইনার নিজে থেকেই এই ভ্যারিয়েবলে নিজের internal container ID বসিয়ে দেয়,
// যার ফলে সার্ভার সব ইন্টারফেসের বদলে ভুল/নির্দিষ্ট hostname-এ বাইন্ড হয়ে যায়।
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

type ClientMeta = {
  role: "visitor" | "staff";
  conversationId?: number;
  userId?: number;
  visitorId?: string;
};

type WsClient = WebSocket & { meta?: ClientMeta };

function getCookie(req: IncomingMessage, name: string): string | undefined {
  const raw = req.headers.cookie;
  if (!raw) return undefined;
  try {
    return parseCookie(raw)[name];
  } catch {
    return undefined;
  }
}

app.prepare().then(async () => {
  // অ্যাডমিনে কিছু বদলালে Cloudflare ক্যাশ মোছা
  const { purgeCloudflareCache } = await import("./lib/cloudflare");
  let purgeTimer: NodeJS.Timeout | undefined;
  function schedulePurge(delay = 3000) {
    clearTimeout(purgeTimer); // পরপর অনেক Save হলে একবারই purge
    purgeTimer = setTimeout(() => void purgeCloudflareCache(), delay);
  }

  const { verifySession } = await import("./lib/session");
  const { verifyVisitorSession } = await import("./lib/visitorSession");
  const { prisma } = await import("./lib/prisma");
  const { chatEvents } = await import("./lib/chatEvents");

  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    const path = parsedUrl.pathname || "";
    const isWrite = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method || "");
    const changesContent =
      /^\/api\/(admin|blog)(\/|$)/.test(path) &&
      !/^\/api\/admin\/(login|logout|chat|notifications|orders|customers|invoice|purge-cache|forgot-password|verify-otp|reset-password)/.test(path);
    if (isWrite && changesContent) {
      res.on("finish", () => {
        if (res.statusCode < 400) schedulePurge();
      });
    }
    handle(req, res, parsedUrl);
  });

  const { setLiveVisitorCount } = await import("./lib/liveVisitors");

  // ✅ noServer: true — নইলে ws অন্য সব upgrade রিকোয়েস্ট (Next-এর HMR /_next/webpack-hmr) 400 দিয়ে কেটে দেয়
  const wss = new WebSocketServer({ noServer: true });
  server.on("upgrade", (req, socket, head) => {
    const { pathname } = parse(req.url || "", true);
    if (pathname === "/ws/chat") {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    } else if (!dev) {
      // প্রোডাকশনে অন্য কোনো WebSocket দরকার নেই — আগের মতোই বন্ধ
      socket.destroy();
    }
    // dev-এ অন্য path (যেমন /_next/webpack-hmr) Next নিজে handle করবে
  });
  const clients = new Set<WsClient>();

  function updateLiveVisitorCount() {
    let n = 0;
    for (const client of clients) {
      if (client.meta?.role === "visitor") n++;
    }
    setLiveVisitorCount(n);
  }

  function send(ws: WebSocket, type: string, data: unknown) {
    if (ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type, data }));
  }

  function broadcastMessage(payload: {
    id: number;
    conversationId: number;
    senderType: string;
    senderId: number | null;
    text: string;
    isRead: boolean;
    createdAt: string;
  }) {
    for (const client of clients) {
      if (client.readyState !== WebSocket.OPEN || !client.meta) continue;
      if (client.meta.role === "staff") {
        send(client, "message", payload);
      } else if (
        client.meta.role === "visitor" &&
        client.meta.conversationId === payload.conversationId
      ) {
        send(client, "message", payload);
      }
    }
  }

  function broadcastConversation(payload: unknown) {
    for (const client of clients) {
      if (client.readyState !== WebSocket.OPEN || !client.meta) continue;
      if (client.meta.role === "staff") {
        send(client, "conversation", payload);
      }
    }
  }

  function bindVisitorConversation(payload: {
    visitorId: string;
    conversationId: number;
  }) {
    for (const client of clients) {
      if (
        client.meta?.role === "visitor" &&
        client.meta.visitorId === payload.visitorId
      ) {
        client.meta.conversationId = payload.conversationId;
      }
    }
  }

  chatEvents.onMessage(broadcastMessage);
  chatEvents.onConversation(broadcastConversation);
  chatEvents.onVisitorBound(bindVisitorConversation);

  wss.on("connection", async (ws: WsClient, req) => {
    try {
      const adminToken = getCookie(req, "admin_session");
      const agentToken = getCookie(req, "agent_session");
      const visitorToken = getCookie(req, "visitor_session");

      if (adminToken || agentToken) {
        if (adminToken && agentToken) {
          send(ws, "error", { message: "Invalid session" });
          ws.close();
          return;
        }
        const token = adminToken || agentToken!;
        const data = await verifySession(token);
        const userId = data?.id as number | undefined;
        if (!userId) {
          send(ws, "error", { message: "Unauthorized" });
          ws.close();
          return;
        }
        const user = await prisma.user.findUnique({ where: { id: userId } });
        const ok =
          user &&
          user.isActive &&
          (user.role === "ADMIN" ||
            user.role === "SUPER_ADMIN" ||
            user.role === "AGENT");
        if (!ok) {
          send(ws, "error", { message: "Unauthorized" });
          ws.close();
          return;
        }
        ws.meta = { role: "staff", userId };
        clients.add(ws);
        send(ws, "connected", { role: "staff", userId });
      } else if (visitorToken) {
        const visitorId = await verifyVisitorSession(visitorToken);
        if (!visitorId) {
          send(ws, "error", { message: "Unauthorized" });
          ws.close();
          return;
        }
        // 🔒 conversation না থাকলেও এখন ভিজিটর কানেক্ট থাকতে পারবে —
        // প্রথম মেসেজ পাঠালে conversation তৈরি হবে, তখন visitorBound
        // ইভেন্ট দিয়ে conversationId এই ক্লায়েন্টে বসিয়ে দেওয়া হবে
        const conversation = await prisma.chatConversation.findUnique({
          where: { visitorId },
          select: { id: true },
        });
        ws.meta = {
          role: "visitor",
          visitorId,
          conversationId: conversation?.id,
        };
        clients.add(ws);
        updateLiveVisitorCount();
        send(ws, "connected", {
          role: "visitor",
          conversationId: conversation?.id ?? null,
        });
      } else {
        send(ws, "error", { message: "No session" });
        ws.close();
        return;
      }
    } catch (err) {
      console.error("WS connection error:", err);
      try {
        ws.close();
      } catch {
        /* ignore */
      }
      return;
    }

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === "ping") {
          send(ws, "pong", { t: Date.now() });
        }
      } catch {
        /* ignore */
      }
    });

    ws.on("close", () => {
      clients.delete(ws);
      if (ws.meta?.role === "visitor") updateLiveVisitorCount();
    });

    ws.on("error", () => {
      clients.delete(ws);
      if (ws.meta?.role === "visitor") updateLiveVisitorCount();
    });
  });

  const pingInterval = setInterval(() => {
    for (const client of clients) {
      if (client.readyState === WebSocket.OPEN) {
        try {
          client.ping();
        } catch {
          clients.delete(client);
        }
      }
    }
  }, 30000);

  server.listen(port, () => {
    if (!dev) schedulePurge(60000); // নতুন deploy-এর ১ মিনিট পর পুরনো ক্যাশ মোছা
    console.log(`> Ready on http://${hostname}:${port}`);
    console.log(`> WebSocket on ws://${hostname}:${port}/ws/chat`);
  });

  // সাময়িক: মেমোরির হিসাব লগে দেখার জন্য (পরে মুছে দেব)
  setInterval(() => {
    const m = process.memoryUsage();
    const mb = (n: number) => Math.round(n / 1048576);
    console.log(`[mem] rss=${mb(m.rss)} heap=${mb(m.heapUsed)}/${mb(m.heapTotal)} ext=${mb(m.external)} buf=${mb(m.arrayBuffers)}`);
  }, 300000).unref();

  const shutdown = () => {
    clearInterval(pingInterval);
    wss.close();
    server.close();
    process.exit(0);
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
});
