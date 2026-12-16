import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { runScan } from "@/lib/scan.server";

// Public by design: anyone can check an app's public face. The input is one bounded
// web address, and the scan only reads what any browser downloads.
export const scanApp = createServerFn({ method: "POST" })
  .validator(z.object({ url: z.string().min(3).max(300) }))
  .handler(async ({ data }) => {
    try {
      return { ok: true, result: await runScan(data.url) };
    } catch (error) {
      return { ok: false, error: error?.message || "Something went wrong running the check." };
    }
  });
