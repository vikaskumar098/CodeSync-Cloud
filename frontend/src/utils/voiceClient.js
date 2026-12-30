import { resolveVoiceWsUrl } from "./yjs";

function getIceServers() {
  const raw = import.meta.env.VITE_ICE_SERVERS?.trim();
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {
      // fall through to default STUN server
    }
  }
  return [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ];
}

/**
 * Audio-only WebRTC mesh client using dedicated /voice/<roomId> signaling.
 * Strictly requests microphone audio (video: false) — never accesses camera.
 * Supports mute/unmute, real Web Audio API Voice Activity Detection (VAD),
 * automatic signaling reconnection, and full cleanup on leave/unmount.
 */
export class VoiceClient {
  constructor({
    roomId,
    accessToken = "",
    userId,
    username,
    color,
    onChange,
    onRemoteStream,
    onRemoteStreamRemoved,
    onAccessRevoked,
  }) {
    this.roomId = roomId;
    this.accessToken = accessToken;
    this.userId = userId;
    this.username = username;
    this.color = color;
    this.onChange = onChange;
    this.onRemoteStream = onRemoteStream;
    this.onRemoteStreamRemoved = onRemoteStreamRemoved;
    this.onAccessRevoked = onAccessRevoked;

    this.ws = null;
    this.localStream = null;
    this.peers = new Map(); // userId -> { userId, username, color, muted, speaking, pc }
    this.status = "idle"; // idle | connecting | connected | reconnecting | error
    this.error = null;
    this.muted = false;
    this.speaking = false;
    this.shouldStayConnected = false;
    this.reconnectAttempt = 0;
    this.reconnectTimer = null;

    // Web Audio API VAD state
    this.audioCtx = null;
    this.analyser = null;
    this.vadTimer = null;
    this.lastSpeechAt = 0;
  }

  emit() {
    this.onChange?.({
      status: this.status,
      error: this.error,
      muted: this.muted,
      speaking: this.speaking,
      participants: Array.from(this.peers.values()).map((p) => ({
        userId: p.userId,
        username: p.username,
        color: p.color,
        muted: p.muted,
        speaking: p.speaking,
      })),
    });
  }

  async join() {
    if (this.status === "connecting" || this.status === "connected") return;
    this.error = null;
    this.status = "connecting";
    this.shouldStayConnected = true;
    this.emit();

    if (!navigator.mediaDevices?.getUserMedia) {
      this.status = "error";
      this.error = "Microphone API unavailable. Use localhost or HTTPS.";
      this.emit();
      return;
    }

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false, // STRICTLY AUDIO ONLY
      });
    } catch (err) {
      this.status = "error";
      this.shouldStayConnected = false;
      this.error =
        err?.name === "NotAllowedError"
          ? "Microphone permission denied. Allow microphone access to join voice chat."
          : err?.name === "NotFoundError"
          ? "No microphone device detected."
          : "Could not access microphone.";
      this.emit();
      return;
    }

    // Apply initial mute preference
    this.localStream.getAudioTracks().forEach((track) => {
      track.enabled = !this.muted;
    });

    this.startVad();
    this.connectSignaling();
  }

  connectSignaling() {
    if (!this.shouldStayConnected) return;
    const url = resolveVoiceWsUrl(this.roomId, this.accessToken);
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempt = 0;
      this.status = "connected";
      this.error = null;
      this.sendSignal({
        type: "voice:join",
        userId: this.userId,
        username: this.username,
        color: this.color,
        muted: this.muted,
      });
      this.emit();
    };

    ws.onmessage = async (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }

      if (msg.type === "voice:error") {
        this.error = msg.error || "Voice signaling error.";
        this.emit();
        return;
      }

      if (msg.type === "voice:peers") {
        for (const peer of msg.peers || []) {
          if (peer.userId === this.userId) continue;
          this.ensurePeer(peer);
          if (this.userId > peer.userId) {
            await this.createAndSendOffer(peer.userId);
          }
        }
        this.emit();
        return;
      }

      if (msg.type === "voice:peer-joined" && msg.peer && msg.peer.userId !== this.userId) {
        this.ensurePeer(msg.peer);
        if (this.userId > msg.peer.userId) {
          await this.createAndSendOffer(msg.peer.userId);
        }
        this.emit();
        return;
      }

      if (msg.type === "voice:peer-left" && msg.userId) {
        this.closePeer(msg.userId);
        this.emit();
        return;
      }

      if (msg.type === "voice:state" && msg.userId) {
        const peer = this.peers.get(msg.userId);
        if (peer) {
          if (typeof msg.muted === "boolean") peer.muted = msg.muted;
          if (typeof msg.speaking === "boolean") peer.speaking = msg.speaking;
          this.emit();
        }
        return;
      }

      if (msg.type === "voice:offer" && msg.fromUserId && msg.sdp) {
        const peer = this.ensurePeer({ userId: msg.fromUserId, username: "Peer", color: "#9B6DFF" });
        await peer.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        const answer = await peer.pc.createAnswer();
        await peer.pc.setLocalDescription(answer);
        this.sendSignal({
          type: "voice:answer",
          targetUserId: msg.fromUserId,
          sdp: peer.pc.localDescription,
        });
        return;
      }

      if (msg.type === "voice:answer" && msg.fromUserId && msg.sdp) {
        const peer = this.peers.get(msg.fromUserId);
        if (peer?.pc && peer.pc.signalingState !== "stable") {
          await peer.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp));
        }
        return;
      }

      if (msg.type === "voice:ice" && msg.fromUserId && msg.candidate) {
        const peer = this.peers.get(msg.fromUserId);
        if (peer?.pc) {
          try {
            await peer.pc.addIceCandidate(new RTCIceCandidate(msg.candidate));
          } catch {
            // ignore benign stale ICE candidates
          }
        }
      }
    };

    ws.onclose = (event) => {
      if (!this.shouldStayConnected) return;
      if (event?.code === 4001 || event?.code === 1008) {
        const reason = event.reason || "Your access to this workspace was revoked.";
        this.shouldStayConnected = false;
        this.stopVad();
        this.closeAllPeers();
        if (this.localStream) {
          this.localStream.getTracks().forEach((track) => track.stop());
          this.localStream = null;
        }
        this.status = "error";
        this.error = reason;
        this.emit();
        this.onAccessRevoked?.(reason);
        return;
      }
      this.closeAllPeers();
      this.status = "reconnecting";
      this.emit();
      const delay = Math.min(10000, 1000 * 2 ** this.reconnectAttempt);
      this.reconnectAttempt += 1;
      this.reconnectTimer = window.setTimeout(() => this.connectSignaling(), delay);
    };

    ws.onerror = () => {
      // handled cleanly by onclose retry
    };
  }

  ensurePeer(info) {
    const existing = this.peers.get(info.userId);
    if (existing) {
      if (info.username && info.username !== "Peer") existing.username = info.username;
      if (info.color) existing.color = info.color;
      if (typeof info.muted === "boolean") existing.muted = info.muted;
      return existing;
    }

    const pc = new RTCPeerConnection({ iceServers: getIceServers() });

    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        pc.addTrack(track, this.localStream);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal({
          type: "voice:ice",
          targetUserId: info.userId,
          candidate: event.candidate,
        });
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams?.[0] || new MediaStream([event.track]);
      this.onRemoteStream?.(info.userId, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed") {
        pc.restartIce?.();
      }
    };

    const record = {
      userId: info.userId,
      username: info.username || "Collaborator",
      color: info.color || "#9B6DFF",
      muted: Boolean(info.muted),
      speaking: Boolean(info.speaking),
      pc,
    };
    this.peers.set(info.userId, record);
    return record;
  }

  async createAndSendOffer(targetUserId) {
    const peer = this.peers.get(targetUserId);
    if (!peer?.pc) return;
    try {
      const offer = await peer.pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: false });
      await peer.pc.setLocalDescription(offer);
      this.sendSignal({
        type: "voice:offer",
        targetUserId,
        sdp: peer.pc.localDescription,
      });
    } catch {
      // handled on reconnect
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((track) => {
        track.enabled = !this.muted;
      });
    }
    if (this.muted && this.speaking) {
      this.speaking = false;
    }
    this.sendSignal({
      type: "voice:state",
      muted: this.muted,
      speaking: this.speaking,
    });
    this.emit();
  }

  startVad() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || !this.localStream) return;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(this.localStream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      source.connect(this.analyser);
      const data = new Uint8Array(this.analyser.frequencyBinCount);

      this.vadTimer = window.setInterval(() => {
        if (!this.analyser) return;
        this.analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i += 1) {
          const norm = (data[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        const now = Date.now();
        if (!this.muted && rms > 0.045) {
          this.lastSpeechAt = now;
        }
        const nextSpeaking = !this.muted && now - this.lastSpeechAt < 350;
        if (nextSpeaking !== this.speaking) {
          this.speaking = nextSpeaking;
          this.sendSignal({
            type: "voice:state",
            muted: this.muted,
            speaking: this.speaking,
          });
          this.emit();
        }
      }, 110);
    } catch {
      // VAD is progressive enhancement; voice still works without it.
    }
  }

  stopVad() {
    if (this.vadTimer) {
      window.clearInterval(this.vadTimer);
      this.vadTimer = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
    this.speaking = false;
  }

  sendSignal(payload) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  closePeer(userId) {
    const peer = this.peers.get(userId);
    if (!peer) return;
    try {
      peer.pc.close();
    } catch {
      // ignore
    }
    this.peers.delete(userId);
    this.onRemoteStreamRemoved?.(userId);
  }

  closeAllPeers() {
    for (const userId of Array.from(this.peers.keys())) {
      this.closePeer(userId);
    }
  }

  leave() {
    this.shouldStayConnected = false;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.sendSignal({ type: "voice:leave" });
    this.stopVad();
    this.closeAllPeers();
    if (this.ws) {
      try {
        this.ws.close(1000, "User left voice");
      } catch {
        // ignore
      }
      this.ws = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
      this.localStream = null;
    }
    this.status = "idle";
    this.error = null;
    this.emit();
  }
}
