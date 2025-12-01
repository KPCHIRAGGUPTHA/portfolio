// Animate troop (skill) bars when page loads
window.addEventListener("load", () => {
  const bars = document.querySelectorAll(".skill-bar-fill");
  bars.forEach((bar) => {
    const target = bar.getAttribute("data-fill");
    bar.style.width = target + "%";
  });
});
