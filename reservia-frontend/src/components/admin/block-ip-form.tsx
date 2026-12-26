"use client";

import { Clock, Pencil, Shield, ShieldX } from "lucide-react";
import { FormError } from "@/components/forms/form-error";
import { useFormAction } from "@/components/forms/use-form-action";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { blockIp } from "@/lib/actions/ip-blocks";
import { rules } from "@/lib/rules";

export function BlockIpForm() {
  const { state, formAction, formRef, isPending } = useFormAction(blockIp);
  const { values, fields } = state;

  return (
    <Card>
      <form
        ref={formRef}
        action={formAction}
        noValidate
        className="flex flex-col gap-5"
      >
        <h2 className="flex items-center gap-3 text-card font-semibold text-danger">
          <ShieldX size={24} aria-hidden />
          Block an IP
        </h2>
        <TextField
          label="IP address"
          name="ip"
          icon={Shield}
          required
          maxLength={45}
          autoComplete="off"
          spellCheck={false}
          placeholder="203.0.113.7"
          defaultValue={values?.ip}
          error={fields?.ip}
        />
        <TextField
          label="Minutes"
          name="minutes"
          icon={Clock}
          inputMode="numeric"
          maxLength={6}
          autoComplete="off"
          hint="Leave it empty to block until you unblock it."
          defaultValue={values?.minutes ?? "60"}
          error={fields?.minutes}
        />
        <TextField
          label="Reason"
          name="reason"
          icon={Pencil}
          maxLength={rules.reasonLetters}
          autoComplete="off"
          defaultValue={values?.reason}
          error={fields?.reason}
        />
        <FormError error={state.error} />
        {state.saved && <Notice tone="success" title={state.saved} />}
        <Button type="submit" variant="danger" loading={isPending}>
          <ShieldX size={20} aria-hidden />
          Block
        </Button>
      </form>
    </Card>
  );
}
