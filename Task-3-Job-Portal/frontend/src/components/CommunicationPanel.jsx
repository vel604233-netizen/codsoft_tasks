import { useCallback, useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import {
  MessageCircle, Send, Phone, Video, PhoneOff,
  Mic, MicOff, UserRound
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function CommunicationPanel() {
  const { user, token } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [callStatus, setCallStatus] = useState("");
  const [incomingCall, setIncomingCall] = useState(null);
  const [muted, setMuted] = useState(false);

  const clientRef = useRef(null);
  const selectedRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localVideoRef = useRef(null);
  const messagesEndRef = useRef(null);
  const incomingRef = useRef(null);

  const request = useCallback(async (path, options = {}) => {
    const response = await fetch(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(body || `Request failed (${response.status})`);
    }

    return response.status === 204 ? null : response.json();
  }, [token]);

  const loadConversations = useCallback(async () => {
    try {
      const data = await request("/api/chat/conversations");
      setConversations(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Unable to load conversations:", error);
    } finally {
      setLoading(false);
    }
  }, [request]);

  const loadMessages = useCallback(async (conversation) => {
    try {
      const data = await request(
        `/api/chat/${conversation.applicationId}/messages`
      );
      setMessages(Array.isArray(data) ? data : []);

      await request(
        `/api/chat/${conversation.applicationId}/read`,
        { method: "PATCH" }
      );
    } catch (error) {
      console.error("Unable to load messages:", error);
      setMessages([]);
    }
  }, [request]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    selectedRef.current = selected;
    if (selected) {
      loadMessages(selected);
    } else {
      setMessages([]);
    }
  }, [selected, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const publish = useCallback((destination, body) => {
    const client = clientRef.current;
    if (client?.connected) {
      client.publish({
        destination,
        body: JSON.stringify(body),
      });
    }
  }, []);

  useEffect(() => {
    if (!token) return;

    const client = new Client({
      webSocketFactory: () => new SockJS("/ws"),
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      reconnectDelay: 3000,
      onConnect: () => {
        setConnected(true);

        client.subscribe("/user/queue/messages", (frame) => {
          const message = JSON.parse(frame.body);
          const current = selectedRef.current;

          if (current?.applicationId === message.applicationId) {
            setMessages((old) => {
              if (old.some((item) => item.id === message.id)) return old;
              return [...old, message];
            });

            if (message.senderId !== user.id) {
              request(
                `/api/chat/${message.applicationId}/read`,
                { method: "PATCH" }
              ).catch(console.error);
            }
          }

          loadConversations();
        });

        client.subscribe("/user/queue/calls", (frame) => {
          const signal = JSON.parse(frame.body);

          if (signal.type === "OFFER") {
            incomingRef.current = signal;
            setIncomingCall(signal);
            setCallStatus("Incoming call");
          } else if (signal.type === "ANSWER") {
            peerRef.current?.setRemoteDescription(
              new RTCSessionDescription(signal.data)
            );
            setCallStatus("Call connected");
          } else if (signal.type === "ICE") {
            if (signal.data) {
              peerRef.current?.addIceCandidate(
                new RTCIceCandidate(signal.data)
              ).catch(console.error);
            }
          } else if (signal.type === "END") {
            closeCall(false);
          }
        });
      },
      onDisconnect: () => setConnected(false),
      onWebSocketClose: () => setConnected(false),
      onStompError: (frame) => {
        console.error("Chat connection error:", frame.headers.message);
        setConnected(false);
      },
    });

    clientRef.current = client;
    client.activate();

    return () => {
      client.deactivate();
      clientRef.current = null;
      setConnected(false);
    };
  }, [token, user.id, loadConversations, request]);

  const sendMessage = (event) => {
    event.preventDefault();

    const content = draft.trim();
    if (!content || !selected || !clientRef.current?.connected) return;

    publish("/app/chat.send", {
      applicationId: selected.applicationId,
      content,
    });

    setDraft("");
  };

  const closeCall = (notify = true) => {
    const current = selectedRef.current;

    if (notify && current) {
      publish("/app/call.signal", {
        applicationId: current.applicationId,
        type: "END",
        data: null,
      });
    }

    peerRef.current?.close();
    peerRef.current = null;

    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    localStreamRef.current = null;

    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;

    setIncomingCall(null);
    incomingRef.current = null;
    setCallStatus("");
    setMuted(false);
  };

  const createPeer = (applicationId) => {
    const peer = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
      ],
    });

    peer.onicecandidate = (event) => {
      if (event.candidate) {
        publish("/app/call.signal", {
          applicationId,
          type: "ICE",
          data: event.candidate,
        });
      }
    };

    peer.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
    };

    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "connected") {
        setCallStatus("Call connected");
      } else if (
        peer.connectionState === "failed" ||
        peer.connectionState === "disconnected"
      ) {
        setCallStatus("Call connection interrupted");
      }
    };

    peerRef.current = peer;
    return peer;
  };

  const startCall = async (mode) => {
    if (!selected || !clientRef.current?.connected) {
      alert("Chat connection is not ready. Please wait.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === "VIDEO",
      });

      localStreamRef.current = stream;

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      const peer = createPeer(selected.applicationId);
      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);

      publish("/app/call.signal", {
        applicationId: selected.applicationId,
        type: "OFFER",
        data: {
          type: offer.type,
          sdp: offer.sdp,
          mode,
        },
      });

      setCallStatus(mode === "VIDEO" ? "Starting video call..." : "Starting voice call...");
    } catch (error) {
      console.error(error);
      alert("Could not start the call. Allow microphone/camera access and try again.");
      closeCall(false);
    }
  };

  const acceptCall = async () => {
    const signal = incomingRef.current;
    if (!signal || !selected) return;

    try {
      const mode = signal.data?.mode || "AUDIO";

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === "VIDEO",
      });

      localStreamRef.current = stream;

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      const peer = createPeer(signal.applicationId);

      stream.getTracks().forEach((track) => {
        peer.addTrack(track, stream);
      });

      await peer.setRemoteDescription(
        new RTCSessionDescription({
          type: signal.data.type,
          sdp: signal.data.sdp,
        })
      );

      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);

      publish("/app/call.signal", {
        applicationId: signal.applicationId,
        type: "ANSWER",
        data: answer,
      });

      setIncomingCall(null);
      incomingRef.current = null;
      setCallStatus("Call connected");
    } catch (error) {
      console.error(error);
      alert("Unable to accept the call. Check microphone/camera permissions.");
      closeCall();
    }
  };

  const toggleMute = () => {
    const tracks = localStreamRef.current?.getAudioTracks() || [];
    const next = !muted;
    tracks.forEach((track) => {
      track.enabled = !next;
    });
    setMuted(next);
  };

  const callPhone = () => {
    const number = phoneNumber.trim();
    if (!number) {
      alert("Enter a phone number first.");
      return;
    }
    window.location.href = `tel:${number}`;
  };

  return (
    <section className="panel communication-panel">
      <div className="dashboard-section-heading">
        <div>
          <span className="section-kicker">DIRECT COMMUNICATION</span>
          <h2><MessageCircle size={21} /> Chat and calls</h2>
          <p>Contact candidates or recruiters connected to your applications.</p>
        </div>
        <span className={`communication-status ${connected ? "online" : ""}`}>
          {connected ? "Live connection" : "Connecting..."}
        </span>
      </div>

      {loading ? (
        <p className="muted-text">Loading conversations...</p>
      ) : conversations.length === 0 ? (
        <div className="empty-state compact-empty">
          <MessageCircle size={27} />
          <h3>No conversations available</h3>
          <p>Chat becomes available when you have a job application.</p>
        </div>
      ) : (
        <div className="communication-layout">
          <aside className="conversation-list">
            {conversations.map((conversation) => (
              <button
                type="button"
                key={conversation.applicationId}
                className={`conversation-item ${
                  selected?.applicationId === conversation.applicationId
                    ? "active"
                    : ""
                }`}
                onClick={() => setSelected(conversation)}
              >
                <span className="conversation-avatar"><UserRound size={20} /></span>
                <span className="conversation-person">
                  <strong>{conversation.otherUserName}</strong>
                  <small>{conversation.jobTitle}</small>
                </span>
              </button>
            ))}
          </aside>

          <div className="chat-area">
            {!selected ? (
              <div className="chat-placeholder">
                <MessageCircle size={35} />
                <p>Select a conversation to start chatting.</p>
              </div>
            ) : (
              <>
                <div className="chat-heading">
                  <div>
                    <strong>{selected.otherUserName}</strong>
                    <small>{selected.jobTitle}</small>
                  </div>
                  <div className="chat-actions">
                    <button
                      type="button"
                      title="Voice call"
                      onClick={() => startCall("AUDIO")}
                    >
                      <Phone size={17} />
                    </button>
                    <button
                      type="button"
                      title="Video call"
                      onClick={() => startCall("VIDEO")}
                    >
                      <Video size={17} />
                    </button>
                  </div>
                </div>

                <div className="chat-messages">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`chat-bubble ${
                        message.senderId === user.id ? "mine" : "theirs"
                      }`}
                    >
                      <p>{message.content}</p>
                      <small>
                        {message.createdAt
                          ? new Date(message.createdAt).toLocaleString()
                          : ""}
                      </small>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                <form className="chat-compose" onSubmit={sendMessage}>
                  <input
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder="Write a message..."
                    maxLength={5000}
                  />
                  <button type="submit" disabled={!connected || !draft.trim()}>
                    <Send size={17} />
                  </button>
                </form>

                <div className="phone-call-row">
                  <input
                    value={phoneNumber}
                    onChange={(event) => setPhoneNumber(event.target.value)}
                    placeholder="Phone number for a regular call"
                    type="tel"
                  />
                  <button type="button" onClick={callPhone}>
                    <Phone size={16} /> Call number
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {(incomingCall || callStatus) && (
        <div className="call-panel">
          <div className="call-panel-heading">
            <strong>{incomingCall ? "Incoming call" : callStatus}</strong>
            {incomingCall && <span>From {selected?.otherUserName || "your contact"}</span>}
          </div>

          <div className="call-videos">
            <video ref={remoteVideoRef} autoPlay playsInline />
            <video ref={localVideoRef} autoPlay playsInline muted />
          </div>

          <div className="call-controls">
            {incomingCall && (
              <button type="button" className="accept-call" onClick={acceptCall}>
                Accept call
              </button>
            )}
            {!incomingCall && localStreamRef.current && (
              <button type="button" onClick={toggleMute}>
                {muted ? <MicOff size={17} /> : <Mic size={17} />}
                {muted ? "Unmute" : "Mute"}
              </button>
            )}
            <button type="button" className="end-call" onClick={() => closeCall()}>
              <PhoneOff size={17} /> End call
            </button>
          </div>
        </div>
      )}
    </section>
  );
}