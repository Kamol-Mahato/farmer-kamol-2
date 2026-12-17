// খালি হলে null, YouTube লিংক না হলে ok: false
export function parseVideoUrl(value: unknown) {
    const text = String(value ?? "").trim();
    if (!text) return { ok: true as const, url: null };
    try {
      const u = new URL(text);
      const host = u.hostname.replace(/^(www|m)\./, "");
      if (u.protocol === "https:" && (host === "youtube.com" || host === "youtu.be")) {
        return { ok: true as const, url: u.toString() };
      }
    } catch {}
    return { ok: false as const, url: null };
  }