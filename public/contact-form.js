const pending = new WeakSet();
const attempts = new WeakMap();

document.addEventListener("submit", async (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || !form.matches("[data-contact-form]")) return;
  event.preventDefault();
  if (pending.has(form)) return;
  const button = form.querySelector('button[type="submit"]');
  const alert = form.querySelector('[role="alert"]');
  const status = form.querySelector('[role="status"]');
  const payload = Object.fromEntries(new FormData(form));
  const serialized = JSON.stringify(payload);
  pending.add(form);
  button.disabled = true;
  button.textContent = "Sending…";
  alert.textContent = "";
  status.textContent = "";

  try {
    const previous = attempts.get(form);
    const submission_id = previous?.serialized === serialized ? previous.id : crypto.randomUUID();
    attempts.set(form, { serialized, id: submission_id });
    const response = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, submission_id }),
    });
    if (response.status !== 202 || (await response.json()).ok !== true) throw new Error("Delivery unavailable");
    attempts.delete(form);
    form.reset();
    status.textContent = "Your message was received.";
  } catch {
    alert.textContent = "We couldn’t send your message. Your answers are still here. Please try again.";
  } finally {
    pending.delete(form);
    button.disabled = false;
    button.textContent = "Send message";
  }
});
