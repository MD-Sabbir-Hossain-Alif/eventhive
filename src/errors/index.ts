export type TFieldError = {
    field: string;
    message: string;
};

class apiError extends Error {
    statusCode: number;
    errors: TFieldError[] | undefined;

    constructor(statusCode: number, message: string, errors?: TFieldError[]) {
        super(message);
        this.statusCode = statusCode;
        this.errors = errors;
    }
}

export default apiError;
