import { useState, useEffect } from "react";
import { StreamChat } from "stream-chat";
import { useUser, useAuth } from "@clerk/clerk-react";
import { getStreamToken } from "../lib/api";

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

export const useStreamChat = () => {
  const { user } = useUser();
  const { getToken } = useAuth();
  const id = user?.id;
  const name = user?.fullName || user?.username || id;
  const image = user?.imageUrl;
  const [state, setState] = useState({ id: null, client: null, error: null });

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    if (!STREAM_API_KEY) {
      setState({ id, client: null, error: new Error("Chat is not configured") });
      return;
    }
    // Each effect owns its client; a previous account's token/client is never reused.
    const client = new StreamChat(STREAM_API_KEY);
    const connection = client.connectUser({ id, name, image }, () => getStreamToken(getToken));
    connection.then(() => {
      if (!cancelled) setState({ id, client, error: null });
    }).catch(() => {
      if (!cancelled) setState({ id, client: null, error: new Error("Chat unavailable. Please try again.") });
    });
    return () => {
      cancelled = true;
      connection.catch(() => {}).then(() => client.disconnectUser()).catch(() => {});
    };
  }, [id, name, image, getToken]);

  const current = state.id === id ? state : {};
  return { chatClient: current.client, isLoading: !current.client && !current.error, error: current.error };
};
