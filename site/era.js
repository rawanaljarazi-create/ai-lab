const marker = document.querySelector("[data-era]");
if (marker) {
  const here = marker.dataset.era;
  const versions = [
    ["v1", "/v1/", "v1 · PR 4"],
    ["v2", "/v2/", "v2 · PR 44"],
    ["v3", "/", "v3 · now"],
  ];
  const label = document.createElement("label");
  label.className = "era";
  const name = document.createElement("span");
  name.textContent = "Version";
  const select = document.createElement("select");
  select.setAttribute("aria-label", "Site version");
  for (const [id, href, title] of versions) {
    const option = document.createElement("option");
    option.value = href;
    option.textContent = title;
    option.selected = id === here;
    select.append(option);
  }
  select.addEventListener("change", () => {
    location.href = select.value;
  });
  label.append(name, select);
  marker.replaceWith(label);
}
