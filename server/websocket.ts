import { createServer } from "http";
import express from "express";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.WS_PORT) || 3001;

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

const showRooms = new Map<string, Set<WebSocket>>();

wss.on("connection", (ws, req) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);
  const showId = url.searchParams.get("showId");

  if (!showId) {
    ws.close(1008, "showId required");
    return;
  }

  if (!showRooms.has(showId)) showRooms.set(showId, new Set());
  showRooms.get(showId)!.add(ws);

  ws.on("message", (data) => {
    try {
      const message = JSON.parse(data.toString());
      const room = showRooms.get(showId);
      if (!room) return;

      room.forEach((client) => {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(message));
        }
      });
    } catch {
      // ignore malformed messages
    }
  });

  ws.on("close", () => {
    showRooms.get(showId)?.delete(ws);
    if (showRooms.get(showId)?.size === 0) showRooms.delete(showId);
  });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

server.listen(PORT, () => {
  console.log(`WebSocket server listening on port ${PORT}`);
});
