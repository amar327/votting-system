const resetBtn = document.getElementById("reset-btn");
const adminMessage = document.getElementById("admin-message");

function showAdminMessage(text, isError = false) {
  adminMessage.textContent = text;
  adminMessage.classList.toggle("error", isError);
}

async function resetVotes() {
  const confirmed = window.confirm("Are you sure you want to reset all votes?");
  if (!confirmed) {
    return;
  }

  const response = await fetch("/api/admin/reset", {
    method: "POST"
  });

  if (!response.ok) {
    const errorResponse = await response.json().catch(() => ({}));
    showAdminMessage(errorResponse.error || "Unable to reset votes.", true);
    return;
  }

  const result = await response.json();
  showAdminMessage(result.message || "Votes reset successfully.");
}

resetBtn.addEventListener("click", () => {
  resetVotes().catch(() => {
    showAdminMessage("Unable to reset votes.", true);
  });
});
