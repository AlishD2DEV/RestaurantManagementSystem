import express, { Router } from "express";
import authRouter from "./modules/auth/routes";
import categoryRouter from "./modules/categories/routes";
import productRouter from "./modules/product/routes";
import batchRouter from "./modules/batch/routes";
import billRouter from "./modules/bill/routes";
import offerRouter from "./modules/offer/routes";
import dashboardRouter from "./modules/dashboard/routes";
import chatRouter from "./modules/chatbot/routes";
import tableRouter from "./modules/table/routes";
import orderRouter from "./modules/order/routes";
import staffRouter from "./modules/staff/routes";

const router: Router = express.Router();

router.use("/auth", authRouter);
router.use("/category", categoryRouter);
router.use("/product", productRouter);
router.use("/batch", batchRouter);
router.use("/bill", billRouter);
router.use("/offer", offerRouter);
router.use("/dashboard", dashboardRouter);
router.use("/chat", chatRouter);
router.use("/table", tableRouter);
router.use("/order", orderRouter);
router.use("/staff", staffRouter);

export default router;
