"use client";

import { Toaster as Sonner } from "sonner";
import { useTheme } from "@/components/theme/theme";

/** Toasts ("Payment recorded." with Undo). Call `toast()` from "sonner" anywhere. */
export function Toaster() {
  const theme = useTheme();
  return (
    <Sonner
      theme={theme ?? "system"}
      position="top-center"
      closeButton
      toastOptions={{
        classNames: {
          toast: "!rounded-lg !border !border-border !bg-popover !text-popover-foreground !shadow-lg",
          description: "!text-muted-foreground",
          actionButton: "!bg-primary !text-primary-foreground",
        },
      }}
    />
  );
}
