const candidateList = document.getElementById("candidate-list");
const message = document.getElementById("message");
const usernameInput = document.getElementById("username");

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

async function loadCandidates() {
  const response = await fetch("/api/candidates");
  if (!response.ok) {
    showMessage("Unable to load candidates.", true);
    return;
  }

  const candidates = await response.json();
  candidateList.innerHTML = "";

  candidates.forEach((candidate) => {
    const row = document.createElement("div");
    row.className = "candidate-row";

    const name = document.createElement("span");
    name.textContent = candidate;

    const voteBtn = document.createElement("button");
    voteBtn.type = "button";
    voteBtn.textContent = `Vote ${candidate}`;
    voteBtn.addEventListener("click", () => castVote(candidate));

    row.appendChild(name);
    row.appendChild(voteBtn);
    candidateList.appendChild(row);
  });
}

async function castVote(option) {
  const username = usernameInput.value.trim();
  if (!username) {
    showMessage("Please enter a username before voting.", true);
    return;
  }

  const response = await fetch("/api/vote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, option })
  });

  if (!response.ok) {
    const errorResponse = await response.json().catch(() => ({}));
    showMessage(errorResponse.error || "Failed to submit vote.", true);
    return;
  }

  showMessage(`Vote submitted for ${option}.`);
}

loadCandidates().catch(() => {
  showMessage("Unable to load candidates.", true);
});
