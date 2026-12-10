"use client";

import { FoodMark, type FoodPlan } from "@/components/ui/blocks";
import { Field } from "@/components/ui/field";
import { FormMessage } from "@/components/ui/form-message";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/misc";
import { SubmitButton } from "@/components/ui/submit-button";
import { useActionForm } from "@/components/ui/use-action-form";
import { ContinuousStaySwitch } from "@/app/pg/[pgId]/tenants/forms";
import { myContinuousStayAction, updateMyDetailsAction } from "./actions";

export function MyDetailsForm({ pgId, phone, foodPlan }: { pgId: string; phone?: string; foodPlan: FoodPlan }) {
  const { state, pending, formProps } = useActionForm(updateMyDetailsAction.bind(null, pgId));
  return (
    <form {...formProps} className="grid gap-5" aria-label="My details">
      <Field label="Phone" htmlFor="my-phone" hint="10 digits">
        <Input id="my-phone" name="phone" type="tel" inputMode="numeric" required defaultValue={phone} />
      </Field>
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Food</legend>
        <RadioGroup name="foodPlan" defaultValue={foodPlan} className="flex flex-wrap gap-4" aria-label="Food">
          {(["veg", "nonVeg", "none"] as const).map((plan) => (
            <Label key={plan} className="min-h-11 font-normal">
              <RadioGroupItem value={plan} />
              <FoodMark plan={plan} label />
            </Label>
          ))}
        </RadioGroup>
      </fieldset>
      <div className="flex items-center gap-3">
        <SubmitButton pending={pending}>Save</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function MyContinuousStay({ pgId, on, leavingOn }: { pgId: string; on: boolean; leavingOn?: string }) {
  return <ContinuousStaySwitch action={(next, planned) => myContinuousStayAction(pgId, next, planned)} on={on} leavingOn={leavingOn} />;
}
