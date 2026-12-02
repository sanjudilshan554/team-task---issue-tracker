// Small helper for calling our Laravel API (routes/api.php) from React.
//
// The user is already logged in with the normal session cookie, and Sanctum
// lets us use that same cookie for /api/* requests. For POST, PATCH and
// DELETE requests Laravel also needs the CSRF token, which it puts in the
// "XSRF-TOKEN" cookie, so we send it back in the X-XSRF-TOKEN header.

// Validation errors from Laravel, for example: { title: ['The title field is required.'] }
export type ValidationErrors = Record<string, string[]>;

// What a JSON response from our API can contain.
type ResponseBody = {
    message?: string;
    errors?: ValidationErrors;
    [key: string]: unknown;
};

const DEFAULT_ERROR_MESSAGE = 'Something went wrong. Please try again.';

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

// Read the CSRF token from the "XSRF-TOKEN" cookie.
// document.cookie looks like: "XSRF-TOKEN=abc123; other_cookie=xyz"
function getCsrfToken(): string {
    const name = 'XSRF-TOKEN=';
    const cookies = document.cookie.split('; ');

    for (const cookie of cookies) {
        if (cookie.startsWith(name)) {
            // The value is URL-encoded in the cookie (for example "=" is "%3D").
            return decodeURIComponent(cookie.substring(name.length));
        }
    }

    return '';
}

// Send a request to our API and return the JSON response.
//
//   api<Project[]>('GET', '/projects')
//   api<Task>('POST', '/projects/1/tasks', { title: 'Fix bug' })
//
// T is the type of data we expect back (for example Project[]).
// If the API returns an error, this throws an ApiError.
export async function api<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    url: string,
    body?: object,
): Promise<T> {
    const options: RequestInit = {
        method: method,
        credentials: 'same-origin', // send the login session cookie
        headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-XSRF-TOKEN': getCsrfToken(),
        },
    };

    // Only POST and PATCH send data. GET and DELETE have no body.
    if (body) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch('/api' + url, options);

    // Read the JSON. Some error responses are not JSON (for example an
    // HTML error page), so if reading fails we use an empty object.
    let data: ResponseBody = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    // fetch() does not throw on 403, 422, 500..., so we check it ourselves.
    if (!response.ok) {
        let message = DEFAULT_ERROR_MESSAGE;

        if (data.message) {
            message = data.message;
        }

        let errors: ValidationErrors = {};

        if (data.errors) {
            errors = data.errors;
        }

        throw new ApiError(message, response.status, errors);
    }

    return data as T;
}

// Turn any caught error into a message we can show to the user.
export function errorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }

    return DEFAULT_ERROR_MESSAGE;
}

// The first validation message for a form field, or undefined if there is none.
//
//   firstError(errors, 'title')  ->  'The title field is required.'
export function firstError(
    errors: ValidationErrors,
    field: string,
): string | undefined {
    const messages = errors[field];

    if (messages && messages.length > 0) {
        return messages[0];
    }

    return undefined;
}
