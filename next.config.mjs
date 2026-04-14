import withPWAInit from "@ducanh2912/next-pwa";

const BARCODE_API_CACHE_MAX_AGE_SECONDS = 24 * 60 * 60;
const BARCODE_IMAGE_CACHE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV !== "production",
  extendDefaultRuntimeCaching: true,
  fallbacks: {
    document: "/~offline",
  },
  register: true,
  reloadOnOnline: false,
  workboxOptions: {
    runtimeCaching: [
      {
        urlPattern: ({ url }) => url.pathname.startsWith("/api/barcode"),
        handler: "NetworkFirst",
        method: "GET",
        options: {
          cacheName: "barcode-api",
          cacheableResponse: {
            statuses: [0, 200],
          },
          expiration: {
            maxAgeSeconds: BARCODE_API_CACHE_MAX_AGE_SECONDS,
            maxEntries: 24,
          },
          networkTimeoutSeconds: 8,
        },
      },
      {
        urlPattern: ({ url }) => url.hostname === "images.barcodelookup.com",
        handler: "StaleWhileRevalidate",
        method: "GET",
        options: {
          cacheName: "barcode-images",
          cacheableResponse: {
            statuses: [0, 200],
          },
          expiration: {
            maxAgeSeconds: BARCODE_IMAGE_CACHE_MAX_AGE_SECONDS,
            maxEntries: 96,
          },
        },
      },
    ],
  },
});

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.barcodelookup.com",
      },
    ],
  },
};

export default withPWA(nextConfig);
