import { pool } from "../../db";
import type { IEvent } from "./events.interface";

const createEventIntoDB = async (payload: IEvent, organizer_id: number) => {
    const { title, description, category, date, location, total_seats, price } =
        payload;

    const result = await pool.query(`
        INSERT INTO events
        (organizer_id, title, description, category, date, location, total_seats, available_seats, price)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $8)
        RETURNING *`,
        [
            organizer_id,
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
        ],
    );

    return result.rows[0];
};

export const eventsService = {
    createEventIntoDB,
};