import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Cache Components/PPR is off: every route here is auth-gated (cookies()-based),
     so there is no static shell to prerender — the whole app is dynamic by design. */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
