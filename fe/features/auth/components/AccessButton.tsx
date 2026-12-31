"use client";
import { useFormStatus } from "react-dom";
import { Spinner } from "../../loading/Spinner";
import { ArrowRight } from "lucide-react";
export function AccessButton({ label, busy }: { label: string; busy: string }) {
  const { pending } = useFormStatus();
  return (
    <button suppressHydrationWarning disabled={pending} aria-live="polite">
      {pending ? busy : label}
      {pending ? <Spinner /> : <ArrowRight size={18} aria-hidden />}
    </button>
  );
}
