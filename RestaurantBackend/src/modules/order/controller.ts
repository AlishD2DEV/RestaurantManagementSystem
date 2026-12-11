// order/controller.ts
import { ErrorHandler } from "@/utils/error";
import { ResponseHandler } from "@/utils/response";
import { Request, Response } from "express";
import {
  validateOrderCreate,
  validateOrderItems,
  validateOrderPay,
  validateOrderStatus,
} from "./validator";
import { OrderService } from "./service";
import { queryFilters } from "@/utils/queryFilters";

const scopeOf = (res: Response) =>
  res.locals.context.scopeId ?? res.locals.context.userId;

const OrderController = {
  index: async (req: Request, res: Response) => {
    try {
      const { page, limit } = queryFilters(req);
      const result = await OrderService.index(scopeOf(res), page, limit, {
        status:
          typeof req.query.status === "string" ? req.query.status : undefined,
        tableId:
          typeof req.query.tableId === "string" ? req.query.tableId : undefined,
        waiterId:
          typeof req.query.waiterId === "string"
            ? req.query.waiterId
            : undefined,
        active: req.query.active === "true",
      });

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Orders fetched successfully!",
        data: {
          data: result.orders,
          pagination: result.pagination,
        },
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  getById: async (req: Request, res: Response) => {
    try {
      const order = await OrderService.getById(
        req.params.id as string,
        scopeOf(res),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Order fetched successfully",
        data: order,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  /// The live order of one table: `GET /order/table/:tableId`
  getTableOrder: async (req: Request, res: Response) => {
    try {
      const result = await OrderService.getTableOrder(
        req.params.tableId as string,
        scopeOf(res),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Table order fetched successfully",
        data: result,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  create: async (req: Request, res: Response) => {
    try {
      const data = validateOrderCreate(req.body);
      const context = res.locals.context;
      const order = await OrderService.create(
        data,
        scopeOf(res),
        context.userId,
      );

      return ResponseHandler.success({
        res,
        code: 201,
        message: "Order created successfully",
        data: order,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  addItems: async (req: Request, res: Response) => {
    try {
      const data = validateOrderItems(req.body);
      const order = await OrderService.addItems(
        req.params.id as string,
        data,
        scopeOf(res),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Items added to order",
        data: order,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  updateStatus: async (req: Request, res: Response) => {
    try {
      const data = validateOrderStatus(req.body);
      const order = await OrderService.updateStatus(
        req.params.id as string,
        data,
        scopeOf(res),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Order status updated",
        data: order,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  pay: async (req: Request, res: Response) => {
    try {
      const data = validateOrderPay(req.body);
      const bill = await OrderService.pay(
        req.params.id as string,
        data,
        scopeOf(res),
      );

      return ResponseHandler.success({
        res,
        code: 201,
        message: "Order paid successfully",
        data: bill,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
};

export default OrderController;
