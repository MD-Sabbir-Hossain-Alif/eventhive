import express, { type Application, type Request, type Response } from "express";
import { authRoute } from "./modules/auth/auth.route";
import { eventsRoute } from "./modules/events/events.route";
import { bookingsRoutes } from "./modules/bookings/booking.route";
import cookieParser from "cookie-parser"
import notFound from "./middleware/notFound";
import globalErrorHandler from "./middleware/globalErrorHandler";

const app: Application = express();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());


// All Routes
app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventsRoute);
app.use("/api/v1/bookings", bookingsRoutes);


app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "Project is running!",
    });
});

// error & notfound 
app.use(notFound);
app.use(globalErrorHandler);

export default app;
