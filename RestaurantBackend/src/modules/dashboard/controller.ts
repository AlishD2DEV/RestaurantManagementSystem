// dashboard/controller.ts
import { ErrorHandler } from "@/utils/error";
import { ResponseHandler } from "@/utils/response";
import { Request, Response } from "express";
import { CustomError } from "@/errors/CustomError";
import { DashboardService, parseDateWindow } from "./service";

/** ?from=YYYY-MM-DD&to=YYYY-MM-DD -> window, or a 400 for bad input. */
const readWindow = (req: Request) => {
  try {
    return parseDateWindow(req.query.from, req.query.to);
  } catch (e) {
    throw new CustomError((e as Error).message, 400);
  }
};

const DashboardController = {
  summary: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const data = await DashboardService.getSummary(userId);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Dashboard summary fetched successfully",
        data,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  revenueTrend: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const range = String(req.query.range ?? "day");
      const safeRange = range === "week" || range === "month" ? range : "day";

      const data = await DashboardService.getRevenueTrend(
        userId,
        safeRange,
        readWindow(req),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Revenue trend fetched successfully",
        data,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  salesByCategory: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const data = await DashboardService.getSalesByCategory(
        userId,
        readWindow(req),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Sales by category fetched successfully",
        data,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  profitAndMargin: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const data = await DashboardService.getProfitAndMargin(
        userId,
        readWindow(req),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Profit and margin fetched successfully",
        data,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  salesByHour: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const data = await DashboardService.getSalesByHour(
        userId,
        readWindow(req),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Sales by hour fetched successfully",
        data,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  seasonalProducts: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const data = await DashboardService.getSeasonalProducts(userId);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Seasonal products fetched successfully",
        data,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  stockAlerts: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const data = await DashboardService.getStockAlerts(userId);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Stock alerts fetched successfully",
        data,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  bestSellers: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const page = Number(req.query.page ?? 1) || 1;
      const limit = Number(req.query.limit ?? 5) || 5;

      const data = await DashboardService.getBestSellers(userId, page, limit);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Best sellers fetched successfully",
        data: {
          data: data.bestSellers,
          pagination: data.pagination,
        },
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  /// Admin-only floor tracking: service times, per-waiter stats, table
  /// occupancy. Optional ?from=&to= window (defaults to the last 30 days).
  serviceMetrics: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const data = await DashboardService.getServiceMetrics(
        userId,
        readWindow(req),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Service metrics fetched successfully",
        data,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
};

export default DashboardController;
