import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { useUser, useAuth } from "@clerk/clerk-react";

import { getStreamToken } from "../lib/api";

import {
  StreamVideo,
  StreamVideoClient,
  StreamCall,
  CallControls,
  SpeakerLayout,
  StreamTheme,
  CallingState,
  useCallStateHooks,
} from "@stream-io/video-react-sdk";

import "@stream-io/video-react-sdk/dist/css/styles.css";

const STREAM_API_KEY = import.meta.env.VITE_STREAM_API_KEY;

const CallPage = () => {
  const { id: callId } = useParams();
  const { user, isLoaded } = useUser();

  const { getToken } = useAuth();
  const userId = user?.id;
  const userName = user?.fullName;
  const userImage = user?.imageUrl;
  const [connection, setConnection] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!userId || !callId) return;
    let cancelled = false;
    let videoClient;
    let callInstance;
    const init = async () => {
      try {
        if (!STREAM_API_KEY) throw new Error("Video not configured");
        videoClient = new StreamVideoClient({
          apiKey: STREAM_API_KEY,
          user: { id: userId, name: userName || userId, image: userImage },
          tokenProvider: () => getStreamToken(getToken),
        });
        callInstance = videoClient.call("default", callId);
        await callInstance.join({ create: true });
        if (!cancelled) setConnection({ userId, callId, client: videoClient, call: callInstance });
      } catch {
        if (!cancelled) setFailed(true);
      }
    };
    setFailed(false);
    const pending = init();
    return () => {
      cancelled = true;
      pending.then(async () => {
        try { await callInstance?.leave(); } catch { /* already left */ }
        try { await videoClient?.disconnectUser(); } catch { /* already disconnected */ }
      });
    };
  }, [userId, userName, userImage, callId, getToken]);

  const active = connection?.userId === userId && connection?.callId === callId ? connection : null;
  if (!isLoaded || (!active && !failed)) {
    return <div className="h-screen flex justify-center items-center">Connecting to call...</div>;
  }
  const client = active?.client;
  const call = active?.call;

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-gray-100">
      <div className="relative w-full max-w-4xl mx-auto">
        {client && call ? (
          <StreamVideo client={client}>
            <StreamCall call={call}>
              <CallContent />
            </StreamCall>
          </StreamVideo>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p>Could not initialize call. Please refresh or try again later</p>
          </div>
        )}
      </div>
    </div>
  );
};

const CallContent = () => {
  const { useCallCallingState } = useCallStateHooks();

  const callingState = useCallCallingState();
  const navigate = useNavigate();

  useEffect(() => {
    if (callingState === CallingState.LEFT) navigate("/");
  }, [callingState, navigate]);

  return (
    <StreamTheme>
      <SpeakerLayout />
      <CallControls />
    </StreamTheme>
  );
};

export default CallPage;
