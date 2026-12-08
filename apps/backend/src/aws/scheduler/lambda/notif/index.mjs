/**
 * Forwards a scheduled bulk notification from EventBridge Scheduler to the backend.
 *
 * Carries no business logic. The backend resolves the recipients at send time
 * and sends the email. Reads NOTIFICATIONS_DISPATCH_URL
 * (https://<api host>/api/notifications/send-scheduled) and
 * NOTIFICATIONS_DISPATCH_SECRET (must match the backend's value).
 *
 * Doesn't count or retry anything itself: Lambda retries a thrown event up to
 * 2 more times, then hands it to mspca-notif-dispatch-failed. awsRequestId stays
 * the same across those retries, so the logs show which attempts belong to one send.
 *
 * @param event - The notification stored in the schedule's Input, sent as the request body.
 * @param context - The Lambda context, used for awsRequestId in error messages.
 * @returns A promise that resolves when the backend accepts the notification.
 * @throws {Error} If either env var is missing.
 * @throws {Error} If the backend returns a non-2xx response. The message includes
 *   the status and the first 500 characters of the body, since an unreachable
 *   backend returns a full HTML error page (ngrok, gateway) that would flood the logs.
 */
export const handler = async (event, context) => {
  const url = process.env.NOTIFICATIONS_DISPATCH_URL;
  const secret = process.env.NOTIFICATIONS_DISPATCH_SECRET;

  if (!url || !secret) {
    throw new Error(
      'NOTIFICATIONS_DISPATCH_URL and NOTIFICATIONS_DISPATCH_SECRET must both be set',
    );
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-notifications-dispatch-secret': secret,
    },
    body: JSON.stringify(event),
  });

  if (!response.ok) {
    throw new Error(
      `Dispatch failed (request ${context.awsRequestId}): ${response.status} ${(
        await response.text()
      ).slice(0, 500)}`,
    );
  }
};
