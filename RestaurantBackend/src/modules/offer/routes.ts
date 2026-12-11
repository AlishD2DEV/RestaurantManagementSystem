import { Router } from "express";
import OfferController from "./controller";
import { isAdmin, isUser } from "@/middlewares/isUser";

const offerRouter: Router = Router();

offerRouter.get("/", isUser, OfferController.index);
offerRouter.get("/applicable", isUser, OfferController.applicable);
offerRouter.post("/", isUser, OfferController.create);
offerRouter.get("/:id", isUser, OfferController.getById);
offerRouter.patch("/:id", isUser, OfferController.update);
offerRouter.delete("/:id", isAdmin, OfferController.delete);

export default offerRouter;
