// staff/controller.ts
import { ErrorHandler } from "@/utils/error";
import { ResponseHandler } from "@/utils/response";
import { Request, Response } from "express";
import { validateStaffCreate } from "./validator";
import { StaffService } from "./service";

const scopeOf = (res: Response) =>
  res.locals.context.scopeId ?? res.locals.context.userId;

const StaffController = {
  index: async (_req: Request, res: Response) => {
    try {
      const staff = await StaffService.index(scopeOf(res));

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Staff fetched successfully!",
        data: staff,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  create: async (req: Request, res: Response) => {
    try {
      const data = validateStaffCreate(req.body);
      const waiter = await StaffService.create(data, scopeOf(res));

      return ResponseHandler.success({
        res,
        code: 201,
        message: "Staff member created successfully",
        data: waiter,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  delete: async (req: Request, res: Response) => {
    try {
      await StaffService.delete(req.params.id as string, scopeOf(res));

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Staff member removed successfully",
        data: null,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
};

export default StaffController;
