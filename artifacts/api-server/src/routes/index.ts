import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import urlsRouter from "./urls.js";
import analyticsRouter from "./analytics.js";
import adminRouter from "./admin.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/urls", urlsRouter);
router.use("/analytics", analyticsRouter);
router.use("/admin", adminRouter);

export default router;
