import { Router } from "express";

import { bookingsController } from "./booking.controller";
import auth from "../../middleware/auth";

const router: Router = Router();

router.post("/", auth(), bookingsController.createBooking);
router.get("/", auth(), bookingsController.getMyBookings);
export const bookingsRoutes = router;
