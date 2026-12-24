/** The values carried by an unsubscribe link from an email. */
export interface UnsubscribeLink {
  userId: string;
  signature: string;
  hasWorkEmail: boolean;
}

/** Reads an unsubscribe link from the page's search params, or null if it is missing the user ID or signature. */
export const parseUnsubscribeLink = (
  searchParams: URLSearchParams,
): UnsubscribeLink | null => {
  const userId = searchParams.get("userId");
  const signature = searchParams.get("signature");
  const hasWorkEmail = searchParams.get("hasWorkEmail");

  return userId && signature
    ? {
        userId,
        signature,
        hasWorkEmail: hasWorkEmail === "1" || hasWorkEmail === "true",
      }
    : null;
};
