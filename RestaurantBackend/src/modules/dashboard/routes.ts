import { Router } from "express";
import DashboardController from "./controller";
import { isAdmin, isUser } from "@/middlewares/isUser";

const dashboardRouter: Router = Router();

dashboardRouter.get("/summary", isUser, DashboardController.summary);
dashboardRouter.get("/revenue-trend", isUser, DashboardController.revenueTrend);
dashboardRouter.get("/sales-by-category", isUser, DashboardController.salesByCategory);
dashboardRouter.get("/profit", isUser, DashboardController.profitAndMargin);
dashboardRouter.get("/sales-by-hour", isUser, DashboardController.salesByHour);
dashboardRouter.get("/seasonal-products", isUser, DashboardController.seasonalProducts);
dashboardRouter.get("/stock-alerts", isUser, DashboardController.stockAlerts);
dashboardRouter.get("/best-sellers", isUser, DashboardController.bestSellers);
dashboardRouter.get("/service-metrics", isAdmin, DashboardController.serviceMetrics);

export default dashboardRouter;
