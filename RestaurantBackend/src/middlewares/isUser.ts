import { Request, Response, NextFunction } from "express";
import { AuthService } from "@/modules/auth/service";
import { CustomError } from "@/errors/CustomError";
import { T_Context } from "@/@types/type";
import { CookieManager } from "@/utils/cookies";
import { ErrorHandler } from "@/utils/error";
import { prismaMain } from "@/lib/prismaClient";

const getBearerToken = (req: Request) => {
  const header = req.headers.authorization;
  if (!header) return undefined;
  const [scheme, token] = header.split(" ");
  return scheme?.toLowerCase() === "bearer" ? token : undefined;
};

/// Waiters work against their owner's shop: resolve the scope once per request
/// so every module can use `context.scopeId ?? context.userId`.
const withScope = async (context: T_Context): Promise<T_Context> => {
  if (context.role !== "WAITER") return context;
  const owner = await prismaMain.user.findUnique({
    where: { id: context.userId },
    select: { ownerId: true },
  });
  return { ...context, scopeId: owner?.ownerId ?? context.userId };
};

const resolveContext = async (
  req: Request,
  res: Response,
): Promise<T_Context> => {
  const token = req.cookies?.token || getBearerToken(req);
  const access = token ? AuthService.verifyToken(token, "access") : null;
  if (access && access.role) {
    return withScope({ userId: access.userId, role: access.role });
  }

  // Access token missing/expired: try the refresh token
  const refreshToken = req.cookies?.refreshToken;
  const refresh = refreshToken
    ? AuthService.verifyToken(refreshToken, "refresh")
    : null;
  if (!refresh) throw new CustomError("Unauthorized", 401);

  // Re-read the user so the role is always current (and deleted users are rejected)
  const user = await prismaMain.user.findUnique({
    where: { id: refresh.userId },
    select: { id: true, role: true },
  });
  if (!user) throw new CustomError("Unauthorized", 401);

  const newToken = AuthService.generateToken(user.id, user.role);
  res.cookie("token", newToken, CookieManager.accessToken());
  res.setHeader("X-New-Token", newToken);
  return withScope({ userId: user.id, role: user.role as T_Context["role"] });
};

export const isUser = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    res.locals.context = await resolveContext(req, res);
    return next();
  } catch (error) {
    return ErrorHandler.handleError(res, error);
  }
};

export const isAdmin = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const context = await resolveContext(req, res);
    if (context.role !== "ADMIN")
      throw new CustomError("Forbidden: Admin access required", 403);
    res.locals.context = context;
    return next();
  } catch (error) {
    return ErrorHandler.handleError(res, error);
  }
};

/// ADMIN or WAITER: anyone allowed to take orders and use the floor screens.
export const isStaff = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const context = await resolveContext(req, res);
    if (context.role !== "ADMIN" && context.role !== "WAITER")
      throw new CustomError("Forbidden: Staff access required", 403);
    res.locals.context = context;
    return next();
  } catch (error) {
    return ErrorHandler.handleError(res, error);
  }
};
