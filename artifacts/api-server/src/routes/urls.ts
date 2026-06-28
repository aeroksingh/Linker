import { Router } from "express";
import { db, urlsTable, clicksTable } from "@workspace/db";
import { eq, and, count, sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";
import { generateShortCode, detectDevice, parseReferrer, getBaseUrl } from "../lib/shortcode.js";
import { CreateUrlBody, UpdateUrlBody } from "@workspace/api-zod";
import QRCode from "qrcode";

const router = Router();

// GET /api/urls
router.get("/", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const search = typeof req.query.search === "string" ? req.query.search : undefined;
  const offset = (page - 1) * limit;

  // Build where condition
  let where = eq(urlsTable.userId, user.id);

  const allUrls = await db.select().from(urlsTable).where(where).orderBy(sql`${urlsTable.createdAt} DESC`);
  const filtered = search
    ? allUrls.filter(u =>
        u.originalUrl.toLowerCase().includes(search.toLowerCase()) ||
        u.shortCode.toLowerCase().includes(search.toLowerCase()) ||
        (u.title || "").toLowerCase().includes(search.toLowerCase())
      )
    : allUrls;

  const total = filtered.length;
  const paged = filtered.slice(offset, offset + limit);

  // Get click counts
  const baseUrl = getBaseUrl(req);
  const clickCounts = await db
    .select({ urlId: clicksTable.urlId, clicks: count() })
    .from(clicksTable)
    .groupBy(clicksTable.urlId);
  const clickMap = Object.fromEntries(clickCounts.map(c => [c.urlId, Number(c.clicks)]));

  const result = paged.map(u => ({
    id: u.id,
    shortCode: u.shortCode,
    originalUrl: u.originalUrl,
    shortUrl: `${baseUrl}/r/${u.shortCode}`,
    title: u.title,
    clicks: clickMap[u.id] || 0,
    isActive: u.isActive,
    expiresAt: u.expiresAt,
    createdAt: u.createdAt,
  }));

  res.json({ urls: result, total, page, limit });
});

// POST /api/urls
router.post("/", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const parsed = CreateUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }

  const { originalUrl, customAlias, expiresAt, title } = parsed.data;
  let shortCode = customAlias || generateShortCode();

  if (customAlias) {
    // Sanitize: only alphanumeric + hyphens
    if (!/^[a-zA-Z0-9_-]{1,50}$/.test(customAlias)) {
      res.status(400).json({ error: "Custom alias must be 1-50 alphanumeric characters, hyphens or underscores" });
      return;
    }
    const [existing] = await db.select().from(urlsTable).where(eq(urlsTable.shortCode, customAlias)).limit(1);
    if (existing) {
      res.status(409).json({ error: "Custom alias already taken" });
      return;
    }
  } else {
    // Ensure uniqueness
    let attempts = 0;
    while (attempts < 5) {
      const [existing] = await db.select().from(urlsTable).where(eq(urlsTable.shortCode, shortCode)).limit(1);
      if (!existing) break;
      shortCode = generateShortCode();
      attempts++;
    }
  }

  const [url] = await db.insert(urlsTable).values({
    userId: user.id,
    shortCode,
    originalUrl,
    title: title || null,
    expiresAt: expiresAt ? new Date(expiresAt) : null,
  }).returning();

  const baseUrl = getBaseUrl(req);
  res.status(201).json({
    id: url.id,
    shortCode: url.shortCode,
    originalUrl: url.originalUrl,
    shortUrl: `${baseUrl}/r/${url.shortCode}`,
    title: url.title,
    clicks: 0,
    isActive: url.isActive,
    expiresAt: url.expiresAt,
    createdAt: url.createdAt,
  });
});

// GET /api/urls/:id
router.get("/:id", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid ID" }); return; }

  const [url] = await db.select().from(urlsTable)
    .where(and(eq(urlsTable.id, id), eq(urlsTable.userId, user.id)))
    .limit(1);
  if (!url) { res.status(404).json({ error: "Not found" }); return; }

  const [clickRow] = await db.select({ clicks: count() }).from(clicksTable).where(eq(clicksTable.urlId, id));
  const baseUrl = getBaseUrl(req);

  res.json({
    id: url.id,
    shortCode: url.shortCode,
    originalUrl: url.originalUrl,
    shortUrl: `${baseUrl}/r/${url.shortCode}`,
    title: url.title,
    clicks: Number(clickRow?.clicks || 0),
    isActive: url.isActive,
    expiresAt: url.expiresAt,
    createdAt: url.createdAt,
  });
});

// PATCH /api/urls/:id
router.patch("/:id", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid ID" }); return; }

  const parsed = UpdateUrlBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const [existing] = await db.select().from(urlsTable)
    .where(and(eq(urlsTable.id, id), eq(urlsTable.userId, user.id)))
    .limit(1);
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }

  const updates: Partial<typeof urlsTable.$inferInsert> = {};
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.expiresAt !== undefined) updates.expiresAt = parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null;
  if (parsed.data.isActive !== undefined) updates.isActive = parsed.data.isActive as boolean;

  const [url] = await db.update(urlsTable).set(updates).where(eq(urlsTable.id, id)).returning();
  const [clickRow] = await db.select({ clicks: count() }).from(clicksTable).where(eq(clicksTable.urlId, id));
  const baseUrl = getBaseUrl(req);

  res.json({
    id: url.id,
    shortCode: url.shortCode,
    originalUrl: url.originalUrl,
    shortUrl: `${baseUrl}/r/${url.shortCode}`,
    title: url.title,
    clicks: Number(clickRow?.clicks || 0),
    isActive: url.isActive,
    expiresAt: url.expiresAt,
    createdAt: url.createdAt,
  });
});

// DELETE /api/urls/:id
router.delete("/:id", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid ID" }); return; }

  const [existing] = await db.select().from(urlsTable)
    .where(and(eq(urlsTable.id, id), eq(urlsTable.userId, user.id)))
    .limit(1);
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }

  await db.delete(urlsTable).where(eq(urlsTable.id, id));
  res.status(204).end();
});

// GET /api/urls/:id/qr
router.get("/:id/qr", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid ID" }); return; }

  const [url] = await db.select().from(urlsTable)
    .where(and(eq(urlsTable.id, id), eq(urlsTable.userId, user.id)))
    .limit(1);
  if (!url) { res.status(404).json({ error: "Not found" }); return; }

  const baseUrl = getBaseUrl(req);
  const shortUrl = `${baseUrl}/r/${url.shortCode}`;
  const dataUrl = await QRCode.toDataURL(shortUrl, { width: 300, margin: 2 });

  res.json({ dataUrl, shortUrl });
});

export default router;
