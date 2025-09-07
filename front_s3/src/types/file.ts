export interface UploadedFile {
  key: string;
  url?: string; // public URL for profile pics
  signedUrl?: string; // presigned URL for private files
}
