import { Router } from "express";
import StaffController from "./controller";
import { isAdmin } from "@/middlewares/isUser";

const staffRouter: Router = Router();

// Waiter accounts are managed by the admin only.
staffRouter.get("/", isAdmin, StaffController.index);
staffRouter.post("/", isAdmin, StaffController.create);
staffRouter.delete("/:id", isAdmin, StaffController.delete);

export default staffRouter;
