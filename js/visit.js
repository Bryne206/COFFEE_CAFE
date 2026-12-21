/* Visit page: hours, map, table booking and messages. */
(function () {
  const V = window.VICANN;
  const { $, esc } = V;
  const { address, mapQuery, maxGuests, hours } = V.config;
  const now = V.now();

  $("#hours").innerHTML = Object.keys(hours).map((day) => {
    const time = V.hoursOn(day);
    return `<tr${day === now.day ? ' class="today"' : ""}><th scope="row">${V.cap(day)}${day === now.day ? " (today)" : ""}</th>
      <td>${time ? V.timeName(time[0]) + " to " + V.timeName(time[1]) : "Closed"}</td></tr>`;
  }).join("");

  $("#address").innerHTML = address.map(esc).join("<br>");
  const place = encodeURIComponent(mapQuery);
  $("#directions").href = "https://www.google.com/maps/search/?api=1&query=" + place;
  /* The map comes from Google, so it loads only when asked for. */
  $("#show-map").addEventListener("click", () => {
    const map = $(".map");
    $("img", map).outerHTML = `<iframe title="Map of the area around VicAnn Cafe" src="https://www.google.com/maps?q=${place}&output=embed" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
    map.classList.add("open");
    $("#show-map").hidden = true;
    $("#directions").focus({ preventScroll: true });
  });

  /* ---------- Booking ---------- */
  const form = $("#booking"), date = form.elements.date, time = form.elements.time;
  const NOTICE = 60;
  $("#guests").innerHTML = Array.from({ length: maxGuests }, (_, i) => `<option value="${i + 1}"${i === 1 ? " selected" : ""}>${i + 1}</option>`).join("");
  date.min = now.date;
  date.max = V.addDays(now.date, 60);

  function firstDate() {
    for (let i = 0; i <= 7; i++) {
      const day = V.addDays(now.date, i);
      if (V.slots(day, NOTICE).length) return day;
    }
    return now.date;
  }
  function drawTimes() {
    const inRange = date.value >= date.min && date.value <= date.max;
    const times = inRange ? V.slots(date.value, NOTICE).filter((t) => t % 30 === 0) : [];
    const chosen = time.value;
    time.innerHTML = times.map((t) => `<option value="${t}">${V.timeName(t)}</option>`).join("");
    if (times.includes(Number(chosen))) time.value = chosen;
    time.disabled = !times.length;
    const problem = !date.value ? "Choose a date."
      : !inRange ? "Choose a date in the next 60 days."
      : times.length ? "" : V.hoursOn(V.dayOf(date.value)) ? "No times left that day. Try the next one." : "We are closed on " + V.cap(V.dayOf(date.value)) + "s. Choose another day.";
    date.setCustomValidity(problem);
    $("#date-problem").textContent = problem;
  }
  const reset = () => { if (!date.value) date.value = firstDate(); drawTimes(); };
  form.addEventListener("change", reset);
  reset();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    V.sendRequest(form, {
      title: "Table requested",
      text: ["Table request for VicAnn Cafe",
        "Name: " + data.get("name").trim(),
        "Date: " + V.dateName(data.get("date")),
        "Time: " + V.timeName(Number(data.get("time"))),
        "Guests: " + data.get("guests"),
        data.get("note").trim() && "Note: " + data.get("note").trim()].filter(Boolean).join("\n")
    });
  });

  /* ---------- Message ---------- */
  const message = $("#message");
  message.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(message);
    V.sendRequest(message, {
      title: "Message ready",
      text: `Message for VicAnn Cafe\nFrom: ${data.get("name").trim()}\n${data.get("text").trim()}`
    });
  });
})();
