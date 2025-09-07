"use client";
import { useState } from "react";
import axios from "axios";
import { UploadedFile } from "../types/file";

type FileCategory = "profiles" | "posts" | "comments";

export default function Home() {
  // Keep files separate by category
  const [files, setFiles] = useState<Record<FileCategory, File[]>>({
    profiles: [],
    posts: [],
    comments: [],
  });

  // Keep uploaded files separate by category
  const [uploaded, setUploaded] = useState<
    Record<FileCategory, UploadedFile[]>
  >({
    profiles: [],
    posts: [],
    comments: [],
  });

  const handleFileChange =
    (category: FileCategory) => (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = e.target.files;
      if (!selectedFiles) return;
      setFiles((prev) => ({
        ...prev,
        [category]: [...prev[category], ...Array.from(selectedFiles)],
      }));
    };

  const handleUpload = async (category: FileCategory) => {
    const selectedFiles = files[category];
    if (!selectedFiles.length) return;

    const formData = new FormData();

    if (category === "profiles") {
      formData.append("file", selectedFiles[0]); // single
    } else {
      selectedFiles.forEach((f) => formData.append("files", f)); // multiple
    }

    try {
      const endpoint =
        category === "profiles" ? "/files/upload" : "/files/uploads";

      const res = await axios.post<UploadedFile | UploadedFile[]>(
        `${process.env.NEXT_PUBLIC_API_URL}${endpoint}?type=${category}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      const result = Array.isArray(res.data) ? res.data : [res.data];

      setUploaded((prev) => ({
        ...prev,
        [category]: [...prev[category], ...result],
      }));

      // Clear selected files after upload
      setFiles((prev) => ({ ...prev, [category]: [] }));
    } catch (err) {
      console.error("Upload failed", err);
    }
  };

  const handleGetUrls = async (category: FileCategory) => {
    try {
      const results = await Promise.all(
        uploaded[category].map(async (item) => {
          if (item.url) return item;
          const res = await axios.get<{ url: string }>(
            `${process.env.NEXT_PUBLIC_API_URL}/files/url?key=${item.key}`
          );
          return { ...item, signedUrl: res.data.url };
        })
      );

      setUploaded((prev) => ({
        ...prev,
        [category]: results,
      }));
    } catch (err) {
      console.error("Failed to fetch signed URLs", err);
    }
  };

  const renderUploadSection = (category: FileCategory, label: string) => (
    <div style={{ marginBottom: "2rem" }}>
      <h2>{label}</h2>
      <input
        type="file"
        multiple={category !== "profiles"}
        onChange={handleFileChange(category)}
      />
      <div style={{ marginTop: "0.5rem" }}>
        <button onClick={() => handleUpload(category)}>Upload {label}</button>
      </div>

      {uploaded[category].length > 0 && (
        <div style={{ marginTop: "1rem" }}>
          {uploaded[category].map((file, idx) => (
            <div key={idx} style={{ marginBottom: "1rem" }}>
              <p>Key: {file.key}</p>
              {file.url && <img src={file.url} alt="public file" width={200} />}
              {file.signedUrl && (
                <img src={file.signedUrl} alt="private file" width={200} />
              )}
            </div>
          ))}

          {uploaded[category].some((f) => f.key && !f.url) && (
            <button onClick={() => handleGetUrls(category)}>
              Get Signed URLs
            </button>
          )}
        </div>
      )}
    </div>
  );

  return (
    <html>
      <body>
        <div style={{ padding: "2rem" }}>
          <h1>S3 POC</h1>

          {renderUploadSection("profiles", "Profile Pictures")}
          {renderUploadSection("posts", "Post Images")}
          {renderUploadSection("comments", "Comment Images")}
        </div>
      </body>
    </html>
  );
}
