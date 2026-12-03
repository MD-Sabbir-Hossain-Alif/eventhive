import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import sendResponse from "../utils/sendResponse";
import type { Role } from "../types";

// auth()            -> any authenticated user
// auth("organizer") -> organizer only

const auth = (...roles: Role[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        //? now we can access with headers & cookies
        const accessToken = req.headers.authorization || req.cookies.token;
        // console.log(accessToken)

        if (!accessToken) {
            return sendResponse(res, {
                statusCode: 401,
                success: false,
                message: "Unauthorized: token missing",
            });
        }

        // accepts both "Bearer <token>" and "<token>"
        const token = accessToken.replace(/^Bearer\s+/i, "").trim();

        if (!token) {
            return sendResponse(res, {
                statusCode: 401,
                success: false,
                message: "Unauthorized: token missing",
            });
        }

        const decode = jwt.verify(token, config.access_Secret) as JwtPayload;

        if (!decode) {
            return sendResponse(res, {
                statusCode: 401,
                success: false,
                message: "Unauthorized: invalid or expired token",
            });
        }

        if (
            typeof decode === "string" ||
            typeof decode.id !== "number" ||
            (decode.role !== "attendee" && decode.role !== "organizer")
        ) {
            return sendResponse(res, {
                statusCode: 401,
                success: false,
                message: "Unauthorized: invalid token payload",
            });
        }

        req.user = { id: decode.id, role: decode.role };

        if (roles.length > 0 && !roles.includes(decode.role)) {
            return sendResponse(res, {
                statusCode: 403,
                success: false,
                message:
                    "Forbidden: you do not have permission to perform this action",
            });
        }

        next();
    };
};

export default auth;
