"use client";

import * as React from "react";
import { FormField } from "@/components/forms/FormField";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormStatusAlert } from "./FormStatusAlert";
import type { PublicFormText } from "./formText";
import { usePublicForm } from "./usePublicForm";

export function PlanYourVisitForm({ submitLabel, successMessage }: PublicFormText = {}) {
  const { t, status, message, submit } = usePublicForm({
    successMessage: (t) => successMessage || t.forms.visit.success,
    fieldNames: (t) => ({ message: t.forms.visit.questions }),
  });

  async function action(formData: FormData) {
    await submit({
      formType: "plan_your_visit",
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone") || undefined,
      visitDate: formData.get("visitDate"),
      numberOfAdults: parseInt(formData.get("numberOfAdults") as string) || 1,
      numberOfChildren: parseInt(formData.get("numberOfChildren") as string) || 0,
      message: formData.get("message") || undefined,
      website: formData.get("website") || undefined,
    });
  }

  if (status === "success") {
    return <FormStatusAlert status="success" message={message} />;
  }

  return (
    <form action={action} className="space-y-6">
      <FormStatusAlert status={status} message={message} />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />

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

        <FormField label={t.forms.visit.when} id="visitDate" description={t.forms.visit.whenHint}>
          <TextInput
            id="visitDate"
            name="visitDate"
            required
            placeholder={t.forms.visit.whenPlaceholder}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField label={t.forms.visit.adults} id="numberOfAdults">
          <TextInput
            id="numberOfAdults"
            name="numberOfAdults"
            type="number"
            min={1}
            max={100}
            defaultValue={1}
            required
          />
        </FormField>

        <FormField label={t.forms.visit.children} id="numberOfChildren">
          <TextInput
            id="numberOfChildren"
            name="numberOfChildren"
            type="number"
            min={0}
            max={100}
            defaultValue={0}
          />
        </FormField>
      </div>

      <FormField label={t.forms.visit.questions} id="message" description={t.forms.optional}>
        <TextArea
          id="message"
          name="message"
          rows={3}
          placeholder={t.forms.visit.questionsPlaceholder}
        />
      </FormField>

      <SubmitButton pendingText={t.forms.submitting} className="w-full">
        {submitLabel || t.forms.visit.submit}
      </SubmitButton>
    </form>
  );
}
