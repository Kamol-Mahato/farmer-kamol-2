"use client";
import { useEffect, useRef } from "react";

type Props = {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  disabled?: boolean;
  className: string;
};

// মোবাইলে এন্টার = নতুন লাইন, পিসিতে এন্টার = সেন্ড, Shift+Enter = নতুন লাইন
export default function ChatTextarea({ value, onChange, className, ...rest }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight + 2, 96) + "px";
  }, [value]);

  return (
    <textarea
      {...rest}
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
        if (window.matchMedia("(pointer: coarse)").matches) return;
        e.preventDefault();
        e.currentTarget.form?.requestSubmit();
      }}
      className={"resize-none " + className}
    />
  );
}
