"use client";

import * as React from "react";
import { errorMessage as messageOf } from "@/lib/utils";
import { UploadCloud, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { TextInput } from "@/components/forms/TextInput";
import { Card, CardContent } from "@/components/shared/Card";

interface MediaUploadPanelProps {
  onUploadSuccess: () => void;
}

type UploadState = "idle" | "uploading" | "success" | "error";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_FILE_SIZE_LABEL = "2 MB";

function validateFile(file: File): { ok: true } | { ok: false; message: string } {
  if (!ACCEPTED_TYPES.includes(file.type as (typeof ACCEPTED_TYPES)[number])) {
    return { ok: false, message: "Only JPG, JPEG, PNG, and WEBP images are supported." };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const actual = (file.size / (1024 * 1024)).toFixed(2);
    return {
      ok: false,
      message: `Image is ${actual} MB. Maximum allowed size is ${MAX_FILE_SIZE_LABEL}.`,
    };
  }
  return { ok: true };
}

export function MediaUploadPanel({ onUploadSuccess }: MediaUploadPanelProps) {
  const [file, setFile] = React.useState<File | null>(null);
  const [altText, setAltText] = React.useState("");
  const [status, setStatus] = React.useState<UploadState>("idle");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const acceptFile = React.useCallback((next: File) => {
    const validation = validateFile(next);
    if (!validation.ok) {
      setFile(null);
      setStatus("error");
      setErrorMessage(validation.message);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFile(next);
    setStatus("idle");
    setErrorMessage(null);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      acceptFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      acceptFile(e.dataTransfer.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setStatus("error");
      setErrorMessage("Please select a file to upload.");
      return;
    }
    if (altText.trim().length < 8) {
      setStatus("error");
      setErrorMessage("Alt text must be at least 8 characters.");
      return;
    }

    setStatus("uploading");
    setErrorMessage(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("altText", altText.trim());

    try {
      const response = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.error?.message || "Upload failed");
      }

      setStatus("success");
      setFile(null);
      setAltText("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      onUploadSuccess();
      
      // Reset success message after 3 seconds
      setTimeout(() => {
        setStatus((prev) => (prev === "success" ? "idle" : prev));
      }, 3000);
      
    } catch (error) {
      console.error("Upload error:", error);
      setStatus("error");
      setErrorMessage(messageOf(error, "Network error. Please try again."));
    }
  };

  return (
    <Card className="border-slate-200 shadow-sm overflow-hidden bg-white">
      <CardContent className="p-6">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Upload New Media</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div 
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
              file ? "border-stonehill-primary bg-slate-50/30" : "border-slate-200 hover:border-stonehill-accent hover:bg-slate-50/10"
            }`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept="image/jpeg, image/png, image/webp"
              className="hidden"
              ref={fileInputRef}
              onChange={handleFileChange}
              disabled={status === "uploading"}
            />
            <div className="flex flex-col items-center justify-center space-y-3">
              {file ? (
                <>
                  <CheckCircle className="h-10 w-10 text-stonehill-primary" />
                  <div className="text-slate-900">
                    <span className="font-medium text-stonehill-primary">{file.name}</span>
                    <span className="text-slate-900/60 text-sm block mt-1">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <UploadCloud className="h-10 w-10 text-slate-900/40" />
                  <div className="text-slate-900">
                    <span className="font-medium">Click to browse</span> or drag and drop
                    <span className="text-slate-900/60 text-sm block mt-1">
                      JPG, PNG, or WEBP (max {MAX_FILE_SIZE_LABEL})
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="altText" className="block text-sm font-medium text-slate-900">
              Alt Text (Required)
            </label>
            <p className="text-xs text-slate-900/60">
              Good alt text is concise and describes what the image shows. Required for accessibility.
            </p>
            <TextInput
              id="altText"
              name="altText"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              disabled={status === "uploading"}
              placeholder="Describe the image for screen readers..."
              required
              maxLength={200}
            />
          </div>

          {status === "error" && errorMessage && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-md text-sm border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <p>{errorMessage}</p>
            </div>
          )}

          {status === "success" && (
            <div className="flex items-center gap-2 p-3 bg-green-50 text-green-700 rounded-md text-sm border border-green-200">
              <CheckCircle className="h-4 w-4 shrink-0" />
              <p>Image uploaded, compressed, and saved successfully!</p>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={!file || altText.trim().length < 8 || status === "uploading"}
            >
              {status === "uploading" ? "Uploading & Compressing..." : "Upload Asset"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
