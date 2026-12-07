import { useEffect, useRef } from "react";

import subscribeToChannel from "../utils/createPusher";

/**
 * Listen for an event on a private broadcast channel.
 *
 * @param channel Channel name without the `private-` prefix (e.g. `App.Models.User.<id>`), or null to not listen
 * @param eventName Name the backend broadcasts as (`broadcastAs`)
 * @param handler Called with the event payload
 */
const usePrivateChannel = <T>(
  channel: string | null | undefined,
  eventName: string,
  handler: (data: T) => void,
): void => {
  // Keep the latest handler without resubscribing on every render
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    if (!channel) return undefined;

    return subscribeToChannel(`private-${channel}`, eventName, (data) =>
      handlerRef.current(data as T),
    );
  }, [channel, eventName]);
};

export default usePrivateChannel;
