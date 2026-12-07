import Pusher from "pusher-js";

import { ACCESS_TOKEN } from "@gc-digital-talent/auth";

import { apiHost, reverbAppKey } from "../constants";

export const createPusherClient = () =>
  new Pusher(reverbAppKey, {
    cluster: "mt1",
    wsHost: window.location.hostname,
    wsPort: parseInt(window.location.port) || 80,
    forceTLS: window.location.protocol === "https:",
    enabledTransports: ["ws", "wss"],
    channelAuthorization: {
      transport: "ajax",
      endpoint: `${apiHost}/broadcasting/auth`,
      // Read from localStorage at auth-request time (not construction time),
      // so a refreshed access token is picked up on every reconnect instead
      // of freezing the token that existed when the app first mounted.
      headersProvider: () => ({
        Authorization: `Bearer ${localStorage.getItem(ACCESS_TOKEN)}`,
        Accept: "application/json",
      }),
    },
  });

export type ChannelEventHandler = (data: unknown) => void;
export type SubscribeToChannel = (
  channelName: string,
  eventName: string,
  handler: ChannelEventHandler,
) => () => void;

/**
 * Shares one websocket connection between all listeners.
 * Connects on the first listener, disconnects after the last one leaves,
 * and only leaves a channel once nothing is listening on it.
 */
export const createChannelSubscriber = (
  createClient: () => Pusher = createPusherClient,
): SubscribeToChannel => {
  let pusher: Pusher | undefined;
  let activeListeners = 0;
  const channelListeners = new Map<string, number>();

  return (channelName, eventName, handler) => {
    pusher ??= createClient();
    const activePusher = pusher;

    activeListeners += 1;
    if (activeListeners === 1) {
      activePusher.connect();
    }

    channelListeners.set(
      channelName,
      (channelListeners.get(channelName) ?? 0) + 1,
    );
    const channel = activePusher.subscribe(channelName);
    channel.bind(eventName, handler);

    let released = false;
    return () => {
      if (released) return;
      released = true;

      channel.unbind(eventName, handler);

      const remaining = (channelListeners.get(channelName) ?? 1) - 1;
      if (remaining <= 0) {
        channelListeners.delete(channelName);
        activePusher.unsubscribe(channelName);
      } else {
        channelListeners.set(channelName, remaining);
      }

      activeListeners -= 1;
      if (activeListeners === 0) {
        activePusher.disconnect();
      }
    };
  };
};

const subscribeToChannel = createChannelSubscriber();

export default subscribeToChannel;
