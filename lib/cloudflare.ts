// Cloudflare-এর সব ক্যাশ মুছে দেয়
export async function purgeCloudflareCache(): Promise<boolean> {
    const zoneId = process.env.CLOUDFLARE_ZONE_ID;
    const token = process.env.CLOUDFLARE_API_TOKEN;
    if (!zoneId || !token) return false; // লোকালে না থাকলে চুপচাপ বাদ
  
    try {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ purge_everything: true }),
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!res.ok) console.error("CLOUDFLARE PURGE FAILED:", res.status);
      return res.ok;
    } catch (error) {
      console.error("CLOUDFLARE PURGE ERROR:", error);
      return false;
    }
  }