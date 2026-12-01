// Small helper for calling our Laravel API (routes/api.php) from React.
//
// The user is already logged in with the normal session cookie, and Sanctum
// lets us use that same cookie for /api/* requests. For POST, PATCH and
// DELETE requests Laravel also needs the CSRF token, which it puts in the
// "XSRF-TOKEN" cookie, so we send it back in the X-XSRF-TOKEN header.

export type ValidationErrors = Record<string, string[]>;

// Thrown when the API returns an error (401, 403, 404, 422, 500...).
export class ApiError extends Error {
    status: number;
    errors: ValidationErrors;

    constructor(message: string, status: number, errors: ValidationErrors) {
        super(message);
        this.status = status;
        this.errors = errors;
    }
}

function getCsrfToken(): string {
    const name = 'XSRF-TOKEN=';
    const cookie = document.cookie
        .split('; ')
        .find((row) => row.startsWith(name));

    return cookie ? decodeURIComponent(cookie.substring(name.length)) : '';
}

export async function api<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    url: string,
    body?: object,
): Promise<T> {
    const response = await fetch('/api' + url, {
        method: method,
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': getCsrfToken(),
        },
        body: body ? JSON.stringify(body) : undefined,
    });

    // Some error responses may not be JSON, so fall back to an empty object.
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new ApiError(
            data.message || 'Something went wrong. Please try again.',
            response.status,
            data.errors || {},
        );
    }

    return data as T;
}

// Turn any caught error into a message we can show to the user.
export function errorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }

    return 'Something went wrong. Please try again.';
}
