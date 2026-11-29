/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Each sprint's frozen copy of the site lives at public/archive/sprint-NNNN/,
  // one index.html per route; these serve /archive/sprint-NNNN/<route>.
  async rewrites() {
    return [
      { source: "/archive/:sprint(sprint-\\d{4})", destination: "/archive/:sprint/index.html" },
      { source: "/archive/:sprint(sprint-\\d{4})/:path*", destination: "/archive/:sprint/:path*/index.html" },
    ];
  },
  async headers() {
    return [{ source: "/archive/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
};

export default nextConfig;
