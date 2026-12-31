// keyboard.js: what the Esc key does, and closing the results dropdown.
// Enter needs no code here: it submits the form, which app.js handles.

const openDropdown = () => document.querySelector("#message details[open]");

export function setUpKeyboard(input) {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || event.isComposing) return;

    const dropdown = openDropdown();
    if (dropdown) {
      dropdown.open = false;
      if (dropdown.contains(document.activeElement)) dropdown.querySelector("summary").focus();
    } else if (document.activeElement === input && input.value) {
      event.preventDefault(); // some browsers clear the box themselves, so do it only once
      input.value = "";
      input.dispatchEvent(new Event("input")); // tells app.js that the text changed
    }
  });

  document.addEventListener("click", (event) => {
    const dropdown = openDropdown();
    if (dropdown && !dropdown.contains(event.target)) dropdown.open = false;
  });
}
