import { isCdpChannel } from "../channels";
import type { RelayMessage } from "./validate";

export const LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE =
  "Local browser control is not supported by this connector. Upgrade the Meticulous CLI to use it.";

/**
 * What a connector without `LOCAL_BROWSER_CAPABILITY` answers a local-browser
 * message with, or `null` for any other message. `launch-browser`,
 * `close-browser` and `kill-browser` get a `not-supported` `browser-error`;
 * opening a `cdp/<id>` channel gets a `not-supported` close. Other `cdp/<id>`
 * messages need no answer, since no channel was ever opened.
 */
export const refuseUnsupportedLocalBrowserMessage = ({
  channel,
  message,
}: RelayMessage): RelayMessage | null => {
  if (channel === "control") {
    switch (message.type) {
      case "launch-browser":
      case "close-browser":
      case "kill-browser":
        return {
          channel,
          message: {
            type: "browser-error",
            launchId: message.launchId,
            code: "not-supported",
            message: LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE,
          },
        };
      default:
        return null;
    }
  }
  if (isCdpChannel(channel) && message.type === "open") {
    return {
      channel,
      message: {
        type: "close",
        reason: "not-supported",
        message: LOCAL_BROWSER_NOT_SUPPORTED_MESSAGE,
      },
    };
  }
  return null;
};
