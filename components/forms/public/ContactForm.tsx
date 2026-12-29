"use client";

import * as React from "react";
import { FormField } from "@/components/forms/FormField";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormStatusAlert } from "./FormStatusAlert";
import type { PublicFormText } from "./formText";
import { usePublicForm } from "./usePublicForm";

export function ContactForm({ submitLabel, successMessage }: PublicFormText = {}) {
  const { t, status, message, submit } = usePublicForm({
    successMessage: (t) => successMessage || t.forms.contact.success,
  });

  async function action(formData: FormData) {
    await submit({
      formType: "contact",
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone") || undefined,
      subject: formData.get("subject") || undefined,
      message: formData.get("message"),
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

        <FormField label={t.forms.subject} id="subject" description={t.forms.optional}>
          <TextInput
            id="subject"
            name="subject"
            placeholder={t.forms.contact.subjectPlaceholder}
          />
        </FormField>
      </div>

      <FormField label={t.forms.message} id="message">
        <TextArea
          id="message"
          name="message"
          required
          rows={5}
          placeholder={t.forms.contact.messagePlaceholder}
        />
      </FormField>

      <SubmitButton pendingText={t.forms.sending} className="w-full md:w-auto">
        {submitLabel || t.forms.contact.submit}
      </SubmitButton>
    </form>
  );
}
