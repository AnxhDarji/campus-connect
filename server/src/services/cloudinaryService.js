import { v2 as cloudinary } from "cloudinary";

const isCloudinaryConfigured = () =>
  !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

function assertConfigured() {
  if (!isCloudinaryConfigured()) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET environment variables."
    );
  }
}

/**
 * Uploads a base64 data URI or remote HTTPS URL to Cloudinary.
 * Throws if Cloudinary is not configured or the upload fails — no local fallback.
 * @param {string} input - base64 data URI or remote HTTP(S) URL
 * @param {string} folder - Cloudinary folder
 * @returns {Promise<string>} secure_url
 */
export async function uploadImageToCloudinary(input, folder = "campus-connect/posters") {
  if (!input) throw new Error("No image input provided for Cloudinary upload.");
  assertConfigured();

  let uploadTarget = input;

  // Fetch remote URL into base64 so Cloudinary doesn't need to reach it directly
  if (typeof input === "string" && input.startsWith("http")) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const res = await fetch(input, {
        signal: controller.signal,
        headers: { "User-Agent": "CampusConnect/1.0", Accept: "image/*" },
      });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`Remote image fetch failed: HTTP ${res.status}`);
      const contentType = res.headers.get("content-type")?.split(";")[0] || "image/jpeg";
      const buf = Buffer.from(await res.arrayBuffer());
      uploadTarget = `data:${contentType};base64,${buf.toString("base64")}`;
    } catch (err) {
      clearTimeout(timer);
      throw new Error(`Failed to fetch remote image for Cloudinary upload: ${err.message}`);
    }
  }

  const result = await cloudinary.uploader.upload(uploadTarget, {
    folder,
    resource_type: "image",
  });

  return result.secure_url;
}

/**
 * Uploads a Buffer (from multer memoryStorage) to Cloudinary via upload stream.
 * Throws if Cloudinary is not configured or the upload fails — no local fallback.
 * @param {Buffer} buffer
 * @param {string} folder
 * @param {string} [mimetype]
 * @returns {Promise<string>} secure_url
 */
export function uploadBufferToCloudinary(buffer, folder = "campus-connect/uploads", mimetype = "image/jpeg") {
  assertConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) return reject(new Error(`Cloudinary upload failed: ${error.message}`));
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
}
