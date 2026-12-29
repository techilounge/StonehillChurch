"use client";

import * as React from "react";
import { FormField } from "@/components/forms/FormField";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { CheckboxField } from "@/components/forms/CheckboxField";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormStatusAlert } from "./FormStatusAlert";
import type { PublicFormText } from "./formText";
import { usePublicForm } from "./usePublicForm";

/** Saved in English for the volunteer team; shown in the visitor's language. */
const VOLUNTEER_AREAS = [
  "Children's Ministry",
  "Youth Ministry",
  "Worship Team",
  "Tech/A-V",
  "Greeting & Hospitality",
  "Community Service",
  "Prayer Ministry",
  "Other",
] as const;

export function VolunteerForm({ submitLabel, successMessage }: PublicFormText = {}) {
  const { t, status, message, submit } = usePublicForm({
    successMessage: (t) => successMessage || t.forms.volunteer.success,
  });

  async function action(formData: FormData) {
    await submit({
      formType: "volunteer",
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone") || undefined,
      subject: formData.get("subject") || undefined,
      areas: formData.getAll("areas"),
      availability: formData.get("availability") || undefined,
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
      className="space-y-8"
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
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.volunteer.personal}</h3>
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
              placeholder={t.forms.volunteer.subjectPlaceholder}
            />
          </FormField>
        </div>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.volunteer.areasHeading}</h3>
        <FormField
          label={t.forms.volunteer.areas}
          id="areas"
          description={t.forms.volunteer.areasHint}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
            {VOLUNTEER_AREAS.map((area) => (
              <CheckboxField
                key={area}
                id={`area-${area}`}
                name="areas"
                value={area}
                label={t.forms.volunteer.areaNames[area]}
              />
            ))}
          </div>
        </FormField>
      </div>

      <div className="space-y-6">
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.volunteer.details}</h3>
        <FormField
          label={t.forms.volunteer.availability}
          id="availability"
          description={t.forms.volunteer.availabilityHint}
        >
          <TextArea
            id="availability"
            name="availability"
            rows={3}
            placeholder={t.forms.volunteer.availabilityPlaceholder}
          />
        </FormField>

        <FormField
          label={t.forms.message}
          id="message"
          description={t.forms.volunteer.messageHint}
        >
          <TextArea
            id="message"
            name="message"
            required
            rows={4}
            placeholder={t.forms.volunteer.messagePlaceholder}
          />
        </FormField>
      </div>

      <SubmitButton pendingText={t.forms.submitting} className="w-full md:w-auto">
        {submitLabel || t.forms.volunteer.submit}
      </SubmitButton>
    </form>
  );
}
