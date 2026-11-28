import express, { type Application, type Request, type Response } from "express";
import { authRoute } from "./modules/auth/auth.route";

const app: Application = express();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


// All Routes
app.use("/api/v1/auth", authRoute);


app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "Project is running!",
    });
});

export default app;
