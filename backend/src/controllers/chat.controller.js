import { generateStreamToken } from "../config/stream.js";

export const getStreamToken = async (req, res) => {
  try {
    const token = generateStreamToken(req.auth().userId);
    if (!token) throw new Error("Token unavailable");
    res.set("Cache-Control", "no-store").status(200).json({ token });
  } catch (error) {
    console.error("Error generating Stream token");
    res.status(500).json({
      message: "Failed to generate Stream token",
    });
  }
};
