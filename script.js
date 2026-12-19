// 1. القائمة المتجاوبة
const menu = document.getElementById("menuToggle");
const nav = document.getElementById("mainNav");
menu.addEventListener("click", () => {
  menu.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
});

// 2. البحث والفلترة في الصفحة الرئيسية
const search = document.getElementById("search");
if (search) {
  let genre = "all";
  const chips = document.querySelectorAll("[data-filter]");
  const cards = document.querySelectorAll(".movie");
  function filterMovies() {
    const text = search.value.trim().toLowerCase();
    let count = 0;
    cards.forEach(card => {
      const match = (genre === "all" || card.dataset.genre === genre)
        && card.dataset.title.toLowerCase().includes(text);
      card.hidden = !match;
      if (match) count++;
    });
    document.getElementById("noMovies").hidden = count !== 0;
  }
  search.addEventListener("input", filterMovies);
  chips.forEach(chip => chip.addEventListener("click", () => {
    genre = chip.dataset.filter;
    chips.forEach(c => {
      c.classList.toggle("active", c === chip);
      c.setAttribute("aria-pressed", String(c === chip));
    });
    filterMovies();
  }));
}

// 3. نظام الحجز: بيانات افتراضية لكل فيلم
const booking = document.getElementById("bookingForm");
if (booking) {
  const movies = {
    eclipse: { title: "خسوف المدار", price: 45 },
    dunes: { title: "سرّ الرمال", price: 40 },
    midnight: { title: "منتصف الليل", price: 50 }
  };
  const $ = id => document.getElementById(id);
  const movie = $("movie"), format = $("format"), day = $("day"), time = $("showtime");
  const seatMap = $("seatMap"), selected = new Set();
  const snack = $("snack"), snackQty = $("snackQty"), promo = $("promo");
  const money = n => n.toLocaleString("en-US", {maximumFractionDigits:2}) + " د.إ";
  const chosen = new URLSearchParams(location.search).get("movie");
  if (Object.hasOwn(movies, chosen)) movie.value = chosen;

  // إنشاء 40 مقعدًا، آخر صف VIP، وبعض المقاعد محجوزة افتراضيًا.
  function renderSeats() {
    selected.clear();
    seatMap.replaceChildren();
    const seed = Object.keys(movies).indexOf(movie.value) + Number(day.value) + time.selectedIndex;
    for (let row = 0; row < 5; row++) {
      for (let col = 1; col <= 8; col++) {
        const id = String.fromCharCode(65 + row) + col;
        const seat = document.createElement("button");
        seat.type = "button";
        seat.className = row === 4 ? "seat vip" : "seat";
        seat.textContent = id;
        seat.disabled = (row * 8 + col + seed) % 9 === 0;
        seat.setAttribute("aria-pressed", "false");
        seat.setAttribute("aria-label", "مقعد " + id + (row === 4 ? " VIP" : "") + (seat.disabled ? " محجوز" : ""));
        seat.addEventListener("click", () => {
          if (selected.has(id)) selected.delete(id);
          else if (selected.size < 6) selected.add(id);
          else { $("seatMessage").textContent = "الحد الأقصى 6 مقاعد."; return; }
          const picked = selected.has(id);
          seat.classList.toggle("picked", picked);
          seat.setAttribute("aria-pressed", String(picked));
          $("seatMessage").textContent = "عدد المقاعد المختارة: " + selected.size;
          updateTotal();
        });
        seatMap.append(seat);
      }
    }
    $("seatMessage").textContent = "اختر مقعدًا واحدًا على الأقل.";
    updateTotal();
  }

  // الإجمالي يتغير عند تغيير الخيار أو المقعد أو الوجبة.
  function updateTotal() {
    const data = movies[movie.value];
    const vipCount = [...selected].filter(s => s.startsWith("E")).length;
    const ticketCost = (data.price + Number(format.value)) * selected.size + vipCount * 20;
    const qty = Math.max(0, Math.min(6, Math.trunc(Number(snackQty.value)) || 0));
    const snackCost = Number(snack.value) * qty;
    const subtotal = ticketCost + snackCost;
    const code = promo.value.trim().toUpperCase();
    const discount = code === "FRAME10" ? subtotal * 0.10 : 0;
    const total = subtotal - discount;
    $("movieTitle").textContent = data.title;
    $("showLabel").textContent = "اليوم " + day.value + " · " + time.value;
    $("unit").textContent = money(data.price);
    $("selectedSeats").textContent = [...selected].sort().join("، ") || "—";
    $("ticketCost").textContent = money(ticketCost);
    $("snackCost").textContent = money(snackCost);
    $("discount").textContent = money(discount);
    $("total").textContent = money(total);
    $("promoStatus").textContent = code ? code === "FRAME10" ? "تم تفعيل خصم 10% التجريبي." : "رمز الخصم غير صحيح." : "";
    $("receipt").hidden = true;
    return total;
  }
  [movie, format, day, time].forEach(el => el.addEventListener("change", renderSeats));
  snack.addEventListener("change", () => {
    if (snack.value === "0") snackQty.value = 0;
    else if (Number(snackQty.value) === 0) snackQty.value = 1;
    updateTotal();
  });
  snackQty.addEventListener("input", updateTotal);
  promo.addEventListener("input", updateTotal);
  renderSeats();

  booking.addEventListener("submit", event => {
    event.preventDefault();
    if (!booking.checkValidity()) return;
    if (!selected.size) {
      $("seatMessage").textContent = "يرجى اختيار مقعد قبل إنشاء القسيمة.";
      seatMap.querySelector("button:not(:disabled)").focus();
      return;
    }
    const name = $("customer").value.trim();
    if (!name) { $("customer").focus(); return; }
    const total = updateTotal();
    const reference = "DEMO-" + Date.now().toString(36).slice(-6).toUpperCase();
    $("receiptDetails").textContent = [
      reference, name, movies[movie.value].title,
      "اليوم " + day.value + " | " + time.value + " | " + (format.value === "15" ? "Premium" : "Standard"),
      "المقاعد: " + [...selected].sort().join("، "),
      "الإجمالي: " + money(total), "قسيمة تعليمية فقط — لا يوجد حجز فعلي."
    ].join("\n");
    $("receipt").hidden = false;
    $("receipt").scrollIntoView({behavior:"smooth",block:"nearest"});
  });
  $("printReceipt").addEventListener("click", () => {
    document.body.classList.add("print-receipt");
    window.print();
    document.body.classList.remove("print-receipt");
  });
}

// 4. نموذج التواصل: التحقق دون إرسال إلى خادم.
const contact = document.getElementById("contactForm");
if (contact) contact.addEventListener("submit", event => {
  event.preventDefault();
  if (contact.checkValidity()) document.getElementById("contactStatus").textContent =
    "تم التحقق من النموذج بنجاح. لا تُرسل الرسالة فعليًا.";
});
