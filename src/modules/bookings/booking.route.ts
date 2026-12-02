import { Router } from "express";

import { bookingsController } from "./booking.controller";
import auth from "../../middleware/auth";

const router: Router = Router();

router.post("/", auth(), bookingsController.createBooking);

export const bookingsRoutes = router;
