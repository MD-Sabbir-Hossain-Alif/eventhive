import { pool } from "../../db";
import type { IUser } from "./auth.interface";
import bcrypt from "bcryptjs";

const createUserIntoDB = async (payload: IUser) => {
    const { name, email, password, role } = payload;

    const hash = await bcrypt.hash(password, 10);
    // console.log(hash)

    // store hash password into DB
    const result = await pool.query(
        `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, COALESCE($4, 'attendee'))
        RETURNING *
        `,
        [name, email, hash, role],
    );

    delete result.rows[0].password;

    return result.rows[0];
};

export const authService = {
    createUserIntoDB,
};
