"use client";

import * as React from "react";
import { errorMessage as messageOf } from "@/lib/utils";
import { UploadCloud, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/shared/Button";
import { TextInput } from "@/components/forms/TextInput";
import { Card, CardContent } from "@/components/shared/Card";
import { MAX_ORIGINAL_BYTES, prepareImageForUpload } from "@/lib/imageCompression";
import type { Serialized } from "@/lib/data/utils";
import type { MediaAsset } from "@/types/media";

interface MediaUploadPanelProps {
  /** Called with the saved asset after a successful upload. */
  onUploadSuccess: (asset?: Serialized<MediaAsset>) => void;
}

type UploadState = "idle" | "compressing" | "uploading" | "success" | "error";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
// Larger photos are shrunk in the browser before upload (lib/imageCompression.ts).
const MAX_FILE_SIZE_BYTES = MAX_ORIGINAL_BYTES;
const MAX_FILE_SIZE_LABEL = "25 MB";
const mb = (bytes: number) => (bytes / (1024 * 1024)).toFixed(2);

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
  const [savedNote, setSavedNote] = React.useState<string | null>(null);
  const busy = status === "compressing" || status === "uploading";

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

    setErrorMessage(null);
    setSavedNote(null);

    try {
      setStatus("compressing");
      const prepared = await prepareImageForUpload(file);
      setStatus("uploading");

      const formData = new FormData();
      formData.append("file", prepared.file);
      formData.append("altText", altText.trim());

      const response = await fetch("/api/admin/media", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.error?.message || "Upload failed");
      }

      const saved = data.data?.compression as { originalSize?: number; compressedSize?: number } | undefined;
      const finalSize = saved?.compressedSize ?? prepared.file.size;
      setSavedNote(`Image uploaded and compressed: ${mb(prepared.originalSize)} MB → ${mb(finalSize)} MB.`);
      setStatus("success");
      setFile(null);
      setAltText("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      onUploadSuccess(data.data?.asset);
      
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
    <Card className="border-slate-200 shadow-xs overflow-hidden bg-white">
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
              disabled={busy}
            />
            <div className="flex flex-col items-center justify-center space-y-3">
              {file ? (
                <>
                  <CheckCircle className="h-10 w-10 text-stonehill-primary" />
                  <div className="text-slate-900">
                    <span className="font-medium text-stonehill-primary">{file.name}</span>
                    <span className="text-slate-900/60 text-sm block mt-1">
                      {mb(file.size)} MB{file.size > 2 * 1024 * 1024 ? " · will be compressed before upload" : ""}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <UploadCloud className="h-10 w-10 text-slate-900/40" />
                  <div className="text-slate-900">
                    <span className="font-medium">Click to browse</span> or drag and drop
                    <span className="text-slate-900/60 text-sm block mt-1">
                      JPG, PNG, or WEBP up to {MAX_FILE_SIZE_LABEL}. Large photos are compressed automatically.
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
              disabled={busy}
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
              <p>{savedNote ?? "Image uploaded, compressed, and saved successfully!"}</p>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button
              type="submit"
              disabled={!file || altText.trim().length < 8 || busy}
            >
              {status === "compressing" ? "Compressing…" : status === "uploading" ? "Uploading…" : "Upload Asset"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
