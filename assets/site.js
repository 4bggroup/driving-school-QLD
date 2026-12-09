"use strict";

const config = window.OPENLANE_CONFIG;
const findForm = document.querySelector("#find-form");
const suburbInput = document.querySelector("#suburb");
const findTransmission = document.querySelector("#find-transmission");
const pricesSection = document.querySelector("#lessons");
const lessonMatch = document.querySelector("#lesson-match");
const pricingStatus = document.querySelector("#pricing-status");
const suburbLinks = document.querySelector("#suburb-links");
const regionTitle = document.querySelector("#region-title");
const priceFields = [...document.querySelectorAll("[data-price]")];
const priceRadios = [...document.querySelectorAll("[name='prices-transmission']")];
const dialogue = document.querySelector("#enquiry");
const enquiryForm = document.querySelector("#enquiry-form");
const enquiryTitle = document.querySelector("#enquiry-title");
const enquiryFields = document.querySelector("#enquiry-fields");
const enquiryResult = document.querySelector("#enquiry-result");
const enquirySuburb = document.querySelector("#enquiry-suburb");
const enquiryTransmission = document.querySelector("#enquiry-transmission");
const enquirySelection = document.querySelector("#enquiry-selection");
const enquirySubmit = document.querySelector("#submit-enquiry");
const resultTitle = document.querySelector("#result-title");
const formError = document.querySelector("#form-error");
const downloadButton = document.querySelector("#download-enquiry");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#site-nav");

const lessonNames = {
  single: "Single lesson",
  gift: "Gift lesson enquiry",
  five: "5-lesson pack",
  ten: "10-lesson pack",
  mock: "Mock driving test",
  "test-day": "Test-day support"
};
const transmissionNames = { automatic: "Automatic", manual: "Manual" };
const prices = new Intl.NumberFormat("en-AU", {
  style: "currency",
  currency: "AUD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});
const regions = Object.values(config.regions);
const previewMode = !config.enquiryEndpoint;
let selectedTransmission = "automatic";
let selectedLesson = "single";
let sending = false;
let previewText = "";

function cleanSuburb(value) {
  return value.trim().replace(/\s+/g, " ");
}

function renderRegion(key) {
  const region = config.regions[key];
  regionTitle.textContent = `${region.name} pick-up suburbs`;
  suburbLinks.replaceChildren(...region.suburbs.map(suburb => {
    const link = document.createElement("a");
    link.href = "#find";
    link.dataset.suburb = suburb;
    link.textContent = suburb;
    return link;
  }));
}

function renderPrices(transmission) {
  selectedTransmission = transmission;
  for (const radio of priceRadios) {
    radio.checked = radio.value === transmission;
  }
  for (const field of priceFields) {
    const amount = prices.format(config.prices[transmission][field.dataset.price]);
    if (field.textContent !== amount) {
      field.textContent = amount;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        field.animate([{ opacity: .45, translate: "0 5px" }, { opacity: 1, translate: "0 0" }], { duration: 250 });
      }
    }
  }
}

function showEnquirySelection() {
  const transmission = enquiryTransmission.value;
  const amount = config.prices[transmission][selectedLesson];
  const description = `${lessonNames[selectedLesson]} · ${transmissionNames[transmission]}`;
  enquirySelection.textContent = amount === undefined ? description : `${description} · ${prices.format(amount)}`;
}

function openEnquiry(lesson) {
  selectedLesson = lesson;
  enquiryForm.reset();
  enquirySuburb.value = cleanSuburb(suburbInput.value);
  enquiryTransmission.value = findTransmission.value || selectedTransmission;
  enquiryFields.hidden = false;
  enquiryResult.hidden = true;
  formError.hidden = true;
  previewText = "";
  dialogue.setAttribute("aria-labelledby", "enquiry-title");
  enquiryTitle.textContent = {
    mock: "Request test preparation",
    "test-day": "Request test preparation",
    gift: "Enquire about a gift lesson"
  }[lesson] || "Request a lesson";
  showEnquirySelection();
  dialogue.showModal();
  enquiryTitle.focus();
}

function showResult(title, message) {
  enquiryFields.hidden = true;
  enquiryResult.hidden = false;
  downloadButton.hidden = !previewMode;
  dialogue.setAttribute("aria-labelledby", "result-title");
  resultTitle.textContent = title;
  document.querySelector("#result-message").textContent = message;
  resultTitle.focus();
}

function showFormError(message, field) {
  formError.textContent = message;
  formError.hidden = false;
  if (field) field.focus();
}

function setNavigation(open) {
  navigation.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  menuToggle.querySelector("use").setAttribute("href", open ? "#icon-close" : "#icon-menu");
}

const suburbOptions = document.querySelector("#suburbs");
const allSuburbs = regions.flatMap(region => region.suburbs).sort((a, b) => a.localeCompare(b, "en-AU"));
suburbOptions.append(...allSuburbs.map(suburb => {
  const option = document.createElement("option");
  option.value = suburb;
  return option;
}));
const initialRegion = document.querySelector("[name='region']:checked").value;
renderRegion(initialRegion);
renderPrices(selectedTransmission);
document.querySelector("[data-starting-price]").textContent = prices.format(config.prices.automatic.single);

for (const radio of document.querySelectorAll("[name='region']")) {
  radio.addEventListener("change", () => renderRegion(radio.value));
}

for (const radio of priceRadios) {
  radio.addEventListener("change", () => {
    renderPrices(radio.value);
    findTransmission.value = radio.value;
    pricingStatus.textContent = `Showing ${transmissionNames[radio.value].toLowerCase()} lesson prices.`;
  });
}

suburbInput.addEventListener("input", () => suburbInput.setCustomValidity(""));
findForm.addEventListener("submit", event => {
  event.preventDefault();
  const suburb = cleanSuburb(suburbInput.value);
  if (!suburb) {
    suburbInput.setCustomValidity("Enter a pick-up suburb.");
    suburbInput.reportValidity();
    return;
  }

  const region = regions.find(item => item.suburbs.some(name => name.toLowerCase() === suburb.toLowerCase()));
  const canonicalSuburb = region?.suburbs.find(name => name.toLowerCase() === suburb.toLowerCase()) || suburb;
  suburbInput.value = canonicalSuburb;
  renderPrices(findTransmission.value);
  lessonMatch.textContent = region
    ? `Pick-up suburb selected: ${canonicalSuburb} (${region.name}). Choose a lesson below to enquire.`
    : `${canonicalSuburb} is outside the listed pick-up suburbs. Choose a lesson below to enquire about availability.`;
  lessonMatch.hidden = false;
  const heading = pricesSection.querySelector("h2");
  heading.setAttribute("tabindex", "-1");
  heading.focus({ preventScroll: true });
  location.hash = pricesSection.id;
  pricesSection.scrollIntoView({ behavior: "instant" });
});

suburbLinks.addEventListener("click", event => {
  const link = event.target.closest("[data-suburb]");
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  suburbInput.value = link.dataset.suburb;
  suburbInput.setCustomValidity("");
  document.querySelector("#finder-status").textContent = `${link.dataset.suburb} selected. Choose a transmission to see lesson options.`;
  findTransmission.focus({ preventScroll: true });
});

for (const link of document.querySelectorAll("[data-book]")) {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openEnquiry(link.dataset.book);
  });
}

enquiryTransmission.addEventListener("change", showEnquirySelection);

enquiryForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (sending) return;
  formError.hidden = true;

  const request = Object.fromEntries(new FormData(enquiryForm));
  request.name = request.name.trim();
  request.suburb = cleanSuburb(request.suburb);
  request.phone = request.phone.trim();
  request.email = request.email.trim();
  request.notes = request.notes.trim();
  request.lesson = selectedLesson;
  if (!request.suburb || !request.name) {
    showFormError("Enter your name and pick-up suburb.", !request.suburb ? enquirySuburb : enquiryForm.elements.namedItem("name"));
    return;
  }
  const digitCount = request.phone.replace(/\D/g, "").length;
  if (!/^\+?[\d ().-]+$/.test(request.phone) || digitCount < 8 || digitCount > 15) {
    showFormError("Enter a valid contact number.", enquiryForm.elements.namedItem("phone"));
    return;
  }

  if (previewMode) {
    previewText = [
      "Openlane Driving School — Preview enquiry",
      `Lesson: ${lessonNames[request.lesson]}`,
      `Transmission: ${transmissionNames[request.transmission]}`,
      `Pick-up suburb: ${request.suburb}`,
      `Name: ${request.name}`,
      `Mobile: ${request.phone}`,
      `Email: ${request.email}`,
      `Notes: ${request.notes || "None"}`
    ].join("\n");
    showResult("Your preview is ready", "You can download a copy of your sample enquiry. Requests stay in this browser in preview mode.");
    return;
  }

  sending = true;
  enquirySubmit.disabled = true;
  enquirySubmit.textContent = "Sending…";
  dialogue.querySelector(".dialog-close").disabled = true;

  try {
    const response = await fetch(config.enquiryEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(12000)
    });
    if (!response.ok || (await response.json())?.ok !== true) throw new Error("Enquiry not accepted");
    enquiryForm.reset();
    showResult("Enquiry received", "Your lesson request has been received. The school will contact you to confirm availability and next steps.");
  } catch {
    showFormError("We couldn’t confirm receipt of your enquiry. Please try again.");
  } finally {
    sending = false;
    enquirySubmit.disabled = false;
    enquirySubmit.textContent = "Send lesson enquiry";
    dialogue.querySelector(".dialog-close").disabled = false;
  }
});

dialogue.querySelector(".dialog-close").addEventListener("click", () => dialogue.close());
document.querySelector("#finish-enquiry").addEventListener("click", () => dialogue.close());
dialogue.addEventListener("cancel", event => {
  if (sending) event.preventDefault();
});
dialogue.addEventListener("close", () => {
  previewText = "";
  enquiryForm.reset();
});
downloadButton.addEventListener("click", () => {
  if (!previewText) return;
  const url = URL.createObjectURL(new Blob([previewText], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "Openlane-Preview-Enquiry.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

menuToggle.classList.add("nav-enabled");
menuToggle.addEventListener("click", () => setNavigation(menuToggle.getAttribute("aria-expanded") !== "true"));
navigation.addEventListener("click", event => {
  if (event.target.closest("a")) setNavigation(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    setNavigation(false);
    menuToggle.focus();
  }
});

document.querySelector("#year").textContent = new Date().getFullYear();
if (!previewMode) {
  for (const note of document.querySelectorAll("[data-preview]")) note.hidden = true;
  for (const note of document.querySelectorAll("[data-live]")) note.hidden = false;
  enquirySubmit.textContent = "Send lesson enquiry";
}
