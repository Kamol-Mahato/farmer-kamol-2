import sharp from "sharp";

// মেমোরি বাঁচাতে: sharp-এর ইন-মেমোরি cache বন্ধ + একবারে একটা কাজ
sharp.cache(false);
sharp.concurrency(1);

type CompressOptions = {
  width: number;
  height?: number;
  fit?: "inside" | "cover";
  maxBytes: number;
  /** কোন কোন মাপে চেষ্টা হবে (১ = পুরো মাপ)। ডিফল্ট: [1, 0.85, 0.7] */
  scales?: number[];
};

// কোয়ালিটি এর নিচে নামবে না — ছবি যেন ফেটে না যায়
const QUALITY_STEPS = [82, 74, 66, 58];
const MAX_INPUT_PIXELS = 60_000_000;

/**
 * যেকোনো বড় ছবি → ছোট WEBP (মাপ + কোয়ালিটি ঠিক রেখে লক্ষ্য সাইজে)।
 * ছবি পড়া না গেলে error throw করে।
 */
export async function compressToWebp(
  input: Buffer,
  opts: CompressOptions,
): Promise<Buffer> {
  const scales = opts.scales ?? [1, 0.85, 0.7];
  const meta = await sharp(input, {
    limitInputPixels: MAX_INPUT_PIXELS,
  }).metadata();
  const isPng = meta.format === "png";

  let last: Buffer | null = null;

  for (const scale of scales) {
    const makePipeline = () =>
      sharp(input, { limitInputPixels: MAX_INPUT_PIXELS })
        .rotate() // ফোনের ছবি সোজা করা
        .resize({
          width: Math.round(opts.width * scale),
          height: opts.height ? Math.round(opts.height * scale) : undefined,
          fit: opts.fit ?? "inside",
          withoutEnlargement: true,
        });

    // PNG (লোগো/লেখা/স্ক্রিনশট) হলে আগে লসলেস — একদম ঝকঝকে থাকে
    if (isPng) {
      const lossless = await makePipeline()
        .webp({ lossless: true, effort: 4 })
        .toBuffer();
      last = lossless;
      if (lossless.length <= opts.maxBytes) return lossless;
    }

    for (const quality of QUALITY_STEPS) {
      const out = await makePipeline()
        .webp({ quality, effort: 4, smartSubsample: true })
        .toBuffer();
      last = out;
      if (out.length <= opts.maxBytes) return out;
    }
  }

  return last as Buffer;
}