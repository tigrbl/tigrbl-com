export function ContactView() {
  return (
    <section className="contact-page">
      <h1>Contact Us</h1>
      <p>Send the Tigrbl team a message.</p>
      <form action="/api/forms/contact" method="post" data-contact-form="" className="contact-form">
        <label>Full name<input name="name" required maxLength={160} autoComplete="name" /></label>
        <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email" /></label>
        <label>Message<textarea name="message" required maxLength={4000} rows={6}></textarea></label>
        <div hidden><input name="company" tabIndex={-1} autoComplete="off" /></div>
        <p role="alert"></p>
        <p role="status"></p>
        <button type="submit">Send message</button>
      </form>
      <noscript>JavaScript is required to send a message.</noscript>
    </section>
  );
}
