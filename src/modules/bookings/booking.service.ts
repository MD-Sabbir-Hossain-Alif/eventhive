import type { PoolClient } from "pg";
import { pool } from "../../db";
import apiError, { type TFieldError } from "../../errors";
import type { IBookingPayload } from "./booking.interface";
import type { JwtPayload } from "jsonwebtoken";

const MAX_INT = 2147483647;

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

const createBookingIntoDB = async (payload: IBookingPayload, user: JwtPayload) => {
    const { event_id, tickets_booked } = payload;

    const errors: TFieldError[] = [];

    if (!Number.isInteger(event_id) || event_id < 1 || event_id > MAX_INT) {
        errors.push({ field: "event_id", message: "Must be a valid event id" });
    }
    if (!Number.isInteger(tickets_booked) || tickets_booked < 1) {
        errors.push({ field: "tickets_booked", message: "Must be at least 1" });
    }

    if (errors.length > 0) {
        throw new apiError(400, "Validation Error", errors);
    }

    return withTransaction(async (client) => {
        //* lock the event row so two bookings cannot take the same seats
        const eventResult = await client.query(
            `SELECT organizer_id, date, available_seats, price FROM events WHERE id = $1 FOR UPDATE`,
            [event_id],
        );
        const event = eventResult.rows[0];

        if (!event) {
            throw new apiError(404, "Event not found");
        }
        if (event.organizer_id === user.id) {
            throw new apiError(
                403,
                "Organizers cannot book tickets for their own events",
            );
        }
        if (new Date(event.date).getTime() <= Date.now()) {
            throw new apiError(400, "Event has already passed");
        }
        if (event.available_seats < tickets_booked) {
            throw new apiError(
                400,
                "Insufficient available seats for this event",
            );
        }

        await client.query(
            `UPDATE events SET available_seats = available_seats - $1, updated_at = NOW() WHERE id = $2`,
            [tickets_booked, event_id],
        );

        // TODO: total_price = tickets_booked * event.price, calculated by the database (exact decimals)
        const result = await client.query(
            `
            INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
            VALUES ($1, $2, $3::int, $3::int * $4::numeric)
            RETURNING *
            `,
            [event_id, user.id, tickets_booked, event.price],
        );

        return result.rows[0];
    });
};


const getMyBookingsFromDB = async (userId: number) => {
    const result = await pool.query(
        `
        SELECT
            b.id,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at,
            e.id AS event_id,
            e.title,
            e.date,
            e.location
        FROM bookings b
        JOIN events e ON e.id = b.event_id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC, b.id DESC
        `,
        [userId],
    );

    return result.rows.map((row) => ({
        id: row.id,
        event: {
            id: row.event_id,
            title: row.title,
            date: row.date,
            location: row.location,
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at,
    }));
};

const cancelBooking = async (id: string, userId: number) => {
    if (!/^[1-9]\d*$/.test(id) || Number(id) > MAX_INT) {
        throw new apiError(400, "Invalid booking id");
    }
    const bookingId = Number(id);

    return withTransaction(async (client) => {
        const bookingResult = await client.query(
            `SELECT * FROM bookings WHERE id = $1`,
            [bookingId],
        );
        const booking = bookingResult.rows[0];

        if (!booking) {
            throw new apiError(404, "Booking not found");
        }
        if (booking.attendee_id !== userId) {
            throw new apiError(
                403,
                "You are not allowed to cancel this booking",
            );
        }
        if (booking.status === "cancelled") {
            throw new apiError(409, "Booking is already cancelled");
        }

        //TODO: lock the event row first
        const eventResult = await client.query(
            `SELECT date FROM events WHERE id = $1 FOR UPDATE`,
            [booking.event_id],
        );

        if (new Date(eventResult.rows[0].date).getTime() <= Date.now()) {
            throw new apiError(
                400,
                "Event has already started; booking cannot be cancelled",
            );
        }

        const result = await client.query(
            `
            UPDATE bookings
            SET status = 'cancelled', updated_at = NOW()
            WHERE id = $1 AND status = 'confirmed'
            RETURNING *
            `,
            [bookingId],
        );

        if (!result.rowCount) {
            throw new apiError(409, "Booking is already cancelled");
        }

        await client.query(
            `UPDATE events SET available_seats = available_seats + $1, updated_at = NOW() WHERE id = $2`,
            [booking.tickets_booked, booking.event_id],
        );

        return result.rows[0];
    });
};


export const bookingsService = {
    createBookingIntoDB,
    getMyBookingsFromDB,
    cancelBooking,
};
