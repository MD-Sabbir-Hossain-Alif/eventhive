import type { Request } from "express";

export type Role = NonNullable<Request["user"]>["role"];
