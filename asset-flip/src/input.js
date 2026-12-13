export function createDesktopInput() {
  const keys = new Set();
  let jump = false;

  function typing(event) {
    const tag = event.target?.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  }

  document.addEventListener("keydown", (event) => {
    if (typing(event)) return;
    if (event.code === "Space" || event.code.startsWith("Arrow")) event.preventDefault();
    const fresh = !event.repeat && !keys.has(event.code);
    keys.add(event.code);
    if (fresh && event.code === "Space") jump = true;
  });
  document.addEventListener("keyup", (event) => keys.delete(event.code));

  return {
    read() {
      let moveX = 0;
      let moveZ = 0;
      if (keys.has("KeyA") || keys.has("ArrowLeft")) moveX -= 1;
      if (keys.has("KeyD") || keys.has("ArrowRight")) moveX += 1;
      if (keys.has("KeyW") || keys.has("ArrowUp")) moveZ += 1;
      if (keys.has("KeyS") || keys.has("ArrowDown")) moveZ -= 1;
      const sample = {
        moveX,
        moveZ,
        sprint: keys.has("ShiftLeft") || keys.has("ShiftRight"),
        jump,
        yaw: 0,
        pitch: 0,
      };
      jump = false;
      return sample;
    },
  };
}

export function createPhoneInput(root) {
  const stick = root.querySelector("#stick");
  const knob = root.querySelector("#knob");
  const look = root.querySelector("#look");
  const jumpBtn = root.querySelector("#jump");
  let moveX = 0;
  let moveZ = 0;
  let sprint = false;
  let jump = false;
  let yaw = 0;
  let pitch = 0;
  let stickId = null;
  let lookId = null;
  let lastX = 0;
  let lastY = 0;

  function placeKnob(x, y) {
    knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
  }

  function moveFrom(event) {
    const rect = stick.getBoundingClientRect();
    const max = rect.width * 0.34;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const len = Math.hypot(dx, dy) || 1;
    const clamp = Math.min(1, max / len);
    moveX = (dx * clamp) / max;
    moveZ = -(dy * clamp) / max;
    sprint = Math.hypot(moveX, moveZ) > 0.92;
    placeKnob(dx * clamp, dy * clamp);
  }

  function endStick(event) {
    if (event.pointerId !== stickId) return;
    stickId = null;
    moveX = 0;
    moveZ = 0;
    sprint = false;
    placeKnob(0, 0);
  }

  stick.addEventListener("pointerdown", (event) => {
    stick.setPointerCapture(event.pointerId);
    stickId = event.pointerId;
    moveFrom(event);
  });
  stick.addEventListener("pointermove", (event) => {
    if (event.pointerId === stickId) moveFrom(event);
  });
  stick.addEventListener("pointerup", endStick);
  stick.addEventListener("pointercancel", endStick);

  look.addEventListener("pointerdown", (event) => {
    look.setPointerCapture(event.pointerId);
    lookId = event.pointerId;
    lastX = event.clientX;
    lastY = event.clientY;
  });
  look.addEventListener("pointermove", (event) => {
    if (event.pointerId !== lookId) return;
    yaw -= (event.clientX - lastX) * 0.0048;
    pitch -= (event.clientY - lastY) * 0.0038;
    lastX = event.clientX;
    lastY = event.clientY;
  });
  look.addEventListener("pointerup", (event) => {
    if (event.pointerId === lookId) lookId = null;
  });
  look.addEventListener("pointercancel", (event) => {
    if (event.pointerId === lookId) lookId = null;
  });

  jumpBtn.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    jump = true;
  });

  return {
    read() {
      const sample = { moveX, moveZ, sprint, jump, yaw, pitch };
      jump = false;
      yaw = 0;
      pitch = 0;
      return sample;
    },
  };
}
