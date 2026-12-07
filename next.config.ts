import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // `@vladmandic/human` ships a Node build that expects @tensorflow/tfjs-node.
  // We only ever load it in the browser (inside useEffect), so keep it out of
  // the server bundle and let the browser build resolve normally.
  serverExternalPackages: ["@vladmandic/human"],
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
