// The contact form's behaviour, for either theme: optional PGP encryption in
// the browser (openpgp.js, loaded on demand with SRI), the hCaptcha the form
// service requires, and sending to the form's action (Web3Forms, with its
// hidden access_key, subject, from_name and botcheck fields in the form).
// Progress and results go to `status` as text, with data-state="ok" or
// "error" on it. `encrypt` (the checkbox) and `captcha` (the .h-captcha
// element) are optional; captchaTheme is "light", "dark" or "auto".

const HCAPTCHA_SRC = "https://js.hcaptcha.com/1/api.js?recaptchacompat=off";

function addScript(src, integrity) {
  const s = document.createElement("script");
  s.src = src;
  if (integrity) {
    s.integrity = integrity;
    s.crossOrigin = "anonymous";
  }
  document.head.append(s);
  return s;
}

export function initContactForm({
  form,
  status,
  submit,
  encrypt,
  captcha,
  openpgpSrc,
  openpgpSri,
  publicKey,
  captchaTheme = "auto",
}) {
  let openpgp = null;

  function say(text, state) {
    status.textContent = text;
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  }

  function loadOpenPGP() {
    if (window.openpgp) return Promise.resolve(window.openpgp);
    openpgp ??= new Promise((resolve, reject) => {
      const s = addScript(openpgpSrc, openpgpSri);
      s.onload = () => (window.openpgp ? resolve(window.openpgp) : reject(new Error("openpgp unavailable")));
      s.onerror = () => reject(new Error("failed to load openpgp"));
    }).catch((err) => {
      // forget the failure, so "try again" loads it again
      openpgp = null;
      throw err;
    });
    return openpgp;
  }

  async function encryptText(text) {
    const pgp = await loadOpenPGP();
    const key = await pgp.readKey({ armoredKey: publicKey });
    const message = await pgp.createMessage({ text });
    return pgp.encrypt({ message, encryptionKeys: key });
  }

  async function send(data) {
    say("sending…");
    submit.disabled = true;
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(20000),
      });
      const json = await res.json();
      if (json.success) {
        say("Message sent. I'll get back to you soon.", "ok");
        form.reset();
      } else {
        // Web3Forms says why it refused (a bad key, a blocked domain, spam);
        // show that rather than a shrug, so a failure can be fixed
        const why = typeof json.message === "string" && json.message ? ` (${json.message})` : "";
        say(`The form service refused the message${why}. You can reach me on GitHub instead.`, "error");
        console.warn("web3forms refused the message:", res.status, json.message);
      }
    } catch {
      say("Couldn't reach the form service. Check your connection and try again, or reach me on GitHub.", "error");
    } finally {
      submit.disabled = false;
      // a captcha token works once, so a retry needs a fresh one
      if (data["h-captcha-response"]) window.hcaptcha.reset();
    }
  }

  if (captcha) {
    const dark = captchaTheme === "dark" || (captchaTheme === "auto" && matchMedia("(prefers-color-scheme: dark)").matches);
    captcha.dataset.theme = dark ? "dark" : "light";
    // loaded only now: the widget reads data-theme once, when it renders
    addScript(HCAPTCHA_SRC);
  }

  // warm it up as soon as the sender opts in, so submit is instant; a
  // failure here shows up again when the message is sent
  encrypt?.addEventListener("change", () => {
    if (encrypt.checked) loadOpenPGP().catch(() => {});
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    // honeypot tripped: drop it, pretend success
    if (data.botcheck) {
      say("Message sent. Thanks!", "ok");
      form.reset();
      return;
    }
    // the form requires the captcha; without a token Web3Forms refuses it
    if (captcha && !data["h-captcha-response"]) {
      say("tick the captcha first, then send.", "error");
      return;
    }
    // optional end-to-end encryption. If it fails, send nothing.
    if (encrypt?.checked && publicKey) {
      say("encrypting…");
      try {
        data.message = await encryptText(String(data.message || ""));
        data.subject = `[PGP encrypted] ${data.subject}`;
      } catch (err) {
        console.warn("couldn't encrypt the message:", err);
        say("Couldn't encrypt the message, so nothing was sent. Try again, or uncheck encryption.", "error");
        return;
      }
    }
    await send(data);
  });
}
