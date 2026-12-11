// ব্লগ ছবির লিংক দেখানো যাবে কিনা — নিজের /uploads বা Supabase স্টোরেজের ছবি চলবে
export function isShowableImage(url?: string | null): url is string {
  if (!url) return false;
  if (url.startsWith("/") && !url.startsWith("//")) return true;
  return /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\//i.test(url);
}
