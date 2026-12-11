import { Router } from "express";
import CategoryController from "./controller";
import { isAdmin, isUser } from "@/middlewares/isUser";

const categoryRouter: Router = Router();

categoryRouter.get("/", isUser, CategoryController.index);
categoryRouter.post("/", isUser, CategoryController.create);
categoryRouter.get("/:id", isUser, CategoryController.retrieve);
categoryRouter.patch("/:id", isUser, CategoryController.update);
categoryRouter.patch("/:id/status", isUser, CategoryController.setStatus);
categoryRouter.delete("/:id", isAdmin, CategoryController.delete);

export default categoryRouter;
