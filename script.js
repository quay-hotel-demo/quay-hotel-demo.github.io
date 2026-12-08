// Quay Hotel's page: one button, one card.
import { HotelAsk } from "./js/ask.js";

const button = document.querySelector("#ask-steward");
const status = document.querySelector("#ask-steward-status");
const card = document.querySelector("#card");

button.addEventListener("click", async () => {
  const home = document.querySelector("#steward-link").href;
  // Opened inside the click, so the browser lets it through as the visitor's own act.
  const popup = window.open(HotelAsk.bridgeUrl(home), "_blank", "popup,width=700,height=650");
  if (!popup) {
    status.textContent = "The browser blocked Pocket Steward's window. Allow popups for this page, then press the button again.";
    return;
  }
  button.disabled = true;
  status.textContent = "Waiting for you in Pocket Steward's window…";
  try {
    const out = HotelAsk.read(await HotelAsk.ask(popup, home));
    popup.close();
    card.replaceChildren();
    for (const row of out.rows) {
      const term = document.createElement("dt");
      term.textContent = row.label;
      const value = document.createElement("dd");
      value.textContent = row.value;
      card.append(term, value);
    }
    document.querySelector("#card-empty").hidden = out.rows.length > 0;
    status.textContent = out.message;
  } catch (error) {
    status.textContent = `Pocket Steward was not asked: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});
