// product/controller.ts
import { ErrorHandler } from "@/utils/error";
import { queryFilters } from "@/utils/queryFilters";
import { ResponseHandler } from "@/utils/response";
import { Request, Response } from "express";
import { validateProductCreate, validateProductUpdate } from "./validator";
import { ProductService } from "./service";

import {
  parseActiveQuery,
  parseStatusQuery,
  validateStatusInput,
} from "@/utils/activeStatus";
import { saveProductImage } from "@/lib/upload";

const ProductController = {
  index: async (req: Request, res: Response) => {
    try {
      const context = res.locals.context;
      const userId = context.userId;

      const { limit: clamped, page, search } = queryFilters(req);

      const pageNumber = Number(page) || 1;
      const limitNumber = Number(req.query.limit) === -1 ? -1 : clamped;

      const searchTerm = typeof search === "string" ? search : "";

      const result = await ProductService.index(
        pageNumber,
        limitNumber,
        searchTerm,
        userId,
        parseActiveQuery(req.query.active),
        parseStatusQuery(req.query.status),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Products fetched successfully!",
        data: {
          data: result.products,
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

      const data = validateProductCreate(req.body);

      const product = await ProductService.create(data, userId);

      return ResponseHandler.success({
        res,
        code: 201,
        message: "Product created successfully",
        data: product,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  // POST /product/image — raw image bytes in the body (see routes.ts).
  uploadImage: async (req: Request, res: Response) => {
    try {
      const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const image = await saveProductImage(body);
      return ResponseHandler.success({
        res,
        code: 201,
        message: "Image uploaded successfully",
        data: { image },
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  getById: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const productId = req.params.id as string;
      const product = await ProductService.getById(productId, userId);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Product fetched successfully",
        data: product,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  update: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const productId = req.params.id as string;
      const data = validateProductUpdate(req.body);
      const product = await ProductService.update(productId, data, userId);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Product updated successfully",
        data: product,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  getByCategoryId: async (req: Request, res: Response) => {
    try {
      const context = res.locals.context;
      const userId = context.userId;
      const categoryId = req.params.categoryId as string;

      const products = await ProductService.getByCategoryId(
        categoryId,
        userId,
        parseActiveQuery(req.query.active),
      );

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Products fetched successfully",
        data: products,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
  setStatus: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const productId = req.params.id as string;
      const { active } = validateStatusInput(req.body);
      const product = await ProductService.setStatus(productId, userId, active);
      return ResponseHandler.success({
        res,
        code: 200,
        message: product.active
          ? "Product activated successfully"
          : "Product deactivated successfully",
        data: product,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
  delete: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const productId = req.params.id as string;
      await ProductService.delete(productId, userId);
      return ResponseHandler.success({
        res,
        code: 200,
        message: "Product deleted successfully",
        data: null,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
};

export default ProductController;
