import { Router } from "express";
import { eventsController } from "./events.controller";
import auth from "../../middleware/auth";

const router: Router = Router();

router.post("/", auth("organizer"), eventsController.createEvent);
router.get("/", eventsController.getEvents);
router.get("/:id", eventsController.getEvent);
router.patch("/:id", auth("organizer"), eventsController.updateEvent);
router.delete("/:id", auth("organizer"), eventsController.deleteEvent);

export const eventsRoute = router;
