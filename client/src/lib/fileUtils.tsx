import { FileText, Image } from "lucide-react";
import React from "react";

export function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export function formatDate(date: Date | string | null): string {
  if (!date) return "Unknown";
  
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  
  if (diffMinutes < 60) {
    return `${diffMinutes} minutes ago`;
  } else if (diffHours < 24) {
    return `${diffHours} hours ago`;
  } else if (diffDays < 7) {
    return `${diffDays} days ago`;
  } else {
    return d.toLocaleDateString();
  }
}

export function getFileIcon(mimeType: string): React.ReactElement {
  if (mimeType.startsWith("image/")) {
    return React.createElement(Image, { className: "h-5 w-5 text-green-500" });
  } else if (mimeType === "application/pdf") {
    return React.createElement(FileText, { className: "h-5 w-5 text-red-500" });
  } else {
    return React.createElement(FileText, { className: "h-5 w-5 text-gray-500" });
  }
}

export function parseFilenameTimestamp(filename: string): Date | null {
  // Extract timestamp from filename format: ddmmyyyyhhmmss.ext
  const match = filename.match(/^(\d{2})(\d{2})(\d{4})(\d{2})(\d{2})(\d{2})\./);
  if (!match) return null;
  
  const [, day, month, year, hour, minute, second] = match;
  return new Date(
    parseInt(year),
    parseInt(month) - 1, // Month is 0-indexed
    parseInt(day),
    parseInt(hour),
    parseInt(minute),
    parseInt(second)
  );
}
