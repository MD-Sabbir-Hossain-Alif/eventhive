import { Router } from "express";
import { eventsController } from "./events.controller";
import auth from "../../middleware/auth";

const router: Router = Router();

router.post("/", auth("organizer"), eventsController.createEvent);

export const eventsRoute = router;
