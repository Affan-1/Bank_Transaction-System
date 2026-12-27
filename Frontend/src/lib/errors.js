/**
 * Extracts a safe, human-readable error message from an Axios/API error.
 * Never returns raw HTML, stack traces, or internal markup.
 * @param {unknown} error
 * @param {string} [fallback="Something went wrong. Please try again."]
 * @returns {string}
 */
export function getErrorMessage(
  error,
  fallback = "Something went wrong. Please try again."
) {
  if (!error) return fallback;

  // Network failure or backend unreachable
  if (typeof error === "object" && "code" in error) {
    if (error.code === "ERR_NETWORK" || error.message === "Network Error") {
      return "Unable to reach the server. Please check your connection and try again.";
    }
    if (error.code === "ECONNABORTED") {
      return "The request timed out. Please try again.";
    }
  }

  const response = error?.response;
  if (response) {
    const data = response.data;

    // Structured JSON message from backend
    if (data && typeof data === "object" && typeof data.message === "string") {
      const msg = data.message.trim();
      if (msg && !looksLikeHtml(msg)) {
        return msg;
      }
    }

    // Plain string body — guard against Express HTML error pages
    if (typeof data === "string") {
      const trimmed = data.trim();
      if (trimmed && !looksLikeHtml(trimmed) && trimmed.length < 240) {
        return trimmed;
      }
    }

    // Friendly status-code defaults when body is HTML or empty
    const status = response.status;
    if (status === 400) return "The request could not be processed. Please check your details.";
    if (status === 401) return "Your session has expired. Please sign in again.";
    if (status === 403) return "You do not have permission to perform this action.";
    if (status === 404) return "The requested resource was not found.";
    if (status === 422) return "Some submitted details are invalid. Please review and try again.";
    if (status === 429) return "Too many requests. Please wait a moment and try again.";
    if (status >= 500) {
      return "The server encountered an error while processing your request. Please verify your details and try again.";
    }
  }

  if (error instanceof Error && typeof error.message === "string") {
    const msg = error.message.trim();
    if (msg && !looksLikeHtml(msg) && !msg.startsWith("Request failed with status code")) {
      return msg;
    }
  }

  return fallback;
}

/**
 * Checks whether a string appears to contain HTML markup.
 * @param {string} value
 * @returns {boolean}
 */
function looksLikeHtml(value) {
  return /<!doctype|<html|<head|<body|<pre>|<br\s*\/?>/i.test(value);
}

/**
 * Returns true if the error corresponds to an HTTP 404 response.
 * @param {unknown} error
 * @returns {boolean}
 */
export function isNotFoundError(error) {
  return error?.response?.status === 404;
}

/**
 * Returns true if the error corresponds to an HTTP 403 response.
 * @param {unknown} error
 * @returns {boolean}
 */
export function isForbiddenError(error) {
  return error?.response?.status === 403;
}

/**
 * Returns true if the error corresponds to an HTTP 401 response.
 * @param {unknown} error
 * @returns {boolean}
 */
export function isUnauthorizedError(error) {
  return error?.response?.status === 401;
}
