import { Router } from "express";
import TableController from "./controller";
import { isAdmin, isUser } from "@/middlewares/isUser";

const tableRouter: Router = Router();

// Waiters (and admins) need the table board to take orders.
tableRouter.get("/", isUser, TableController.index);
tableRouter.get("/:id", isUser, TableController.getById);
// Table layout is owned by the admin.
tableRouter.post("/", isAdmin, TableController.create);
tableRouter.patch("/:id", isAdmin, TableController.update);
tableRouter.delete("/:id", isAdmin, TableController.delete);

export default tableRouter;
