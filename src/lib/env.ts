import "server-only";

import { z } from "zod";

const envSchema = z.object({
  BARCODE_LOOKUP_API_KEY: z
    .string()
    .min(1, "BARCODE_LOOKUP_API_KEY is required"),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url("NEXT_PUBLIC_APP_URL must be a valid URL"),
});

function loadEnv() {
  return envSchema.parse({
    BARCODE_LOOKUP_API_KEY: process.env.BARCODE_LOOKUP_API_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
}

export const env = loadEnv();
