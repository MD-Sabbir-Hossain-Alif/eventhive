import type { Request, Response } from "express";
import { bookingsService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";
import apiError from "../../errors";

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
        if (err instanceof apiError) {
            return sendResponse(res, {
                statusCode: err.statusCode,
                success: false,
                message: err.message,
            });
        }
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: err.message,
        });
    }
};

const getMyBookings = async (req: Request, res: Response) => {
    try {
        const result = await bookingsService.getMyBookingsFromDB(req.user!.id);

        return sendResponse(res, {
            success: true,
            statusCode: 200,
            message: "Bookings retrieved successfully",
            data: result,
        });
    } catch (err: any) {
        if (err instanceof apiError) {
            return sendResponse(res, {
                statusCode: err.statusCode,
                success: false,
                message: err.message,
            });
        }
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: err.message,
        });
    }
};

const cancelBooking = async (req: Request, res: Response) => {
    try {
        const result = await bookingsService.cancelBooking(
            req.params.id as string,
            req.user!.id,
        );

        sendResponse(res, {
            success: true,
            statusCode: 200,
            message: "Booking cancelled successfully",
            data: result,
        });
    } catch (err: any) {
        if (err instanceof apiError) {
            return sendResponse(res, {
                statusCode: err.statusCode,
                success: false,
                message: err.message,
            });
        }
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: err.message,
        });
    }
};

export const bookingsController = {
    createBooking,
    getMyBookings,
    cancelBooking,
};
