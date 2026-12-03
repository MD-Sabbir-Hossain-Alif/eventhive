import dotenv from "dotenv";
import type { SignOptions } from "jsonwebtoken";
import path from "path";

dotenv.config({
    path: path.join(process.cwd(), ".env"),
});

const config = {
    port: process.env.PORT || 5000,
    connectionString: process.env.DATABASE_URL as string,
    access_Secret: process.env.JWT_SECRET as string,
    access_Token_Expires_In: process.env
        .JWT_EXPIRES_IN as SignOptions["expiresIn"],
};

export default config;
