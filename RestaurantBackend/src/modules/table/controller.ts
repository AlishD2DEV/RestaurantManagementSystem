// table/controller.ts
import { ErrorHandler } from "@/utils/error";
import { ResponseHandler } from "@/utils/response";
import { Request, Response } from "express";
import { validateTableCreate, validateTableUpdate } from "./validator";
import { TableService } from "./service";
import { queryFilters } from "@/utils/queryFilters";

const scopeOf = (res: Response) =>
  res.locals.context.scopeId ?? res.locals.context.userId;

const TableController = {
  index: async (req: Request, res: Response) => {
    try {
      const { search } = queryFilters(req);
      const tables = await TableService.index(scopeOf(res), search);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Tables fetched successfully!",
        data: tables,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  getById: async (req: Request, res: Response) => {
    try {
      const table = await TableService.getById(
        req.params.id as string,
        scopeOf(res),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Table fetched successfully",
        data: table,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  create: async (req: Request, res: Response) => {
    try {
      const data = validateTableCreate(req.body);
      const table = await TableService.create(data, scopeOf(res));

      return ResponseHandler.success({
        res,
        code: 201,
        message: "Table created successfully",
        data: table,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  update: async (req: Request, res: Response) => {
    try {
      const data = validateTableUpdate(req.body);
      const table = await TableService.update(
        req.params.id as string,
        data,
        scopeOf(res),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Table updated successfully",
        data: table,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  delete: async (req: Request, res: Response) => {
    try {
      await TableService.delete(req.params.id as string, scopeOf(res));

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Table deleted successfully",
        data: null,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
};

export default TableController;
