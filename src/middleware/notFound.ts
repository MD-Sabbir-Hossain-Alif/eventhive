import type { Request, Response } from "express";
import apiError from "../errors";


const notFound = (req: Request, _res: Response) => {
    throw new apiError(
        404,
        `Route not found: ${req.method} ${req.originalUrl}`,
    );
};

export default notFound;
