import type { Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";


const createUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.createUserIntoDB(req.body);
        // console.log(result);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "User registered successfully",
            data: result,
        });
    } catch (err: any) {
        if (err.code === "23505") {
            return sendResponse(res, {
                statusCode: 409,
                success: false,
                message: "Email already exists",
            });
        }
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: "Internal server error",
        });
    }
};


const loginUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.loginUser(req.body);
        // console.log(result);

        // sending token into cookie
        const { token } = result;
        res.cookie("token", `Bearer ${token}`, {
            secure: false,
            httpOnly: true,
            sameSite: "lax",
            maxAge: 86400,
            path: "/",
        });

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Login successful",
            data: result,
        });
    } catch (err: any) {
        if (err.message === "Invalid email or password") {
            return sendResponse(res, {
                statusCode: 401,
                success: false,
                message: err.message,
            });
        }

        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: "Internal server error",
        });
    }
};

export const authController = {
    createUser,
    loginUser,
};
