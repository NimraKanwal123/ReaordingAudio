import { useEffect, useRef, useState } from "react";
import "./index.css";

function formatTime(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function AudioRecorder() {
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [audioUrl, setAudioUrl] = useState("");
  const [error, setError] = useState("");

  const intervalRef = useRef(null);
  const elapsedRef = useRef(0);
  const startedAtRef = useRef(0);

  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioUrlRef = useRef("");

  useEffect(() => {
    return () => {
      window.clearInterval(intervalRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());

      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  function stopClock() {
    window.clearInterval(intervalRef.current);
    intervalRef.current = null;
  }

  function startClock() {
    startedAtRef.current = Date.now();
    intervalRef.current = window.setInterval(() => {
      setElapsedMs(elapsedRef.current + Date.now() - startedAtRef.current);
    }, 200);
  }

  async function startRecording() {
    setError("");

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError("Audio recording is not supported in this browser.");
      return;
    }

    try {
      if (audioUrlRef.current) {
        //* Disables that address and allows the browser to release resources it no longer needs.
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = "";
      }

      setAudioUrl("");
      chunksRef.current = [];
      elapsedRef.current = 0;
      setElapsedMs(0);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      //* this event is fired only when recorder.start() is executed
      //* but if you write recorder.start(1000) then after each second this event would be fired
      recorder.ondataavailable = async (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
          //* this is just to see data
          //   console.log("EVENT FIRED");
          //   console.log("Blob:", event.data);
          //   console.log("Size:", event.data.size);
          //   console.log(recorder.state);
          //   const buffer = await event.data.arrayBuffer();
          //   const bytes = new Uint8Array(buffer);
          //   console.log(bytes);

          if (audioUrlRef.current) {
            URL.revokeObjectURL(audioUrlRef.current);
          }

          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || event.data.type || "audio/webm",
          });

          const url = URL.createObjectURL(blob);
          audioUrlRef.current = url;
          setAudioUrl(url);
        }
      };

      recorder.onerror = () => {
        setError("An error occurred while recording audio.");
      };

      //* this event is fired only when recorder.stop() is executed
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || chunksRef.current[0]?.type || "audio/webm",
        });

        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          //* This stores the URL in a ref so you can access it later without causing a re-render. For example, when creating another recording, you can revoke the previous URL
          audioUrlRef.current = url;
          //* This stores the URL in React state.Why? Because you want React to update the UI and display the audio player.
          setAudioUrl(url);
        }

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
        recorderRef.current = null;
        setRecording(false);
        setPaused(false);
      };

      recorder.start();
      setRecording(true);
      setPaused(false);
      startClock();
    } catch (recordingError) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      recorderRef.current = null;
      setRecording(false);
      setPaused(false);

      setError(
        recordingError instanceof Error
          ? recordingError.message
          : "Could not start recording. Check microphone permissions.",
      );
    }
  }

  function pauseRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== "recording") return;

    stopClock();
    elapsedRef.current += Date.now() - startedAtRef.current;
    setElapsedMs(elapsedRef.current);

    // to get data when paused
    recorder.requestData();
    recorder.pause();
    setPaused(true);
  }

  function resumeRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state !== "paused") return;

    recorder.resume();
    setPaused(false);
    startClock();
  }

  function stopRecording() {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;

    if (!paused) {
      elapsedRef.current += Date.now() - startedAtRef.current;
    }

    stopClock();
    setElapsedMs(elapsedRef.current);
    recorder.stop();
  }

  function resetRecording() {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = "";
    }

    setAudioUrl("");
    setError("");
    elapsedRef.current = 0;
    setElapsedMs(0);
  }

  return (
    <main className="studio">
      <section className="recorder-card" aria-labelledby="studio-title">
        <p className="eyebrow">AUDIO WORKSPACE</p>
        <h1 id="studio-title">Recording Studio</h1>
        <p className="subtitle">Capture a voice memo right in your browser.</p>

        <div className={`timer ${recording && !paused ? "is-recording" : ""}`}>
          <span className="recording-indicator" aria-hidden="true" />
          <span className="timer-value" role="timer" aria-live="off">
            {formatTime(elapsedMs)}
          </span>
          <span className="timer-label">
            {recording ? (paused ? "PAUSED" : "RECORDING") : "READY"}
          </span>
        </div>

        <div className="controls">
          {!recording ? (
            <button className="button button-record" onClick={startRecording}>
              <span className="record-dot" aria-hidden="true" />
              Start recording
            </button>
          ) : (
            <>
              {paused ? (
                <button
                  className="button button-primary"
                  onClick={resumeRecording}
                >
                  Resume
                </button>
              ) : (
                <button
                  className="button button-secondary"
                  onClick={pauseRecording}
                >
                  Pause
                </button>
              )}
              <button className="button button-stop" onClick={stopRecording}>
                <span className="stop-square" aria-hidden="true" />
                Stop
              </button>
            </>
          )}
        </div>

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}

        {audioUrl && (
          <div className="playback">
            <h2>Your recording</h2>
            <audio controls src={audioUrl}>
              Your browser does not support audio playback.
            </audio>
            <div className="playback-actions">
              <a
                className="button button-primary"
                href={audioUrl}
                download="recording.webm"
              >
                Download audio
              </a>
              <button className="button button-text" onClick={resetRecording}>
                Clear
              </button>
            </div>
          </div>
        )}

        <p className="privacy-note">
          Your recording stays in this browser session and is not uploaded.
        </p>
      </section>
    </main>
  );
}
