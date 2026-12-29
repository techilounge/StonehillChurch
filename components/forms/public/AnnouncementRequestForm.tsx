"use client";

import * as React from "react";
import { FormField } from "@/components/forms/FormField";
import { TextInput } from "@/components/forms/TextInput";
import { TextArea } from "@/components/forms/TextArea";
import { SubmitButton } from "@/components/forms/SubmitButton";
import { FormStatusAlert } from "./FormStatusAlert";
import type { PublicFormText } from "./formText";
import { usePublicForm } from "./usePublicForm";

export function AnnouncementRequestForm({ submitLabel, successMessage }: PublicFormText = {}) {
  const { t, status, message, submit } = usePublicForm({
    successMessage: (t) => successMessage || t.forms.announcement.success,
  });

  async function action(formData: FormData) {
    await submit({
      formType: "announcement_request",
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone") || undefined,
      announcementTitle: formData.get("announcementTitle"),
      announcementBody: formData.get("announcementBody"),
      requestedStartDate: formData.get("requestedStartDate") || undefined,
      requestedEndDate: formData.get("requestedEndDate") || undefined,
      message: "Announcement request submitted.", // Default required by base schema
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
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.announcement.contactInfo}</h3>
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
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.announcement.details}</h3>
        <FormField
          label={t.forms.announcement.title}
          id="announcementTitle"
          description={t.forms.announcement.titleHint}
        >
          <TextInput
            id="announcementTitle"
            name="announcementTitle"
            required
            placeholder={t.forms.announcement.titlePlaceholder}
          />
        </FormField>

        <FormField
          label={t.forms.announcement.body}
          id="announcementBody"
          description={t.forms.announcement.bodyHint}
        >
          <TextArea
            id="announcementBody"
            name="announcementBody"
            required
            rows={5}
            placeholder={t.forms.announcement.bodyPlaceholder}
          />
        </FormField>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            label={t.forms.announcement.startDate}
            id="requestedStartDate"
            description={t.forms.announcement.startDateHint}
          >
            <TextInput
              id="requestedStartDate"
              name="requestedStartDate"
              type="date"
            />
          </FormField>

          <FormField
            label={t.forms.announcement.endDate}
            id="requestedEndDate"
            description={t.forms.announcement.endDateHint}
          >
            <TextInput
              id="requestedEndDate"
              name="requestedEndDate"
              type="date"
            />
          </FormField>
        </div>
      </div>

      <SubmitButton pendingText={t.forms.submitting} className="w-full md:w-auto">
        {submitLabel || t.forms.announcement.submit}
      </SubmitButton>
    </form>
  );
}
