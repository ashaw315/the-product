/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Each sprint's frozen copy of the site lives at public/archive/sprint-NNNN/
  // (the pilot's weeks at public/archive/pilot-NN/),
  // one index.html per route; these serve /archive/sprint-NNNN/<route>.
  async rewrites() {
    return [
      { source: "/archive/:sprint(sprint-\\d{4}|pilot-\\d{2})", destination: "/archive/:sprint/index.html" },
      { source: "/archive/:sprint(sprint-\\d{4}|pilot-\\d{2})/:path*", destination: "/archive/:sprint/:path*/index.html" },
    ];
  },
  // Pages the founders retired before the product's restart. Their frozen
  // copies stay in the archive; a link to one lands on the homepage.
  async redirects() {
    return ["/guide", "/glossary", "/stamps", "/reading-order", "/first-visit", "/numbers", "/features"].map(
      (source) => ({ source, destination: "/", permanent: false }),
    );
  },
  async headers() {
    return [{ source: "/archive/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
};

export default nextConfig;
