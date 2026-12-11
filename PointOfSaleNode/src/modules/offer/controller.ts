// offer/controller.ts
import { ErrorHandler } from "@/utils/error";
import { ResponseHandler } from "@/utils/response";
import { Request, Response } from "express";
import { validateOfferCreate, validateOfferUpdate } from "./validator";
import { OfferService } from "./service";
import { queryFilters } from "@/utils/queryFilters";

const OfferController = {
  index: async (req: Request, res: Response) => {
    try {
      const { limit, page, search } = queryFilters(req);
      const userId = res.locals.context.userId;

      const result = await OfferService.index(page, limit, search, userId);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Offers fetched successfully!",
        data: {
          data: result.offers,
          pagination: result.pagination,
        },
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  getById: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const offerId = req.params.id as string;

      const offer = await OfferService.getById(offerId, userId);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Offer fetched successfully",
        data: offer,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  create: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const data = validateOfferCreate(req.body);

      const offer = await OfferService.create(data, userId);

      return ResponseHandler.success({
        res,
        code: 201,
        message: "Offer created successfully",
        data: offer,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  update: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const offerId = req.params.id as string;
      const data = validateOfferUpdate(req.body);

      const offer = await OfferService.update(offerId, data, userId);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Offer updated successfully",
        data: offer,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  delete: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const offerId = req.params.id as string;

      await OfferService.delete(offerId, userId);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Offer deleted successfully",
        data: null,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },

  // The offers that are live right now and cover the given products.
  applicable: async (req: Request, res: Response) => {
    try {
      const userId = res.locals.context.userId;
      const productIds = String(req.query.productIds ?? "")
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean);

      const offers = await OfferService.getApplicableOffers(productIds, userId);

      return ResponseHandler.success({
        res,
        code: 200,
        message: "Applicable offers fetched successfully",
        data: offers,
      });
    } catch (error) {
      return ErrorHandler.handleError(res, error);
    }
  },
};

export default OfferController;
