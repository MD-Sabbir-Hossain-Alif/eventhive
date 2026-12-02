import type { PoolClient } from "pg";
import { pool } from "../../db";
import {
    UPDATABLE_FIELDS,
    type IEvent,
    type UpdateEvent,
} from "./events.interface";

const createEventIntoDB = async (payload: IEvent, organizer_id: number) => {
    const { title, description, category, date, location, total_seats, price } =
        payload;

    const result = await pool.query(
        `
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

    if (!result.rowCount) {
        throw new Error("Event not found");
    }


    return result.rows[0];
};

const UpdateEventIntoDB = async (
    payload: UpdateEvent,
    id: string,
    organizer_id: number,
) => {
    // only allowlisted fields that are present; column names never come from user input
    const fields = UPDATABLE_FIELDS.filter(
        (field) => payload[field] !== undefined,
    );

    if (fields.length === 0) {
        throw new Error("At least one field is required");
    }

    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        // lock the event row so a booking cannot change seats while we recalculate
        const eventResult = await client.query(
            `SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE`,
            [id],
        );

        // 404 first, then 403
        if (!eventResult.rowCount) {
            throw new Error("Event not found");
        }

        if (eventResult.rows[0].organizer_id !== organizer_id) {
            throw new Error("You are not allowed to update this event");
        }

        const values: unknown[] = [];
        const setClauses = fields.map((field) => {
            values.push(payload[field]);
            return `${field} = $${values.length}`;
        });

        // seat adjustment: available_seats = new total_seats - confirmed tickets sold
        if (payload.total_seats !== undefined) {
            const soldResult = await client.query(
                `
                SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
                FROM bookings
                WHERE event_id = $1 AND status = 'confirmed'
                `,
                [id],
            );

            const available = payload.total_seats - soldResult.rows[0].sold;

            if (available < 0) {
                throw new Error(
                    "Total seats cannot be lower than tickets already sold",
                );
            }

            values.push(available);
            setClauses.push(`available_seats = $${values.length}`);
        }

        values.push(id);

        const result = await client.query(
            `
            UPDATE events
            SET ${setClauses.join(", ")}, updated_at = NOW()
            WHERE id = $${values.length}
            RETURNING *
            `,
            values,
        );

        await client.query("COMMIT");

        return result.rows[0];
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    }finally {
        client.release();
    }
};


const deleteFromDB = async (id: string, userId: number) => {
    const parseId = (id: string) => {
        if (!/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
            throw new Error("Invalid event id");
        }
        return Number(id);
    };
    const eventId = parseId(id);

    const withTransaction = async <T>(
        callback: (client: PoolClient) => Promise<T>,
    ): Promise<T> => {
        const client = await pool.connect();

        try {
            await client.query("BEGIN");
            const result = await callback(client);
            await client.query("COMMIT");
            return result;
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }
    };

    return withTransaction(async (client) => {
        // lock the event row so no booking can be created while we check
        const eventResult = await client.query(
            `SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE`,
            [eventId],
        );

        if (!eventResult.rowCount) {
            throw new Error("Event not found");
        }
        if (eventResult.rows[0].organizer_id !== userId) {
            throw new Error("You are not allowed to delete this event");
        }

        const bookingResult = await client.query(
            `SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1`,
            [eventId],
        );

        if (bookingResult.rowCount) {
            throw new Error(
                "Event has confirmed bookings and cannot be deleted",
            );
        }

        // remaining cancelled bookings are removed by ON DELETE CASCADE
        await client.query(`DELETE FROM events WHERE id = $1`, [eventId]);

        return null;
    });
};

export const eventsService = {
    createEventIntoDB,
    getEventsFromDB,
    getEventFromDB,
    UpdateEventIntoDB,
    deleteFromDB,
};
