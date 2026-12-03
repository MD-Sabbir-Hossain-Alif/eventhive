import type { Request, Response } from "express";

import sendResponse from "../../utils/sendResponse";
import { eventsService } from "./events.service";
import { DELETE_ERROR_STATUS, UPDATE_ERROR_STATUS } from "./events.interface";

const createEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventsService.createEventIntoDB(
            req.body,
            req.user!.id,
        );
        // console.log("from: controller", req);
        // console.log("from: controller", result);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: result,
        });
    } catch (err: any) {
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: "Internal server err",
            error: err.message,
        });
    }
};

const getEvents = async (req: Request, res: Response) => {
    try {
        const result = await eventsService.getEventsFromDB();
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: result,
        });
    } catch (err: any) {
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: "Internal server err",
            error: err.message,
        });
    }
};

const getEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await eventsService.getEventFromDB(id as string);
        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: result,
        });
    } catch (err: any) {
        if (err.message === "Event not found") {
            return sendResponse(res, {
                statusCode: 404,
                success: false,
                message: err.message,
            });
        }
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: "Internal server err",
            error: err.message,
        });
    }
};

const updateEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await eventsService.UpdateEventIntoDB(
            req.body ?? {},
            id as string,
            req.user!.id,
        );

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: result,
        });
    } catch (err: any) {
        const statusCode = UPDATE_ERROR_STATUS.get(err.message);

        if (statusCode) {
            return sendResponse(res, {
                statusCode,
                success: false,
                message: err.message,
            });
        }

        // console.error(err);
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: "Internal server error",
        });
    }
};

const deleteEvent = async (req: Request, res: Response) => {
    try {
        await eventsService.deleteFromDB(req.params.id as string, req.user!.id);

        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: null,
        });
    } catch (err: any) {
        const statusCode = DELETE_ERROR_STATUS.get(err.message);

        if (statusCode) {
            return sendResponse(res, {
                statusCode,
                success: false,
                message: err.message,
            });
        }

        // console.error(err);

        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: "Internal server error",
        });
    }
};

export const eventsController = {
    createEvent,
    getEvents,
    getEvent,
    updateEvent,
    deleteEvent,
};
