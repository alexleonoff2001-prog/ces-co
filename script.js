(function () {
  const config = window.CESCO_CONFIG || {};
  const whatsappNumber = config.whatsappNumber || "573103505023";
  const message = encodeURIComponent("Hola, estoy interesado en recibir información sobre tractores Belarus.");
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${message}`;

  document.querySelectorAll("[data-whatsapp]").forEach((link) => {
    link.setAttribute("href", whatsappUrl);
    link.setAttribute("target", "_blank");
    link.setAttribute("rel", "noopener");
  });

  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".mobile-toggle");
  if (toggle && header) {
    toggle.addEventListener("click", () => header.classList.toggle("is-open"));
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  document.body.appendChild(toast);

  function showToast(text) {
    toast.textContent = text;
    toast.classList.add("is-visible");
    window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
  }

  function track(eventName, payload) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: eventName, ...payload });
    if (typeof window.gtag === "function") window.gtag("event", eventName, payload || {});
    if (typeof window.fbq === "function") window.fbq("trackCustom", eventName, payload || {});

    if (config.conversionsApiEndpoint) {
      fetch(config.conversionsApiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventName, payload, source: "cesco-website" })
      }).catch(() => {});
    }
  }

  document.querySelectorAll("form[data-lead-form]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = Object.fromEntries(new FormData(form).entries());
      track("lead_submit", {
        form_id: form.getAttribute("data-lead-form"),
        country: formData.pais || formData.country || "",
        interest: formData.equipo || formData.interes || ""
      });
      showToast("Gracias. Un asesor de CES CO revisará tu solicitud y te contactará por WhatsApp.");
      form.reset();
    });
  });

  document.querySelectorAll("[data-track]").forEach((element) => {
    element.addEventListener("click", () => {
      track(element.getAttribute("data-track"), {
        label: element.textContent.trim(),
        path: window.location.pathname
      });
    });
  });

  const roiForm = document.querySelector("[data-roi-form]");
  if (roiForm) {
    const sizeInput = roiForm.querySelector("[name='hectareas']");
    const cropInput = roiForm.querySelector("[name='cultivo']");
    const costInput = roiForm.querySelector("[name='costos']");
    const savingsEl = document.querySelector("[data-savings]");
    const currentEl = document.querySelector("[data-current-cost]");
    const belarusEl = document.querySelector("[data-belarus-cost]");
    const currentBar = document.querySelector("[data-current-bar]");
    const belarusBar = document.querySelector("[data-belarus-bar]");

    const cropFactor = {
      cafe: 0.23,
      cana: 0.28,
      ganaderia: 0.2,
      general: 0.24
    };

    function formatCurrency(value) {
      return new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0
      }).format(value);
    }

    function calculate() {
      const hectares = Math.max(Number(sizeInput.value || 0), 1);
      const monthlyCost = Math.max(Number(costInput.value || 0), 1);
      const factor = cropFactor[cropInput.value] || 0.24;
      const annualCurrent = monthlyCost * 12;
      const annualBelarus = Math.max(annualCurrent * (1 - factor) - hectares * 8, annualCurrent * 0.58);
      const savings = Math.max(annualCurrent - annualBelarus, 0);
      const belarusPct = Math.max(Math.round((annualBelarus / annualCurrent) * 100), 30);

      savingsEl.textContent = formatCurrency(savings);
      currentEl.textContent = formatCurrency(annualCurrent);
      belarusEl.textContent = formatCurrency(annualBelarus);
      currentBar.style.setProperty("--fill", "100%");
      belarusBar.style.setProperty("--fill", `${belarusPct}%`);
      track("roi_calculate", { hectares, crop: cropInput.value, savings });
    }

    roiForm.addEventListener("input", calculate);
    roiForm.addEventListener("submit", (event) => {
      event.preventDefault();
      calculate();
      showToast("Cálculo actualizado. Solicita una cotización para validar el ahorro con un asesor.");
    });
    calculate();
  }

  if (config.gtmId) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
  }
})();
