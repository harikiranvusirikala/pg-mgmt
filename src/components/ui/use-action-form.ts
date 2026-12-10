"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import type { FormState } from "./form-message";

/**
 * Runs a server action from a form without React 19's automatic form reset: with `<form action>`,
 * React clears every field once the action finishes, even when it returns an error, so a typo in one
 * field wiped the others. Submitting through `onSubmit` keeps what was typed. `resetOnSuccess` clears
 * the form after an action that returns no error (an invite's email box, say).
 */
export function useActionForm(action: (state: FormState, formData: FormData) => Promise<FormState>, options: { resetOnSuccess?: boolean } = {}) {
  const [state, dispatch, pending] = useActionState<FormState, FormData>(action, {});
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);

  useEffect(() => {
    if (!submitted.current || pending) return;
    submitted.current = false;
    if (options.resetOnSuccess && !state.error) formRef.current?.reset();
  }, [state, pending, options.resetOnSuccess]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    submitted.current = true;
    startTransition(() => dispatch(formData));
  }

  return { state, pending, formProps: { ref: formRef, onSubmit } };
}
