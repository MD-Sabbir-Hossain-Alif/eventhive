import { Router } from "express";
import { eventsController } from "./events.controller";
import auth from "../../middleware/auth";

const router: Router = Router();

router.post("/", auth("organizer"), eventsController.createEvent);
router.get("/", eventsController.getEvents);
router.get("/:id", eventsController.getEvent);

export const eventsRoute = router;
