import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Mock } from "vitest";

import { ACCESS_TOKEN } from "@gc-digital-talent/auth";

import {
  createChannelSubscriber,
  createPusherClient,
} from "./subscribeToChannel";

interface MockChannel {
  bind: Mock;
  unbind: Mock;
}

interface MockPusher {
  capturedOptions: {
    channelAuthorization: {
      endpoint: string;
      headersProvider: () => Record<string, string>;
    };
  };
  connect: Mock;
  disconnect: Mock;
  subscribe: Mock;
  unsubscribe: Mock;
  channels: Map<string, MockChannel>;
}

const pushers: MockPusher[] = [];

vi.mock("pusher-js", () => {
  return {
    default: vi.fn().mockImplementation(function MockPusher(
      this: MockPusher,
      _key: string,
      options: MockPusher["capturedOptions"],
    ) {
      this.capturedOptions = options;
      this.connect = vi.fn();
      this.disconnect = vi.fn();
      this.channels = new Map();
      // Like pusher-js, subscribing twice returns the same channel
      this.subscribe = vi.fn((name: string) => {
        const existing = this.channels.get(name);
        if (existing) return existing;
        const channel = { bind: vi.fn(), unbind: vi.fn() };
        this.channels.set(name, channel);
        return channel;
      });
      this.unsubscribe = vi.fn();
      pushers.push(this);
    }),
  };
});

vi.mock("../constants", () => ({
  apiHost: "http://localhost:8000",
  apiUri: "/graphql",
  reverbAppKey: "gcdt",
}));

const CHANNEL = "private-App.Models.User.abc";
const EVENT = "notification.received";

beforeEach(() => {
  localStorage.clear();
  pushers.length = 0;
});

describe("createPusherClient", () => {
  it("authorizes channels with Laravel's broadcasting endpoint", () => {
    createPusherClient();

    expect(pushers[0].capturedOptions.channelAuthorization.endpoint).toBe(
      "http://localhost:8000/broadcasting/auth",
    );
  });

  it("uses the CURRENT localStorage access token, not the one captured at construction time", () => {
    localStorage.setItem(ACCESS_TOKEN, "token-A");
    createPusherClient();

    const authHeader = () =>
      pushers[0].capturedOptions.channelAuthorization.headersProvider()
        .Authorization;

    expect(authHeader()).toBe("Bearer token-A");

    // Simulate a token refresh completing after the Pusher client was constructed.
    localStorage.setItem(ACCESS_TOKEN, "token-B");

    expect(authHeader()).toBe("Bearer token-B");
  });
});

describe("createChannelSubscriber", () => {
  it("builds no Pusher client when nothing subscribes", () => {
    createChannelSubscriber();

    expect(pushers).toHaveLength(0);
  });

  it("connects once and binds the handler to the event", () => {
    const subscribe = createChannelSubscriber();
    const handler = vi.fn();

    subscribe(CHANNEL, EVENT, handler);
    subscribe(CHANNEL, EVENT, vi.fn());

    expect(pushers).toHaveLength(1);
    expect(pushers[0].connect).toHaveBeenCalledTimes(1);
    expect(pushers[0].channels.get(CHANNEL)?.bind).toHaveBeenCalledWith(
      EVENT,
      handler,
    );
  });

  it("keeps the channel while another listener still uses it", () => {
    const subscribe = createChannelSubscriber();
    const releaseFirst = subscribe(CHANNEL, EVENT, vi.fn());
    const releaseSecond = subscribe(CHANNEL, EVENT, vi.fn());

    releaseFirst();

    expect(pushers[0].unsubscribe).not.toHaveBeenCalled();
    expect(pushers[0].disconnect).not.toHaveBeenCalled();

    releaseSecond();

    expect(pushers[0].unsubscribe).toHaveBeenCalledWith(CHANNEL);
    expect(pushers[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it("unbinds only the released handler", () => {
    const subscribe = createChannelSubscriber();
    const handler = vi.fn();
    const release = subscribe(CHANNEL, EVENT, handler);
    subscribe(CHANNEL, EVENT, vi.fn());

    release();

    expect(pushers[0].channels.get(CHANNEL)?.unbind).toHaveBeenCalledWith(
      EVENT,
      handler,
    );
  });

  it("ignores releasing the same listener twice", () => {
    const subscribe = createChannelSubscriber();
    const release = subscribe(CHANNEL, EVENT, vi.fn());
    subscribe(CHANNEL, EVENT, vi.fn());

    release();
    release();

    expect(pushers[0].unsubscribe).not.toHaveBeenCalled();
    expect(pushers[0].disconnect).not.toHaveBeenCalled();
  });

  it("reconnects the same client for a later listener", () => {
    const subscribe = createChannelSubscriber();

    subscribe(CHANNEL, EVENT, vi.fn())();
    subscribe(CHANNEL, EVENT, vi.fn());

    expect(pushers).toHaveLength(1);
    expect(pushers[0].connect).toHaveBeenCalledTimes(2);
  });
});
