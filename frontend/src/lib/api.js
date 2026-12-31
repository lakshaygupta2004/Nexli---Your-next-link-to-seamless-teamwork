import { axiosInstance } from "./axios";

// Acquire a fresh Clerk token when Stream establishes or refreshes its session.
export async function getStreamToken(getToken) {
  if (!axiosInstance.defaults.baseURL) throw new Error("API is not configured");
  const clerkToken = await getToken();
  if (!clerkToken) throw new Error("Authentication required");
  const response = await axiosInstance.get("/chat/token", {
    headers: { Authorization: `Bearer ${clerkToken}` },
    timeout: 15000,
  });
  if (typeof response.data?.token !== "string" || !response.data.token) {
    throw new Error("Chat session unavailable");
  }
  return response.data.token;
}
