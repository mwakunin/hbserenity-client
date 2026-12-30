/** Where to send a file, and the fields the API signed for it. */
interface UploadAuth {
  uploadUrl: string;
  fields: Record<string, string>;
}

/**
 * Sends a file from this browser straight to ImageKit. The API only signs the
 * request, so multi-megabyte uploads never pass through it.
 *
 * @throws an Error whose message can be shown: ImageKit's own when it refuses the file
 */
export async function uploadFile(auth: UploadAuth, file: File): Promise<{ url: string; fileId: string }> {
  const body = new FormData();
  body.append("file", file);
  // Exactly what the API signed. ImageKit refuses a field that was changed
  // since, which is what keeps the file in this host's own folder.
  for (const [name, value] of Object.entries(auth.fields))
    body.append(name, value);

  const res = await fetch(auth.uploadUrl, { method: "POST", body }).catch(() => {
    throw new Error("The upload could not be completed. Check your connection and try again.");
  });

  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    throw new Error(detail?.message ?? "ImageKit rejected the upload.");
  }

  return res.json();
}
