/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || "",
  // Static export: `next build` writes a fully static site to ./out
  // (no Node server needed). Safe here because the app has no API routes,
  // server actions, next/image, cookies/headers, middleware, or runtime fetch.
  output: "export",
  // Emit folder-style routes (/territories/ -> territories/index.html) so
  // Apache shared hosting (Hostinger) resolves every route cleanly.
  trailingSlash: true,
  // Required by static export if a next/image component is ever added later.
  images: { unoptimized: true },
  // Pin Turbopack to this project root so it does not infer the parent
  // directory from an unrelated package-lock.json.
  turbopack: {
    root: process.cwd()
  }
};

export default nextConfig;
