import { Router } from "express";
import DashboardController from "./controller";
import { isAdmin } from "@/middlewares/isUser";

const dashboardRouter: Router = Router();

dashboardRouter.get("/summary", isAdmin, DashboardController.summary);
dashboardRouter.get("/revenue-trend", isAdmin, DashboardController.revenueTrend);
dashboardRouter.get("/sales-by-category", isAdmin, DashboardController.salesByCategory);
dashboardRouter.get("/profit", isAdmin, DashboardController.profitAndMargin);
dashboardRouter.get("/sales-by-hour", isAdmin, DashboardController.salesByHour);
dashboardRouter.get("/seasonal-products", isAdmin, DashboardController.seasonalProducts);
dashboardRouter.get("/stock-alerts", isAdmin, DashboardController.stockAlerts);
dashboardRouter.get("/best-sellers", isAdmin, DashboardController.bestSellers);
dashboardRouter.get("/service-metrics", isAdmin, DashboardController.serviceMetrics);

export default dashboardRouter;
