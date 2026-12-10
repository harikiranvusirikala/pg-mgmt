"use client";

import { FoodMark } from "@/components/ui/blocks";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionForm } from "@/components/ui/use-action-form";
import { joinAction } from "./actions";

export function JoinForm({ token, defaultName, email }: { token: string; defaultName: string; email: string }) {
  const { state, pending, formProps } = useActionForm(joinAction.bind(null, token));
  return (
    <form {...formProps} className="grid gap-5" aria-label="Join">
      <Field label="Your name" htmlFor="join-name">
        <Input id="join-name" name="name" required maxLength={80} defaultValue={defaultName} />
      </Field>
      <Field label="Phone" htmlFor="join-phone" hint="10 digits, so the PG can reach you">
        <Input id="join-phone" name="phone" type="tel" inputMode="numeric" required placeholder="98480 12345" />
      </Field>
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Food</legend>
        <RadioGroup name="foodPlan" defaultValue="veg" className="flex flex-wrap gap-4" aria-label="Food">
          {(["veg", "nonVeg", "none"] as const).map((plan) => (
            <Label key={plan} className="min-h-11 font-normal">
              <RadioGroupItem value={plan} />
              <FoodMark plan={plan} label />
            </Label>
          ))}
        </RadioGroup>
      </fieldset>
      <p className="text-xs text-muted-foreground wrap-anywhere">Signed in as {email}.</p>
      <FormMessage state={state} />
      <SubmitButton pending={pending} pendingText="Joining…">
        Join
      </SubmitButton>
    </form>
  );
}
