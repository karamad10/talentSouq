"use client";

import { useActionState, type ReactNode } from "react";
import { Button, type ButtonVariants } from "@/components/ui/button";
import type { BillingState } from "./actions";

/** One button that calls a payment action and says underneath why it didn't work. */
export function BillingForm({
  action,
  fields = {},
  tone = "primary",
  working,
  fullWidth = true,
  children
}: {
  action: (state: BillingState, form: FormData) => Promise<BillingState>;
  fields?: Record<string, string>;
  tone?: ButtonVariants["tone"];
  working: string;
  fullWidth?: boolean;
  children: ReactNode;
}) {
  const [state, submit, pending] = useActionState(action, null);
  return (
    <form action={submit}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Button type="submit" tone={tone} fullWidth={fullWidth} pending={pending} pendingLabel={working}>
        {children}
      </Button>
      {state?.error ? (
        <p role="alert" className="m-0 mt-3 text-sm font-medium text-ts-danger">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
