import { Router } from "express";
import OrderController from "./controller";
import { isStaff } from "@/middlewares/isUser";

const orderRouter: Router = Router();

// Taking orders and settling them at the table is staff work (WAITER or
// ADMIN): a waiter must be able to run the floor end-to-end.
orderRouter.get("/", isStaff, OrderController.index);
orderRouter.get("/:id", isStaff, OrderController.getById);
orderRouter.get("/table/:tableId", isStaff, OrderController.getTableOrder);
orderRouter.post("/", isStaff, OrderController.create);
orderRouter.post("/:id/items", isStaff, OrderController.addItems);
orderRouter.patch("/:id/status", isStaff, OrderController.updateStatus);
orderRouter.post("/:id/pay", isStaff, OrderController.pay);

export default orderRouter;
