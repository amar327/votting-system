const chart = document.getElementById("chart");
const resultsMessage = document.getElementById("results-message");

function showResultsMessage(text, isError = false) {
  resultsMessage.textContent = text;
  resultsMessage.classList.toggle("error", isError);
}

function renderChart(results) {
  chart.innerHTML = "";
  const entries = Object.entries(results);

  if (entries.length === 0) {
    showResultsMessage("No results available yet.", true);
    return;
  }

  const maxVotes = Math.max(...entries.map(([, votes]) => votes), 1);

  entries.forEach(([candidate, votes]) => {
    const row = document.createElement("div");
    row.className = "chart-row";

    const label = document.createElement("div");
    label.className = "chart-label";
    label.textContent = `${candidate} (${votes})`;

    const barTrack = document.createElement("div");
    barTrack.className = "bar-track";

    const barFill = document.createElement("div");
    barFill.className = "bar-fill";
    barFill.style.width = `${(votes / maxVotes) * 100}%`;

    barTrack.appendChild(barFill);
    row.appendChild(label);
    row.appendChild(barTrack);
    chart.appendChild(row);
  });

  showResultsMessage("Results loaded successfully.");
}

async function loadResults() {
  const response = await fetch("/api/results");
  if (!response.ok) {
    showResultsMessage("Unable to load results.", true);
    return;
  }

  const data = await response.json();
  renderChart(data);
}

loadResults().catch(() => {
  showResultsMessage("Unable to load results.", true);
});
