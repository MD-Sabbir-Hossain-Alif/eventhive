import { Router } from "express";
import { authController } from "./auth.controller";

const router: Router = Router();

router.post("/signup", authController.createUser);

export const authRoute = router;
