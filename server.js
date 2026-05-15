import "dotenv/config";
import express from "express";
import cors from "cors";
import { runWorkflow } from "./workflow.js";

const app = express();
app.use(cors());
app.use(express.json());

app.post("/api/process", async (req, res) => {
  const { requestText } = req.body;
  if (!requestText || requestText.trim().length < 10)
    return res.status(400).json({ error: "Request text is too short." });
  try {
    const result = await runWorkflow(requestText);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || "Workflow failed" });
  }
});

app.get("/health", (_, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`✅ Backend running on http://localhost:${PORT}`));