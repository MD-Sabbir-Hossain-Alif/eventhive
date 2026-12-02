export interface IEvent {
    organizerId: number;
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
}

export interface UpdateEvent {
    title?: string;
    description?: string;
    category?: string;
    date?: string;
    location?: string;
    total_seats?: number;
    price?: number;
}

export const UPDATABLE_FIELDS = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
] as const;

export const UPDATE_ERROR_STATUS = new Map<string, number>([
    ["At least one field is required", 400],
    ["Total seats cannot be lower than tickets already sold", 400],
    ["You are not allowed to update this event", 403],
    ["Event not found", 404],
]);

export const DELETE_ERROR_STATUS = new Map<string, number>([
    ["Invalid event id", 400],
    ["Event not found", 404],
    ["You are not allowed to delete this event", 403],
    ["Event has confirmed bookings and cannot be deleted", 400],
]);
