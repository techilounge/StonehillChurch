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

export function MaintenanceRequestForm({ submitLabel, successMessage }: PublicFormText = {}) {
  const { t, status, message, submit } = usePublicForm({
    successMessage: (t) => successMessage || t.forms.maintenance.success,
  });

  async function action(formData: FormData) {
    await submit({
      formType: "maintenance_request",
      name: formData.get("name"),
      email: formData.get("email"),
      phone: formData.get("phone") || undefined,
      location: formData.get("location"),
      issue: formData.get("issue"),
      urgency: formData.get("urgency") || "normal",
      message: "Maintenance request submitted.", // Default required by base schema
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
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.maintenance.reporter}</h3>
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
        <h3 className="text-xl font-bold tracking-tight text-slate-900 border-b border-slate-200 pb-2">{t.forms.maintenance.issue}</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField
            label={t.forms.maintenance.location}
            id="location"
            description={t.forms.maintenance.locationHint}
          >
            <TextInput
              id="location"
              name="location"
              required
              placeholder={t.forms.maintenance.locationPlaceholder}
            />
          </FormField>

          <FormField label={t.forms.maintenance.urgency} id="urgency">
            <SelectInput
              id="urgency"
              name="urgency"
              required
              defaultValue="normal"
            >
              <option value="low">{t.forms.maintenance.urgencyLow}</option>
              <option value="normal">{t.forms.maintenance.urgencyNormal}</option>
              <option value="high">{t.forms.maintenance.urgencyHigh}</option>
              <option value="urgent">{t.forms.maintenance.urgencyUrgent}</option>
            </SelectInput>
          </FormField>
        </div>

        <FormField
          label={t.forms.maintenance.description}
          id="issue"
          description={t.forms.maintenance.descriptionHint}
        >
          <TextArea
            id="issue"
            name="issue"
            required
            rows={4}
            placeholder={t.forms.maintenance.descriptionPlaceholder}
          />
        </FormField>
      </div>

      <SubmitButton pendingText={t.forms.submitting} className="w-full md:w-auto">
        {submitLabel || t.forms.maintenance.submit}
      </SubmitButton>
    </form>
  );
}
