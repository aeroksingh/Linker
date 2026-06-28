import { Router } from "express";
import { db, usersTable, urlsTable, clicksTable } from "@workspace/db";
import { count, sql, gte } from "drizzle-orm";
import { requireAdmin } from "../lib/auth.js";

const router = Router();

// GET /api/admin/users
router.get("/users", requireAdmin, async (req, res) => {
  const users = await db.select({
    id: usersTable.id,
    name: usersTable.name,
    email: usersTable.email,
    role: usersTable.role,
    createdAt: usersTable.createdAt,
  }).from(usersTable).orderBy(usersTable.createdAt);

  res.json(users);
});

// GET /api/admin/stats
router.get("/stats", requireAdmin, async (req, res) => {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [{ totalUsers }] = await db.select({ totalUsers: count() }).from(usersTable);
  const [{ totalUrls }] = await db.select({ totalUrls: count() }).from(urlsTable);
  const [{ totalClicks }] = await db.select({ totalClicks: count() }).from(clicksTable);
  const [{ urlsCreatedToday }] = await db.select({ urlsCreatedToday: count() }).from(urlsTable)
    .where(gte(urlsTable.createdAt, todayStart));
  const [{ newUsersToday }] = await db.select({ newUsersToday: count() }).from(usersTable)
    .where(gte(usersTable.createdAt, todayStart));

  res.json({
    totalUsers: Number(totalUsers),
    totalUrls: Number(totalUrls),
    totalClicks: Number(totalClicks),
    urlsCreatedToday: Number(urlsCreatedToday),
    newUsersToday: Number(newUsersToday),
  });
});

export default router;
