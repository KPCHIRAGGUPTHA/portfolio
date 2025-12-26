// ===============================
// 1) Animate troop (skill) bars
// ===============================
window.addEventListener("load", () => {
  const bars = document.querySelectorAll(".skill-bar-fill");
  bars.forEach((bar) => {
    const target = bar.getAttribute("data-fill");
    bar.style.width = target + "%";
  });
});

// =========================================
// 2) Smooth fade transitions between pages
// =========================================
const navLinks = document.querySelectorAll("nav a");
navLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    const fadeContainer = document.getElementById("fade-container");
    if (fadeContainer) {
      e.preventDefault();
      fadeContainer.classList.add("fade-out");
      setTimeout(() => {
        window.location = link.href;
      }, 350);
    }
  });
});

// =========================================
// 3) Direct Message -> Gmail using EmailJS
//    (runs only on contact page)
// =========================================
window.addEventListener("load", () => {
  const form = document.getElementById("contactForm");
  const statusMsg = document.getElementById("statusMsg");

  // If there's no contact form on this page, do nothing
  if (!form || !statusMsg) return;

  // EmailJS must be loaded via CDN in contact.html
  if (!window.emailjs) {
    console.error("EmailJS library not loaded");
    statusMsg.textContent = "Message failed ❌ (EmailJS not loaded)";
    statusMsg.style.color = "#b91c1c";
    return;
  }

  // Init EmailJS with your PUBLIC KEY
  emailjs.init("CUXtaQox1SIJw0-1x");

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = document.getElementById("dm_name").value;
    const email = document.getElementById("dm_email").value;
    const message = document.getElementById("dm_message").value;

    statusMsg.textContent = "Sending...";
    statusMsg.style.color = "#6b7280";

    emailjs
      .send("service_fv94rge", "template_wxj3wv8", {
        name: name,
        email: email,
        from_name: name,
        from_email: email,
        message: message,
        title: "Portfolio Contact",
        time: new Date().toLocaleString(),
      })
      .then(() => {
        statusMsg.textContent = "Message sent successfully 🎉";
        statusMsg.style.color = "#16a34a";
        form.reset();
      })
      .catch((err) => {
        console.error("EmailJS error:", err);
        statusMsg.textContent =
          "Message failed ❌ (" + (err?.text || "Check EmailJS IDs / template") + ")";
        statusMsg.style.color = "#b91c1c";
      });
  });
});

// =========================================
// 4) MOBILE HAMBURGER (SANDWICH) MENU
// =========================================
document.addEventListener("DOMContentLoaded", () => {
  const hamburgerBtn = document.getElementById("hamburgerBtn");
  const mobileMenu = document.getElementById("mobileMenu");

  if (!hamburgerBtn || !mobileMenu) return;

  hamburgerBtn.addEventListener("click", () => {
    hamburgerBtn.classList.toggle("active");
    mobileMenu.classList.toggle("show");
  });

  // Close menu when a link is clicked (mobile UX)
  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      hamburgerBtn.classList.remove("active");
      mobileMenu.classList.remove("show");
    });
  });
});
