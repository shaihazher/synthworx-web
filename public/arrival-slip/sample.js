(() => {
  const receiptModule = import("./record.js");
  const sample = {
    client: "Marrow & Pine Studio",
    formUrl: "https://marrow-pine.example/enquiries",
    destination: "Sales / New enquiries",
    reference: "AS-54DA39F0C2",
    pageResult: "confirmed",
    pageNote: "Thank you. The studio will reply within two working days.",
    filed: "2026-11-18T10:16:00Z",
    pageAt: "2026-11-18T10:13:00Z",
    deliveryAt: "2026-11-18T10:15:00Z",
  };
  const outcomes = {
    arrived: {
      deliveryResult: "matched",
      deliveryNote: "New enquiry · QA test AS-54DA39F0C2",
      next: "Repeat at the December care review.",
    },
    missing: {
      deliveryResult: "missing",
      deliveryNote:
        "Searched New enquiries and Spam for the reference ten minutes after submission. No entry found.",
      next: "Check the form notification route and repeat after the fix.",
    },
    unavailable: {
      deliveryResult: "unavailable",
      deliveryNote:
        "The client owns the receiving inbox. Access was unavailable during the check.",
      next: "Ask the inbox owner to find the reference and confirm the destination.",
    },
  };
  let render;
  document.addEventListener("click", (event) => {
    const choice = event.target.closest?.(".seg button[data-case]");
    if (!choice) return;
    for (const button of choice.parentElement.querySelectorAll("[data-case]"))
      button.setAttribute("aria-pressed", String(button === choice));
    render?.();
  });
  document.addEventListener(
    "DOMContentLoaded",
    async () => {
      const { receipt } = await receiptModule;
      const output = document.getElementById("sample");
      render = () => {
        const choice = document.querySelector('.seg [aria-pressed="true"]')
          .dataset.case;
        output.innerHTML = receipt(
          { ...sample, ...outcomes[choice] },
          "",
          true,
        );
      };
      render();
      const printButton = document.getElementById("print");
      printButton.onclick = () => print();
      printButton.disabled = false;
    },
    { once: true },
  );
})();
