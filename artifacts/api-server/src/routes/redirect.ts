import { Router } from "express";
import { db, urlsTable, clicksTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { detectDevice, parseReferrer } from "../lib/shortcode.js";

const router = Router();

// GET /r/:shortCode — redirect handler
router.get("/:shortCode", async (req, res) => {
  const { shortCode } = req.params;

  if (!shortCode || !/^[a-zA-Z0-9_-]{1,50}$/.test(shortCode)) {
    res.status(400).json({ error: "Invalid short code" });
    return;
  }

  const [url] = await db.select().from(urlsTable).where(eq(urlsTable.shortCode, shortCode)).limit(1);

  if (!url) {
    res.status(404).send("Short URL not found");
    return;
  }

  if (!url.isActive) {
    res.status(410).send("This link has been disabled");
    return;
  }

  if (url.expiresAt && new Date(url.expiresAt) < new Date()) {
    res.status(410).send("This link has expired");
    return;
  }

  // Record the click asynchronously
  const userAgent = req.get("user-agent") || "";
  const referrer = parseReferrer(req.get("referer"));
  const device = detectDevice(userAgent);
  const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0] || req.socket.remoteAddress || null;

  db.insert(clicksTable).values({
    urlId: url.id,
    ipAddress: ip,
    userAgent,
    referrer,
    device,
    country: null, // Could integrate with a GeoIP service
  }).catch(() => {});

  res.redirect(301, url.originalUrl);
});

export default router;
