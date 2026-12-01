import type { Request, Response } from "express";

import sendResponse from "../../utils/sendResponse";
import { eventsService } from "./events.service";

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
        const {id} = req.params
        const result = await eventsService.getEventFromDB(id as string);
        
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

export const eventsController = {
    createEvent,
    getEvents,
    getEvent,
};
