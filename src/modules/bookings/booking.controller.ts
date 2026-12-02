import type { Request, Response } from "express";
import { bookingsService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";

const createBooking = async (req: Request, res: Response) => {
    try {
        const result = await bookingsService.createBookingIntoDB(
            req.body ?? {},
            req.user!,
        );

        return sendResponse(res, {
            success: true,
            statusCode: 201,
            message: "Tickets booked successfully",
            data: result,
        });
    } catch (err: any) {
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: err.message,
        });
    }
};

export const bookingsController = {
    createBooking,
};
