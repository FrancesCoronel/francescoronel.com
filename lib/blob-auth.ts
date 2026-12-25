// How server code authenticates to the images Blob store.
//
// Prefers Vercel OIDC: once the project's store connection is upgraded to OIDC,
// Vercel adds the store ID and issues short-lived tokens on its own, so there's
// no long-lived secret to leak. Until then, it falls back to the read-write
// token, so the site keeps working through the switch. After the token is
// revoked, only the store ID path remains.
//
// The store is connected with the IMAGES prefix, so Vercel names its variables
// IMAGES_*. The unprefixed names are the fallback for local runs.

export type BlobAuth = { storeId: string } | { token: string };

type Env = Record<string, string | undefined>;

export function blobAuth(env: Env = process.env): BlobAuth | null {
  const storeId = env.IMAGES_BLOB_STORE_ID || env.IMAGES_STORE_ID || env.BLOB_STORE_ID;
  if (storeId) return { storeId };

  const token = env.IMAGES_BLOB_READ_WRITE_TOKEN || env.BLOB_READ_WRITE_TOKEN;
  if (token) return { token };

  return null;
}
