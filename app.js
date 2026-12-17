/* Ashcroft Motors — shared transport and job stages.
   Every booking and every move of the job card is published to one channel.
   The customer's track page and the workshop's bay board read the same stream. */
(function (global) {
  "use strict";

  var CHANNEL = "am-bay-z2x0dxhy2pryy3ryrbd5nkkg3wai";
  var TOPIC = "https://ntfy.envs.net/" + CHANNEL;

  var STAGES = [
    { key: "requested", board: "Waiting to be booked in", short: "Requested",
      track: "Your request is on the board. The workshop books it into the ramp and it moves on from there." },
    { key: "booked", board: "Booked in", short: "Booked in",
      track: "The slot is held. Bring the car in your drop-off window and leave the keys at the desk." },
    { key: "bay", board: "In the bay", short: "In the bay",
      track: "It is on the ramp now. Nothing needed from you." },
    { key: "wheels", board: "Wheels off", short: "Wheels off",
      track: "Wheels are off and it is up on the ramp. This is the part that takes the longest." },
    { key: "parts", board: "Waiting on parts", short: "On parts",
      track: "Waiting on a part. It moves on the moment the part is on the shelf." },
    { key: "ready", board: "Ready for collection", short: "Ready",
      track: "Ready for collection. The keys are at the desk and the job card is closed off." },
    { key: "collected", board: "Collected", short: "Collected",
      track: "Collected. Job card closed, invoice sent." }
  ];

  function stageIndex(key) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].key === key) return i;
    return 0;
  }

  function publish(event) {
    return fetch(TOPIC, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(event)
    }).then(function (r) {
      if (!r.ok) throw new Error("bay " + r.status);
      return true;
    });
  }

  function subscribe(onEvent) {
    var es = new EventSource(TOPIC + "/sse?since=all");
    es.onmessage = function (m) {
      var envelope, payload;
      try { envelope = JSON.parse(m.data); } catch (e) { return; }
      if (!envelope || !envelope.message) return;
      try { payload = JSON.parse(envelope.message); } catch (e) { return; }
      if (!payload || !payload.t) return;
      payload.at = payload.at || envelope.time * 1000;
      onEvent(payload);
    };
    return es;
  }

  /* Nothing a stranger types reaches the relay in full. The board only has to
     prove that a request arrived, so the number travels as its last three. */
  function maskPhone(raw) {
    var d = String(raw == null ? "" : raw).replace(/\D/g, "");
    return d.length >= 3 ? "sample \u00b7\u00b7\u00b7" + d.slice(-3) : "sample";
  }

  function ref() {
    var alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 5; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
    return "AM-" + s;
  }

  function clock(ms) {
    var d = new Date(ms), h = d.getHours(), m = d.getMinutes();
    var ap = h >= 12 ? "pm" : "am";
    h = h % 12 || 12;
    return h + ":" + (m < 10 ? "0" + m : m) + " " + ap;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  global.AM = { publish: publish, subscribe: subscribe, ref: ref, clock: clock, esc: esc, maskPhone: maskPhone,
                STAGES: STAGES, stageIndex: stageIndex, CHANNEL: CHANNEL };
})(window);
