// Ühine tellimuse saatmine — lehe hinnaloogika jääb lehele.
function initOrderForm({
  beforeSubmit = () => {},
  afterReset = () => {},
} = {}) {
  const form = document.querySelector("#orderForm form");
  const container = document.getElementById("orderFeedbackContainer");
  if (!form || !container || form.dataset.orderSubmitReady === "true") return;
  const submitButton = form.querySelector('button[type="submit"]');
  if (!submitButton) return;

  form.dataset.orderSubmitReady = "true";
  const originalLabel = submitButton.textContent;
  let sending = false;

  // Üks ja sama HTML-fail kõigi lehtede jaoks.
  const feedbackController = new AbortController();
  const feedbackTimer = setTimeout(() => feedbackController.abort(), 8000);

  const feedbackReady = fetch("/components/order-feedback.txt", {
    signal: feedbackController.signal,
  })
    .then((response) => {
      if (!response.ok) throw new Error("Tänukaarti ei saanud laadida");
      return response.text();
    })
    .then((html) => {
      container.innerHTML = html;
      if (!container.querySelector("#formMessage")) {
        throw new Error("Tänukaardi HTML on puudulik");
      }
    })
    .catch((error) => {
      console.warn(error);
      // Tänukaardi laadimise viga ei takista tellimist.
      const fallback = document.createElement("div");
      fallback.id = "formMessage";
      fallback.className = "order-feedback";
      fallback.setAttribute("role", "status");
      fallback.tabIndex = -1;
      fallback.hidden = true;
      container.replaceChildren(fallback);
    })
    .finally(() => clearTimeout(feedbackTimer));

  async function showMessage(state, text = "") {
    await feedbackReady;
    const message = container.querySelector("#formMessage");
    if (!message) return;

    const success = container.querySelector("#orderSuccess");
    const failure = container.querySelector("#orderError");
    const errorText = container.querySelector("#orderErrorText");

    message.dataset.state = state;
    if (success && failure && errorText) {
      success.hidden = state !== "success";
      failure.hidden = state !== "error";
      errorText.textContent = text;
    } else {
      message.textContent =
        state === "success"
          ? "Teie tellimus on edastatud. Võtame Teiega tööajal ühendust 1,5 tunni jooksul."
          : text + " Palume võtta meiega ühendust.";
    }

    message.hidden = false;
    message.focus({ preventScroll: true });
    message.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (sending) return;

    sending = true;
    submitButton.disabled = true;
    submitButton.textContent = "Saadan tellimust…";

    const message = container.querySelector("#formMessage");
    if (message) message.hidden = true;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 30000);
      let failureText =
        "Hetkel ei saanud me tellimuse edukat edastamist kinnitada.";

      try {
        beforeSubmit();
        const formData = new FormData(form);

        const response = await fetch(form.action, {
          method: form.method,
          body: formData,
          headers: { Accept: "application/json" },
          signal: controller.signal,
          redirect: "error",
        });

        if (response.status === 429) {
          failureText = "Tellimuste süsteem on hetkel üle koormatud.";
        }

        const result = await response.json();
        if (!response.ok || result?.ok !== true) {
          throw new Error("Formspree ei kinnitanud saatmist");
        }
      } catch (error) {
        if (error.name === "AbortError") {
          failureText = "Tellimuse saatmine võttis liiga kaua aega.";
        }
        console.warn("Tellimuse saatmist ei kinnitatud:", error);
        await showMessage("error", failureText);
        return;
      } finally {
        clearTimeout(timer);
      }

      // Tellimus on kinnitatud; lähtestamise viga ei muuda saatmist ebaõnnestunuks.
      try {
        form.reset();
        afterReset();
      } catch (error) {
        console.error("Vormi lähtestamine ebaõnnestus:", error);
      }
      await showMessage("success");
    } finally {
      sending = false;
      submitButton.disabled = false;
      submitButton.textContent = originalLabel;
    }
  });
}
