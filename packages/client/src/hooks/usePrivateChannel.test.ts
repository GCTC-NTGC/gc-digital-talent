import { renderHook } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";

import { subscribeToChannel } from "../utils/subscribeToChannel";
import usePrivateChannel from "./usePrivateChannel";

vi.mock("../utils/subscribeToChannel", () => ({
  subscribeToChannel: vi.fn(),
}));

const subscribe = vi.mocked(subscribeToChannel);
const release = vi.fn();

beforeEach(() => {
  subscribe.mockReset();
  subscribe.mockReturnValue(release);
  release.mockReset();
});

describe("usePrivateChannel", () => {
  it("does not subscribe without a channel", () => {
    renderHook(() => usePrivateChannel(null, "event", vi.fn()));

    expect(subscribe).not.toHaveBeenCalled();
  });

  it("subscribes to the private channel and releases on unmount", () => {
    const { unmount } = renderHook(() =>
      usePrivateChannel("App.Models.User.abc", "event", vi.fn()),
    );

    expect(subscribe).toHaveBeenCalledWith(
      "private-App.Models.User.abc",
      "event",
      expect.any(Function),
    );

    unmount();

    expect(release).toHaveBeenCalledTimes(1);
  });

  it("calls the latest handler without resubscribing", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(
      ({ handler }) =>
        usePrivateChannel("App.Models.User.abc", "event", handler),
      { initialProps: { handler: first } },
    );

    rerender({ handler: second });
    const boundHandler = subscribe.mock.calls[0][2];
    boundHandler({ id: "1" });

    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith({ id: "1" });
  });
});
