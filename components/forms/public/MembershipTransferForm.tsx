"use client";

import * as React from "react";
import { FormField } from "@/components/forms/FormField";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { SelectInput } from "@/components/forms/SelectInput";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormStatusAlert } from "./FormStatusAlert";
import type { PublicFormText } from "./formText";
import { usePublicForm } from "./usePublicForm";

export function MembershipTransferForm({ submitLabel, successMessage }: PublicFormText = {}) {
  const { t, status, message, submit } = usePublicForm({
    successMessage: (t) => successMessage || t.forms.transfer.success,
    fieldNames: (t) => ({ message: t.forms.transfer.additional.replace(/\s*\*$/, "") }),
  });

  async function action(formData: FormData) {
    await submit({
      formType: "membership_transfer",
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone") || undefined,
      transferDirection: formData.get("transferDirection") || "to_stonehill",
      currentChurch: formData.get("currentChurch") || undefined,
      receivingChurch: formData.get("receivingChurch") || undefined,
      message: formData.get("message"),
      website: formData.get("website") || undefined,
    });
  }

  if (status === "success") {
    return <FormStatusAlert status="success" message={message} />;
  }

  return (
    <form
      action={action}
      className="space-y-8 "
    >
      <FormStatusAlert status={status} message={message} />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

      <div className="space-y-6">
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.transfer.yourInfo}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField label={t.forms.fullName} id="name">
            <TextInput id="name" name="name" required placeholder={t.forms.namePlaceholder} />
          </FormField>

          <FormField label={t.forms.email} id="email">
            <TextInput
              id="email"
              name="email"
              type="email"
              required
              placeholder={t.forms.emailPlaceholder}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField label={t.forms.phone} id="phone" description={t.forms.optional}>
            <TextInput
              id="phone"
              name="phone"
              type="tel"
              placeholder={t.forms.phonePlaceholder}
            />
          </FormField>
        </div>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.transfer.details}</h3>

        <FormField label={t.forms.transfer.type} id="transferDirection">
          <SelectInput
            id="transferDirection"
            name="transferDirection"
            required
            defaultValue="to_stonehill"
          >
            <option value="to_stonehill">{t.forms.transfer.toStonehill}</option>
            <option value="from_stonehill">{t.forms.transfer.fromStonehill}</option>
            <option value="other">{t.forms.transfer.other}</option>
          </SelectInput>
        </FormField>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            label={t.forms.transfer.currentChurch}
            id="currentChurch"
            description={t.forms.transfer.currentChurchHint}
          >
            <TextInput
              id="currentChurch"
              name="currentChurch"
              placeholder={t.forms.transfer.churchPlaceholder}
            />
          </FormField>

          <FormField
            label={t.forms.transfer.receivingChurch}
            id="receivingChurch"
            description={t.forms.transfer.receivingChurchHint}
          >
            <TextInput
              id="receivingChurch"
              name="receivingChurch"
              placeholder={t.forms.transfer.churchPlaceholder}
            />
          </FormField>
        </div>

        <FormField
          label={t.forms.transfer.additional}
          id="message"
          description={t.forms.transfer.additionalHint}
        >
          <TextArea
            id="message"
            name="message"
            required
            rows={4}
            placeholder={t.forms.transfer.additionalPlaceholder}
          />
        </FormField>
      </div>

      <SubmitButton pendingText={t.forms.submitting} className="w-full md:w-auto">
        {submitLabel || t.forms.transfer.submit}
      </SubmitButton>
    </form>
  );
}
