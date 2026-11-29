/*
 * Encore live multiplayer client.
 *
 * This file deliberately uses the Supabase REST API instead of a build-time
 * SDK so the GitHub Pages deployment stays a simple, dependency-free site.
 * The key below is a Supabase publishable key: it is intended for browsers;
 * room actions are authorised by the per-room/per-player random tokens.
 */
(function () {
  "use strict";

  const SUPABASE_URL = "https://usqpidzstqbxfumttjmb.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_MtfQb5TTH07b9CIcAoasAA_Cr2qI2IO";
  const LIVE_SESSION_KEY = "encore.live.session.v1";
  const POLL_INTERVAL_MS = 1800;
  const ACTIVE_ROOM_STATES = new Set(["question", "live", "playing", "started", "active", "in_progress"]);
  const FINISHED_ROOM_STATES = new Set(["finished", "complete", "completed", "ended"]);

  let livePoller = null;
  let activeQuestionKey = null;
  let answeredQuestionKey = null;
  let answerSubmitting = false;
  let advancing = false;
  let refreshing = false;

  function uuid() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    if (!window.crypto?.getRandomValues) throw new Error("A secure browser connection is required to play.");
    const randomBytes = new Uint8Array(16);
    window.crypto.getRandomValues(randomBytes);
    let index = 0;
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
      const value = randomBytes[index++ % randomBytes.length] & 15;
      return (char === "x" ? value : (value & 3) | 8).toString(16);
    });
  }

  function normaliseRpc(value) {
    return Array.isArray(value) ? value[0] : value;
  }

  function currentRole() {
    return room?.remote && room.hostToken ? "host" : "player";
  }

  function isLiveRoom() {
    return Boolean(room?.remote && room?.id && room?.code);
  }

  function isRoomActive(roomState) {
    return ACTIVE_ROOM_STATES.has(String(roomState?.status || "").toLowerCase());
  }

  function isRoomFinished(roomState) {
    return FINISHED_ROOM_STATES.has(String(roomState?.status || "").toLowerCase());
  }

  function getLiveSession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(LIVE_SESSION_KEY));
      return saved && saved.roomId && saved.code ? saved : null;
    } catch {
      return null;
    }
  }

  function saveLiveSession(session) {
    try { sessionStorage.setItem(LIVE_SESSION_KEY, JSON.stringify(session)); } catch {}
  }

  function requestHeaders(extra = {}) {
    return {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      "Content-Type": "application/json",
      ...extra,
    };
  }

  async function request(path, options = {}) {
    const response = await fetch(`${SUPABASE_URL}${path}`, {
      ...options,
      headers: requestHeaders(options.headers),
    });
    const text = await response.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!response.ok) {
      const message = body?.message || body?.hint || `Request failed (${response.status})`;
      throw new Error(message);
    }
    return body;
  }

  async function rpc(name, payload) {
    return normaliseRpc(await request(`/rest/v1/rpc/${name}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }));
  }

  async function fetchRoomById(roomId) {
    const credentials = room?.hostToken
      ? {p_host_token: room.hostToken}
      : {p_player_id: room?.playerId, p_player_token: room?.playerToken};
    return rpc("get_quiz_room_state", {p_room_id: roomId, ...credentials});
  }

  async function fetchRoomByCode(code) {
    const rows = await request(`/rest/v1/quiz_rooms?select=*&code=eq.${encodeURIComponent(code)}`);
    return Array.isArray(rows) ? rows[0] : rows;
  }

  async function fetchPlayers(code) {
    return room?.players || [];
  }

  function assignPlayerColor(index) {
    return ["#ab92ff", "#75d9e8", "#ff9a68", "#d6ff62", "#f28ec4", "#ffcf65"][index % 6];
  }

  function hydrateRoom(remoteRoom, players = []) {
    if (!remoteRoom) throw new Error("That room is no longer available.");
    const oldRoom = room || {};
    const quiz = remoteRoom.quiz || oldRoom.quiz || {title: remoteRoom.title, questions: []};
    quiz.title = remoteRoom.title || quiz.title;
    if (remoteRoom.question_count != null) {
      quiz.questions = Array.from({length: remoteRoom.question_count}, (_, i) => i === Number(remoteRoom.question_index) ? remoteRoom.question : null);
    }
    room = {
      ...oldRoom,
      ...remoteRoom,
      remote: true,
      id: remoteRoom.id || oldRoom.id,
      code: remoteRoom.code || oldRoom.code,
      quiz,
      index: Number(remoteRoom.question_index ?? -1),
      locked: Boolean(remoteRoom.locked),
      started: isRoomActive(remoteRoom),
      players: (remoteRoom.players || players).map((player, index) => ({ ...player, color: assignPlayerColor(index) })),
    };
    return room;
  }

  function questionKey() {
    return isLiveRoom() ? `${room.id}:${room.index}` : null;
  }

  function quizQuestion() {
    return room?.quiz?.questions?.[room?.index];
  }

  function secondsForQuestion(question) {
    const timer = Number(question?.timer || 30);
    const startedAt = new Date(room?.question_started_at || Date.now()).getTime();
    const elapsed = Math.max(0, (Date.now() - startedAt) / 1000);
    return Math.max(0, Math.ceil(timer - elapsed));
  }

  function clearLivePolling() {
    if (livePoller) window.clearInterval(livePoller);
    livePoller = null;
  }

  function startLivePolling() {
    clearLivePolling();
    if (!isLiveRoom()) return;
    livePoller = window.setInterval(() => refreshLiveRoom({ quiet: true }), POLL_INTERVAL_MS);
  }

  function liveJoinUrl() {
    const root = location.href.split("#")[0];
    return `${root}#join?code=${encodeURIComponent(room.code)}`;
  }

  function renderLiveLobby() {
    const stage = document.getElementById("hostStage");
    const joinUrl = liveJoinUrl();
    const qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=" + encodeURIComponent(joinUrl);
    const playerCount = room.players.length;
    const roomState = room.locked ? "Room locked" : "Room open";
    stage.innerHTML = `
      <select id="hostQuizSelect" hidden aria-label="Selected quiz"></select>
      <div class="eyebrow">${roomState} · Share the code</div>
      <h2 style="margin-top:12px">${escapeHTML(room.quiz?.title || "Live quiz")}</h2>
      <div class="room-code">${escapeHTML(room.code)}</div>
      <p class="muted small">Players can join from any device at this link.</p>
      <div class="qr"><img src="${qrUrl}" alt="QR code to join room ${escapeAttr(room.code)}"></div>
      <div class="host-controls">
        <button class="secondary-btn small-btn" onclick="copyCode()">Copy link</button>
        <button class="primary-btn" onclick="startGame()" ${playerCount ? "" : "disabled"}>Start quiz&nbsp; ↗</button>
      </div>
      <p class="muted small" style="margin:13px 0 0">Live room · ${playerCount} ${playerCount === 1 ? "player" : "players"} connected</p>`;
    document.querySelector(".host-layout aside").innerHTML = livePlayerList("In the room", "Players join in real time. Keep this page open to host the quiz.");
  }

  function livePlayerList(title, note) {
    const players = room?.players || [];
    const rows = players.length
      ? players.map((player, index) => `<div class="player-row"><span class="avatar" style="background:${player.color || assignPlayerColor(index)}">${escapeHTML((player.name || "?")[0])}</span><strong style="font-size:13px">${escapeHTML(player.name || "Guest")}</strong><span class="muted small">${Number(player.score || 0).toLocaleString()} pts</span></div>`).join("")
      : '<p class="muted small">No one has joined yet.</p>';
    return `<div class="panel-head"><h3>${escapeHTML(title)}</h3><span class="eyebrow" id="playerCount">${players.length} players</span></div><div class="player-list">${rows}</div><div class="divider"></div><p class="muted small">${escapeHTML(note)}</p>`;
  }

  function renderWaitingRoom() {
    clearInterval(gameInterval);
    activeQuestionKey = null;
    const content = document.getElementById("gameContent");
    content.innerHTML = `<div class="result-hero"><div class="trophy">◌</div><div class="eyebrow">YOU'RE IN</div><h2 style="margin:10px 0">Waiting for the host.</h2><p class="muted">${escapeHTML(room.quiz?.title || "This quiz")} will begin here when the host starts the room.</p><p class="muted small" style="margin-top:16px">${room.players.length} ${room.players.length === 1 ? "player is" : "players are"} in the room.</p></div>`;
    goBase("game");
  }

  function renderLiveGame(isHost) {
    clearInterval(gameInterval);
    const question = quizQuestion();
    if (!question || isRoomFinished(room)) { showResults(); return; }
    const key = questionKey();
    activeQuestionKey = key;
    secondsLeft = secondsForQuestion(question);
    const playerMode = !isHost;
    const hasAnswered = playerMode && answeredQuestionKey === key;
    const content = document.getElementById("gameContent");
    content.innerHTML = `
      <div class="game-top"><div><div class="eyebrow">${isHost ? "Host view · live" : "Playing live as " + escapeHTML(playerName)}</div><h3 style="margin:8px 0 0">${escapeHTML(room.quiz?.title || "Live quiz")}</h3></div><div class="timer-ring" id="timerRing" aria-label="Time remaining">${secondsLeft}</div></div>
      <div class="progress"><i style="width:${((room.index + 1) / room.quiz.questions.length) * 100}%"></i></div>
      <div class="eyebrow">Question ${room.index + 1} <span class="muted">/ ${room.quiz.questions.length}</span></div>
      <div class="game-question">${escapeHTML(question.text)}</div>
      <div class="answer-grid">${question.options.map((option, index) => `<button class="game-answer" id="answer${index}" ${hasAnswered || isHost ? "disabled" : ""} onclick="submitAnswer(${index},true)"><span class="letter">${String.fromCharCode(65 + index)}</span>${escapeHTML(option)}</button>`).join("")}</div>
      <div class="feedback" id="feedback" aria-live="polite">${hasAnswered ? "Answer locked in. Watch the room for the next question." : isHost ? "You're hosting. Advance when the room is ready." : "Choose one answer before time runs out."}</div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:22px"><span class="muted small">${room.players.length} players in this room</span>${isHost ? `<button class="primary-btn" onclick="nextQuestion()">Next question&nbsp; →</button>` : `<button class="quiet-btn small-btn" onclick="go('join')">Leave game</button>`}</div>`;
    goBase("game");
    gameInterval = window.setInterval(() => {
      const ring = document.getElementById("timerRing");
      if (!ring || activeQuestionKey !== key) { clearInterval(gameInterval); return; }
      secondsLeft = secondsForQuestion(question);
      ring.textContent = secondsLeft;
      if (secondsLeft <= 8) ring.classList.add("urgent");
      if (secondsLeft === 0) {
        clearInterval(gameInterval);
        const feedback = document.getElementById("feedback");
        if (feedback && !hasAnswered) feedback.textContent = isHost ? "Time's up. Advancing…" : "Time's up. Waiting for the host…";
        if (isHost) window.setTimeout(() => nextQuestion(), 900);
      }
    }, 500);
  }

  async function refreshLiveRoom({ quiet = false } = {}) {
    if (!isLiveRoom() || refreshing) return;
    refreshing = true;
    try {
      const remoteRoom = await fetchRoomById(room.id);
      const priorKey = questionKey();
      hydrateRoom(remoteRoom);
      const nowKey = questionKey();
      if (isRoomFinished(room)) {
        if (document.getElementById("view-results")?.classList.contains("active") === false) showResults();
        return;
      }
      if (isRoomActive(room)) {
        if (document.getElementById("view-game")?.classList.contains("active") === false || nowKey !== priorKey || activeQuestionKey !== nowKey) renderLiveGame(currentRole() === "host");
      } else if (currentRole() === "host" && document.getElementById("view-host")?.classList.contains("active")) {
        renderLiveLobby();
      } else if (currentRole() === "player" && document.getElementById("view-game")?.classList.contains("active")) {
        renderWaitingRoom();
      }
    } catch (error) {
      if (!quiet) toast(error.message || "Couldn't refresh the live room.");
    } finally {
      refreshing = false;
    }
  }

  async function createLiveRoom(quiz) {
    const hostToken = uuid();
    const created = await rpc("create_quiz_room", { p_quiz: quiz, p_host_token: hostToken });
    if (!created?.room_id || !created?.room_code) throw new Error("The room was created but did not return a room code.");
    room = {remote: true, id: created.room_id, code: created.room_code, hostToken, quiz, players: []};
    const remoteRoom = await fetchRoomById(created.room_id);
    hydrateRoom(remoteRoom);
    saveLiveSession({ roomId: room.id, code: room.code, hostToken, quizTitle: room.quiz?.title });
    startLivePolling();
  }

  async function restoreLiveSession() {
    const saved = getLiveSession();
    if (!saved || isLiveRoom()) return false;
    try {
      room = {remote: true, id: saved.roomId, code: saved.code, hostToken: saved.hostToken, playerId: saved.playerId, playerToken: saved.playerToken};
      const remoteRoom = await fetchRoomById(saved.roomId);
      if (!remoteRoom) return false;
      hydrateRoom(remoteRoom);
      room.hostToken = saved.hostToken || null;
      room.playerId = saved.playerId || null;
      room.playerToken = saved.playerToken || null;
      playerName = saved.playerName || "You";
      startLivePolling();
      return true;
    } catch {
      return false;
    }
  }

  // Keep the original navigation implementation available so that live states
  // can render a specific view without reinitialising the local prototype UI.
  const goBase = window.go;

  window.go = function goLive(name) {
    if (name === "host" && isLiveRoom()) { renderLiveLobby(); goBase("host"); return; }
    if (name === "join" && isLiveRoom() && currentRole() === "player") {
      clearLivePolling();
      clearInterval(gameInterval);
      room = null;
      try { sessionStorage.removeItem(LIVE_SESSION_KEY); } catch {}
    }
    goBase(name);
  };

  window.hostThis = function hostThisLive(id) {
    currentQuizId = id;
    window.go("host");
    window.createRoom();
  };

  window.createRoom = async function createRoomLive() {
    const select = document.getElementById("hostQuizSelect");
    const quiz = quizzes.find((item) => item.id === select.value);
    if (!quiz) { toast("Create or select a quiz first."); return; }
    const errors = validateQuiz(quiz);
    if (errors.length) { toast("This quiz needs a little more editing first."); editQuiz(quiz.id); return; }
    currentQuizId = quiz.id;
    clearLivePolling();
    document.getElementById("hostStage").innerHTML = '<div class="muted">Opening your live room…</div>';
    try {
      await createLiveRoom(structuredClone(quiz));
      renderLiveLobby();
      toast("Live room ready. Share the code with your players.");
    } catch (error) {
      room = null;
      toast(error.message || "Couldn't open a live room.");
      renderHostSelect();
    }
  };

  window.renderLobby = function renderLobbyLive() {
    if (isLiveRoom()) { renderLiveLobby(); return; }
  };

  window.copyCode = function copyLiveCode() {
    const link = isLiveRoom() ? liveJoinUrl() : room?.code;
    if (!link) return;
    navigator.clipboard?.writeText(link).then(() => toast("Join link copied.")).catch(() => toast(`Room code: ${room.code}`));
  };

  window.toggleLock = function lockUnavailable() {
    toast("Room locking is handled by the live room service.");
  };

  window.removePlayer = function removeUnavailable() {
    toast("Live player removal is not enabled for this room.");
  };

  window.joinRoom = async function joinLiveRoom() {
    const code = document.getElementById("joinCode").value.trim().toUpperCase();
    const name = document.getElementById("playerName").value.trim();
    if (code.length < 4) { toast("Enter a valid room code."); return; }
    if (!name) { toast("Add a nickname to join."); document.getElementById("playerName").focus(); return; }
    try {
      const playerToken = uuid();
      const joined = await rpc("join_quiz_room", { p_code: code, p_name: name, p_player_token: playerToken });
      if (!joined?.room_id || !joined?.player_id) throw new Error("Could not establish a player session.");
      room = {remote:true, id:joined.room_id, code:joined.room_code, playerId:joined.player_id, playerToken, hostToken:null};
      const latestRoom = await fetchRoomById(joined.room_id);
      hydrateRoom(latestRoom);
      playerName = name;
      if (!room.playerId) throw new Error("You joined, but your player session could not be restored. Please rejoin once.");
      saveLiveSession({ roomId: room.id, code: room.code, playerId: room.playerId, playerToken, playerName: name, quizTitle: room.quiz?.title });
      startLivePolling();
      if (isRoomActive(room)) renderLiveGame(false);
      else { renderWaitingRoom(); toast("You're in! The host will start shortly."); }
    } catch (error) {
      toast(error.message || "Couldn't join that room.");
    }
  };

  window.startGame = async function startLiveGame() {
    if (!isLiveRoom() || currentRole() !== "host") return;
    try {
      await rpc("start_quiz_room", { p_room_id: room.id, p_host_token: room.hostToken });
      await refreshLiveRoom();
      if (isRoomActive(room)) renderLiveGame(true);
    } catch (error) {
      toast(error.message || "Couldn't start the quiz.");
    }
  };

  window.startPlayerGame = function startLivePlayerGame() {
    if (!isLiveRoom()) return;
    if (!isRoomActive(room)) { renderWaitingRoom(); return; }
    renderLiveGame(false);
  };

  window.renderGame = function renderGameLive(isHost) {
    if (isLiveRoom()) { renderLiveGame(Boolean(isHost)); return; }
  };

  window.submitAnswer = async function submitLiveAnswer(optionIndex) {
    if (!isLiveRoom() || currentRole() !== "player" || answerSubmitting) return;
    const key = questionKey();
    if (!key || answeredQuestionKey === key) return;
    answerSubmitting = true;
    document.querySelectorAll(".game-answer").forEach((button) => { button.disabled = true; });
    const feedback = document.getElementById("feedback");
    if (feedback) feedback.textContent = "Locking in your answer…";
    try {
      await rpc("submit_quiz_answer", {
        p_room_id: room.id,
        p_player_id: room.playerId,
        p_player_token: room.playerToken,
        p_option_index: optionIndex,
      });
      answeredQuestionKey = key;
      if (feedback) feedback.textContent = "Answer locked in. Watch the room for the next question.";
      if (soundOn) playTone();
      await refreshLiveRoom({ quiet: true });
    } catch (error) {
      document.querySelectorAll(".game-answer").forEach((button) => { button.disabled = false; });
      if (feedback) feedback.textContent = error.message || "Couldn't submit that answer. Try again.";
    } finally {
      answerSubmitting = false;
    }
  };

  window.nextQuestion = async function nextLiveQuestion() {
    if (!isLiveRoom() || currentRole() !== "host" || advancing) return;
    advancing = true;
    try {
      await rpc("advance_quiz_room", { p_room_id: room.id, p_host_token: room.hostToken });
      answeredQuestionKey = null;
      await refreshLiveRoom();
      if (isRoomFinished(room)) showResults();
      else if (isRoomActive(room)) renderLiveGame(true);
    } catch (error) {
      toast(error.message || "Couldn't advance the quiz.");
    } finally {
      advancing = false;
    }
  };

  window.showResults = async function showLiveResults() {
    clearInterval(gameInterval);
    if (isLiveRoom()) {
      try {
        hydrateRoom(await fetchRoomById(room.id));
      } catch {}
    }
    const sorted = [...(room?.players || [])].sort((a, b) => Number(b.score || 0) - Number(a.score || 0));
    document.getElementById("resultSubtitle").textContent = `${room?.quiz?.title || "Quiz"} · ${sorted.length} players · ${room?.quiz?.questions?.length || 0} questions`;
    document.getElementById("finalLeaderboard").innerHTML = sorted.length
      ? sorted.map((player, index) => `<div class="leader-row"><div class="leader-place">${String(index + 1).padStart(2, "0")}</div><div style="display:flex;align-items:center;gap:10px"><span class="avatar" style="background:${player.color || assignPlayerColor(index)}">${escapeHTML((player.name || "?")[0])}</span><strong>${escapeHTML(player.name || "Guest")}</strong>${index === 0 ? '<span class="eyebrow">Winner</span>' : ""}</div><div class="leader-score">${Number(player.score || 0).toLocaleString()} pts</div></div>`).join("")
      : '<p class="muted">No players finished this room.</p>';
    goBase("results");
  };

  window.replayQuiz = function replayLiveQuiz() {
    if (isLiveRoom()) {
      if (currentRole() !== "host") { goBase("join"); return; }
      clearLivePolling();
      room = null;
      createRoomLiveFromSelection();
      goBase("host");
      return;
    }
  };

  function createRoomLiveFromSelection() {
    document.getElementById("hostStage").innerHTML = '<div class="eyebrow">Your next great moment</div><h2 style="margin-top:15px">Ready when you are.</h2><p class="muted">Pick a quiz to create a room and invite your players.</p><div class="field" style="width:min(380px,100%);text-align:left"><label for="hostQuizSelect">Select a quiz</label><select id="hostQuizSelect"></select></div><button class="primary-btn" onclick="createRoom()">Create a room</button>';
    renderHostSelect();
    window.createRoom();
  }

  // Restore a tab refresh without making the user re-enter a room code. If the
  // room is currently active, move the player straight to the current question.
  window.addEventListener("load", async () => {
    const restored = await restoreLiveSession();
    if (!restored) return;
    if (isRoomFinished(room)) { showResults(); return; }
    if (isRoomActive(room)) renderLiveGame(currentRole() === "host");
    else if (currentRole() === "host") { goBase("host"); renderLiveLobby(); }
    else renderWaitingRoom();
  });
})();
