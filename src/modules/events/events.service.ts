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

const getEventsFromDB = async () => {
    const result = await pool.query(`
    SELECT * FROM events;
    `);

    return result.rows
};

const getEventFromDB = async (id: string) => {
    const result = await pool.query(
        `
        SELECT
            e.id,
            e.title,
            e.description,
            e.category,
            e.date,
            e.location,
            e.total_seats,
            e.available_seats,
            e.price,
            e.organizer_id,
            json_build_object('id', u.id, 'name', u.name, 'email', u.email) AS organizer,
            e.created_at,
            e.updated_at
        FROM events e
        JOIN users u ON u.id = e.organizer_id
        WHERE e.id = $1
        `,
        [id],
    );

    return result.rows[0];
};
export const eventsService = {
    createEventIntoDB,
    getEventsFromDB,
    getEventFromDB,
};
