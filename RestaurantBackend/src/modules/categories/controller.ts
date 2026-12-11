import { prismaMain } from "@/lib/prismaClient";
import { ErrorHandler } from "@/utils/error";
import { calculateSkipAndTake, queryFilters } from "@/utils/queryFilters";
import { ResponseHandler } from "@/utils/response";
import { Request, Response } from "express";
import { validateCategoryCreate } from "./validator";
import { CategoryService } from "./service";
import {
  parseActiveQuery,
  parseStatusQuery,
  validateStatusInput,
} from "@/utils/activeStatus";

const CategoryController = {
  index: async (req: Request, res: Response) => {
    try {
      const context = res.locals.context;
      const userId = context.userId;

      const { limit: clamped, page, search } = queryFilters(req);

      const pageNumber = Number(page) || 1;
      const limitNumber = Number(req.query.limit) === -1 ? -1 : clamped;

      const searchTerm = typeof search === "string" ? search : "";

      const result = await CategoryService.index(
        pageNumber,
        limitNumber,
        searchTerm,
        userId,
        parseActiveQuery(req.query.active) ??
          parseStatusQuery(req.query.status),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Categories fetched successfully!",
        data: {
          data: result.categories,
          pagination: result.pagination,
        },
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
  create: async (req: Request, res: Response) => {
    try {
      const context = res.locals.context;
      const userId = context.userId;

      const data = validateCategoryCreate(req.body);

      const category = await CategoryService.create(data, userId);

      return ResponseHandler.success({
        res,
        code: 201,
        message: "Category created successfully",
        data: category,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
  retrieve: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const categoryId = req.params.id as string;
      const category = await CategoryService.getById(categoryId, userId);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Category fetched successfully",
        data: category,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  update: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const categoryId = req.params.id as string;
      const data = validateCategoryCreate(req.body);
      const category = await CategoryService.update(categoryId, data, userId);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Category updated successfully",
        data: category,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
  setStatus: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const categoryId = req.params.id as string;
      const { active } = validateStatusInput(req.body);
      const category = await CategoryService.setStatus(
        categoryId,
        userId,
        active,
      );
      return ResponseHandler.success({
        res,
        code: 200,
        message: category.active
          ? "Category activated successfully"
          : "Category deactivated successfully",
        data: category,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
  delete: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const categoryId = req.params.id as string;
      await CategoryService.delete(categoryId, userId);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Category deleted successfully",
        data: null,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
};

export default CategoryController;
