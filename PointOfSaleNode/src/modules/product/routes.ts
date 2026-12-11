import express, { Router } from "express";
import ProductController from "./controller";
import { isAdmin, isUser } from "@/middlewares/isUser";
import { MAX_IMAGE_BYTES } from "@/lib/upload";

const productRouter: Router = Router();

productRouter.get("/", isUser, ProductController.index);
productRouter.post("/", isUser, ProductController.create);
// Image bytes are sent as the raw request body (Content-Type: image/*),
// so no multipart library is needed.
productRouter.post(
  "/image",
  isUser,
  express.raw({ type: "image/*", limit: MAX_IMAGE_BYTES }),
  ProductController.uploadImage,
);
productRouter.get("/:id", isUser, ProductController.getById);
productRouter.patch("/:id", isUser, ProductController.update);
productRouter.get(
  "/category/:categoryId",
  isUser,
  ProductController.getByCategoryId,
);
productRouter.patch("/:id/status", isUser, ProductController.setStatus);
productRouter.delete("/:id", isAdmin, ProductController.delete);

export default productRouter;
