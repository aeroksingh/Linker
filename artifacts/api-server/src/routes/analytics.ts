import { Router } from "express";
import { db, urlsTable, clicksTable } from "@workspace/db";
import { eq, and, count, sql, gte } from "drizzle-orm";
import { requireAuth } from "../lib/auth.js";

const router = Router();

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

// GET /api/urls/:id/analytics
router.get("/urls/:id/analytics", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const id = Number(req.params.id);
  if (!id) { res.status(400).json({ error: "Invalid ID" }); return; }

  const [url] = await db.select().from(urlsTable)
    .where(and(eq(urlsTable.id, id), eq(urlsTable.userId, user.id)))
    .limit(1);
  if (!url) { res.status(404).json({ error: "Not found" }); return; }

  const since = daysAgo(30);
  const allClicks = await db.select().from(clicksTable)
    .where(and(eq(clicksTable.urlId, id), gte(clicksTable.clickedAt, since)));

  const totalClicks = allClicks.length;

  // Clicks over time (last 30 days)
  const byDate: Record<string, number> = {};
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    byDate[formatDate(d)] = 0;
  }
  for (const c of allClicks) {
    const key = formatDate(new Date(c.clickedAt));
    if (key in byDate) byDate[key]++;
  }
  const clicksOverTime = Object.entries(byDate).map(([date, clicks]) => ({ date, clicks }));

  // Devices
  const deviceMap: Record<string, number> = {};
  for (const c of allClicks) {
    const d = c.device || "unknown";
    deviceMap[d] = (deviceMap[d] || 0) + 1;
  }
  const devices = Object.entries(deviceMap).map(([device, count]) => ({
    device,
    count,
    percentage: totalClicks > 0 ? Math.round((count / totalClicks) * 100) : 0,
  })).sort((a, b) => b.count - a.count);

  // Referrers
  const refMap: Record<string, number> = {};
  for (const c of allClicks) {
    const r = c.referrer || "Direct";
    refMap[r] = (refMap[r] || 0) + 1;
  }
  const referrers = Object.entries(refMap).map(([referrer, count]) => ({
    referrer,
    count,
    percentage: totalClicks > 0 ? Math.round((count / totalClicks) * 100) : 0,
  })).sort((a, b) => b.count - a.count).slice(0, 10);

  // Locations
  const locMap: Record<string, number> = {};
  for (const c of allClicks) {
    const loc = c.country || "Unknown";
    locMap[loc] = (locMap[loc] || 0) + 1;
  }
  const locations = Object.entries(locMap).map(([country, count]) => ({
    country,
    count,
    percentage: totalClicks > 0 ? Math.round((count / totalClicks) * 100) : 0,
  })).sort((a, b) => b.count - a.count).slice(0, 10);

  res.json({ totalClicks, clicksOverTime, devices, referrers, locations });
});

// GET /api/analytics/dashboard
router.get("/dashboard", requireAuth, async (req, res) => {
  const user = (req as any).user;

  const userUrls = await db.select().from(urlsTable).where(eq(urlsTable.userId, user.id));
  const urlIds = userUrls.map(u => u.id);

  if (urlIds.length === 0) {
    res.json({ totalUrls: 0, totalClicks: 0, activeUrls: 0, clicksToday: 0, clicksThisWeek: 0, clicksThisMonth: 0, avgClicksPerUrl: 0 });
    return;
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = daysAgo(7);
  const monthStart = daysAgo(30);

  // All clicks for user's URLs
  const allClicks = await db.select({ clickedAt: clicksTable.clickedAt, urlId: clicksTable.urlId })
    .from(clicksTable)
    .where(sql`${clicksTable.urlId} = ANY(${urlIds})`);

  const totalClicks = allClicks.length;
  const clicksToday = allClicks.filter(c => new Date(c.clickedAt) >= todayStart).length;
  const clicksThisWeek = allClicks.filter(c => new Date(c.clickedAt) >= weekStart).length;
  const clicksThisMonth = allClicks.filter(c => new Date(c.clickedAt) >= monthStart).length;
  const activeUrls = userUrls.filter(u => u.isActive && (!u.expiresAt || new Date(u.expiresAt) > now)).length;

  res.json({
    totalUrls: userUrls.length,
    totalClicks,
    activeUrls,
    clicksToday,
    clicksThisWeek,
    clicksThisMonth,
    avgClicksPerUrl: userUrls.length > 0 ? Math.round(totalClicks / userUrls.length) : 0,
  });
});

// GET /api/analytics/clicks-over-time
router.get("/clicks-over-time", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const days = Math.min(90, Math.max(7, Number(req.query.days) || 30));

  const userUrls = await db.select({ id: urlsTable.id }).from(urlsTable).where(eq(urlsTable.userId, user.id));
  const urlIds = userUrls.map(u => u.id);

  const since = daysAgo(days);
  const byDate: Record<string, number> = {};
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    byDate[formatDate(d)] = 0;
  }

  if (urlIds.length > 0) {
    const clicks = await db.select({ clickedAt: clicksTable.clickedAt })
      .from(clicksTable)
      .where(and(
        sql`${clicksTable.urlId} = ANY(${urlIds})`,
        gte(clicksTable.clickedAt, since)
      ));

    for (const c of clicks) {
      const key = formatDate(new Date(c.clickedAt));
      if (key in byDate) byDate[key]++;
    }
  }

  res.json(Object.entries(byDate).map(([date, clicks]) => ({ date, clicks })));
});

// GET /api/analytics/top-urls
router.get("/top-urls", requireAuth, async (req, res) => {
  const user = (req as any).user;
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 5));

  const userUrls = await db.select().from(urlsTable).where(eq(urlsTable.userId, user.id));
  const urlIds = userUrls.map(u => u.id);

  if (urlIds.length === 0) {
    res.json([]);
    return;
  }

  const clickCounts = await db
    .select({ urlId: clicksTable.urlId, clicks: count() })
    .from(clicksTable)
    .where(sql`${clicksTable.urlId} = ANY(${urlIds})`)
    .groupBy(clicksTable.urlId);

  const clickMap = Object.fromEntries(clickCounts.map(c => [c.urlId, Number(c.clicks)]));

  const baseUrl = process.env.REPLIT_DOMAINS
    ? `https://${process.env.REPLIT_DOMAINS.split(",")[0]}`
    : "http://localhost:5000";

  const sorted = userUrls
    .map(u => ({ ...u, clicks: clickMap[u.id] || 0 }))
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, limit);

  res.json(sorted.map(u => ({
    id: u.id,
    shortCode: u.shortCode,
    shortUrl: `${baseUrl}/r/${u.shortCode}`,
    originalUrl: u.originalUrl,
    title: u.title,
    clicks: u.clicks,
  })));
});

export default router;
