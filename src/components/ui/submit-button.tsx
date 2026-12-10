"use client";

import { Loader2Icon } from "lucide-react";
import type * as React from "react";
import { useFormStatus } from "react-dom";
import { useHydrated } from "@/components/use-hydrated";
import { Button } from "./button";

/**
 * A form's submit button: disabled until React has hydrated (an earlier click would send a plain form
 * post and lose the form's result), and with a spinner while the form is being sent.
 */
export function SubmitButton({ children, pendingText, disabled, ...props }: React.ComponentProps<typeof Button> & { pendingText?: string }) {
  const { pending } = useFormStatus();
  const hydrated = useHydrated();
  return (
    <Button type="submit" disabled={!hydrated || pending || disabled} aria-busy={pending || undefined} {...props}>
      {pending && <Loader2Icon className="animate-spin motion-reduce:animate-none" aria-hidden />}
      {pending && pendingText ? pendingText : children}
    </Button>
  );
}
