const express = require("express");
const fs = require("fs/promises");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

const dataDir = path.join(__dirname, "data");
const dataFile = path.join(dataDir, "votes.json");
const defaultData = {
  candidates: ["OptionA", "OptionB"],
  votes: {
    OptionA: 0,
    OptionB: 0
  },
  voters: {}
};

function normalizeData(data) {
  if (!data || typeof data !== "object") {
    return defaultData;
  }

  if (Array.isArray(data.candidates) && data.votes && data.voters) {
    return data;
  }

  // Backward compatibility: convert old shape { OptionA: 0, OptionB: 0 }.
  const candidates = Object.keys(data);
  if (candidates.length > 0 && candidates.every((key) => typeof data[key] === "number")) {
    return {
      candidates,
      votes: data,
      voters: {}
    };
  }

  return defaultData;
}

function buildResetData(data) {
  const candidates = Array.isArray(data.candidates) && data.candidates.length > 0
    ? data.candidates
    : defaultData.candidates;

  const votes = candidates.reduce((acc, candidate) => {
    acc[candidate] = 0;
    return acc;
  }, {});

  return {
    candidates,
    votes,
    voters: {}
  };
}

async function ensureDataFile() {
  try {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.access(dataFile);
    const existing = await readData();
    const normalized = normalizeData(existing);
    await writeData(normalized);
  } catch {
    await writeData(defaultData);
  }
}

async function readData() {
  const raw = await fs.readFile(dataFile, "utf8");
  return JSON.parse(raw);
}

async function writeData(data) {
  await fs.writeFile(dataFile, JSON.stringify(data, null, 2));
}

function unauthorized(res) {
  res.set("WWW-Authenticate", 'Basic realm="Admin Area"');
  return res.status(401).send("Authentication required.");
}

function basicAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Basic ")) {
    return unauthorized(res);
  }

  let decoded;
  try {
    decoded = Buffer.from(authHeader.split(" ")[1], "base64").toString("utf8");
  } catch {
    return unauthorized(res);
  }

  const separatorIndex = decoded.indexOf(":");
  if (separatorIndex === -1) {
    return unauthorized(res);
  }

  const username = decoded.slice(0, separatorIndex);
  const password = decoded.slice(separatorIndex + 1);

  if (username !== ADMIN_USERNAME || password !== ADMIN_PASSWORD) {
    return unauthorized(res);
  }

  return next();
}

app.use(express.json());
app.use(["/admin.html", "/admin.js", "/api/admin"], basicAuthMiddleware);
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/candidates", async (_req, res) => {
  try {
    const data = normalizeData(await readData());
    res.json(data.candidates);
  } catch (error) {
    res.status(500).json({ error: "Unable to fetch candidates." });
  }
});

app.get("/api/results", async (_req, res) => {
  try {
    const data = normalizeData(await readData());
    res.json(data.votes);
  } catch (error) {
    res.status(500).json({ error: "Unable to fetch results." });
  }
});

app.post("/api/vote", async (req, res) => {
  const { username, option } = req.body;

  if (!username || typeof username !== "string") {
    return res.status(400).json({ error: "Username is required." });
  }

  const normalizedUsername = username.trim().toLowerCase();
  if (!normalizedUsername) {
    return res.status(400).json({ error: "Username cannot be empty." });
  }

  try {
    const data = normalizeData(await readData());

    if (!option || !data.candidates.includes(option)) {
      return res.status(400).json({ error: "Invalid voting option." });
    }

    if (data.voters[normalizedUsername]) {
      return res.status(409).json({ error: "This user has already voted." });
    }

    data.votes[option] = (data.votes[option] || 0) + 1;
    data.voters[normalizedUsername] = option;
    await writeData(data);
    return res.json(data.votes);
  } catch (error) {
    return res.status(500).json({ error: "Unable to save vote." });
  }
});

app.post("/api/admin/reset", async (_req, res) => {
  try {
    const data = normalizeData(await readData());
    const resetData = buildResetData(data);
    await writeData(resetData);
    return res.json({ message: "Votes reset successfully." });
  } catch (error) {
    return res.status(500).json({ error: "Unable to reset votes." });
  }
});

ensureDataFile()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Voting app running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
