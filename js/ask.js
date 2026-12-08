// Quay Hotel's whole use of Pocket Steward: one request for three named fields, from a plain button.
// The handshake is the action-bridge protocol of the agentify-website runtime, as steward/ask.html describes it.

export class HotelAsk {
  static FIELDS = ["access_needs", "languages", "home_area"];

  static LABELS = { access_needs: "Access needs", languages: "Languages", home_area: "Travelling from" };

  static PURPOSE = "to prepare your room and directions at Quay Hotel";

  static PROTOCOL = "nsdeploy-actions-v1";

  static WAIT_MS = 180000;

  static bridgeUrl(stewardHome) {
    return new URL("bridge/action-bridge.html", stewardHome).href;
  }

  static message(id) {
    return {
      id: id,
      type: "execute",
      name: "release_fields",
      args: { fields: [...HotelAsk.FIELDS], purpose: HotelAsk.PURPOSE },
      requestId: globalThis.crypto.randomUUID(),
    };
  }

  /**
   * The rows for the front desk card, and the sentence for the visitor.
   * A field that was not released gets no row: the page does not say it is missing.
   */
  static read(answer) {
    if (!answer || answer.ok !== true) {
      return { ok: false, rows: [], message: `Pocket Steward released nothing${answer?.reason ? `: ${answer.reason}` : "."} The front desk will ask you in person.` };
    }
    const released = answer.released || {};
    const rows = HotelAsk.FIELDS.filter((name) => typeof released[name] === "string" && released[name]).map((name) => ({ label: HotelAsk.LABELS[name], value: released[name] }));
    return { ok: true, rows: rows, message: `Pocket Steward released ${rows.map((row) => row.label.toLowerCase()).join(" and ")} (${answer.reference}).` };
  }

  /**
   * :param popup: The window this page opened on bridgeUrl(stewardHome) inside the click.
   * :param host: The object that receives window messages; the page's own window.
   */
  static ask(popup, stewardHome, host = globalThis) {
    const origin = new URL(stewardHome).origin;
    return new Promise((resolve, reject) => {
      let port = null;
      const stop = (action, value) => {
        clearTimeout(timer);
        clearInterval(watch);
        host.removeEventListener("message", receive);
        port?.close();
        action(value);
      };
      const timer = setTimeout(() => stop(reject, new Error("Pocket Steward did not answer in time. Nothing was received.")), HotelAsk.WAIT_MS);
      const watch = setInterval(() => {
        if (popup.closed) {
          stop(resolve, { ok: false, reason: "The window was closed before anything was released." });
        }
      }, 500);
      const receive = (event) => {
        if (port || event.source !== popup || event.origin !== origin || event.data?.protocol !== HotelAsk.PROTOCOL || event.data?.type !== "ready") {
          return;
        }
        const channel = new MessageChannel();
        port = channel.port1;
        port.onmessage = ({ data }) => {
          if (data?.id !== 1) {
            return;
          }
          if (data.ok) {
            stop(resolve, data.value);
          } else {
            stop(reject, new Error(data.error));
          }
        };
        popup.postMessage({ protocol: HotelAsk.PROTOCOL, type: "connect" }, origin, [channel.port2]);
        port.postMessage(HotelAsk.message(1));
      };
      host.addEventListener("message", receive);
    });
  }
}
