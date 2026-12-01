import { pool } from "../../db";
import type { IUser, LoginUser } from "./auth.interface";
import bcrypt from "bcryptjs";
import config from "../../config";
import jwt from "jsonwebtoken";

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

const loginUser = async (payload: LoginUser) => {
    // TODO: check if the user exist ꪜ
    const { email, password } = payload;

    const result = await pool.query(
        `
        SELECT * FROM users WHERE email=$1
        `,
        [email],
    );

    // TODO: check if the user not exist ꪜ
    if (!result.rowCount) {
        throw new Error("Invalid email or password");
    }

    const user = result.rows[0];

    // TODO: check if the password match ꪜ
    const matchPassword = await bcrypt.compare(password, user.password);

    if (!matchPassword) {
        throw new Error("Invalid email or password");
    }

    // TODO: if pass all conditions then grnerate jwt token ꪜ
    const jwtPayload = {
        id: user.id,
        role: user.role,
    };

    const accessToken = jwt.sign(jwtPayload, config.access_Secret, {
        expiresIn: config.access_Token_Expires_In!,
    });


    return {
        token: `Bearer ${accessToken}`,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
    };
};

export const authService = {
    createUserIntoDB,
    loginUser,
};
