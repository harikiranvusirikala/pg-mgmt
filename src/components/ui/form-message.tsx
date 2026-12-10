/** The result of a form: an error (an alert) or a short success note. */
export function FormMessage({ state }: { state: { error?: string; saved?: boolean; message?: string } }) {
  if (state.error)
    return (
      <p role="alert" className="text-sm font-medium text-destructive">
        {state.error}
      </p>
    );
  if (state.saved || state.message)
    return (
      <p role="status" className="text-sm font-medium text-success">
        {state.message ?? "Saved."}
      </p>
    );
  return null;
}

export interface FormState {
  error?: string;
  saved?: boolean;
  message?: string;
  /** The id of something just created, for opening it. */
  id?: string;
}
