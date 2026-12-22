import frames from "../../../public/motion/frames/index.json";

const storageKey = "peril-darkroom-frame";

export const frameSources = frames.map(({ id, src }) => [id, src]);

function lastFrame() {
  try {
    const name = sessionStorage.getItem(storageKey);
    const index = frames.findIndex(({ id }) => id === name);
    if (index >= 0) return index;
  } catch {}
  return 0;
}

export function mount(stage) {
  if (!frames.length) {
    stage.dataset.scene = "off";
    return () => {};
  }
  const opening = lastFrame();
  const button = document.createElement("button");
  button.type = "button";
  button.title = "Next photograph";
  button.setAttribute("aria-label", "Next photograph");
  stage.append(button);
  const sidebar = stage.parentElement;
  const controller = new AbortController();
  const { signal } = controller;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let current = -1;
  let requested = opening;
  let serial = 0;
  function display(image, index) {
    const { hue, secondary } = frames[index];
    image.alt = "";
    image.draggable = false;
    sidebar.style.setProperty("--frame-hue", hue);
    sidebar.style.setProperty("--frame-secondary", secondary);
    image.dataset.motion = "darkroom";
    const previous = button.lastElementChild;
    if (reduced.matches) {
      button.replaceChildren(image);
      return;
    }
    button.append(image);
    const fade = image.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: previous ? 380 : 480,
      easing: "cubic-bezier(.25,.1,.25,1)",
    });
    fade.onfinish = () => previous?.remove();
  }

  async function preview() {
    const image = new Image();
    image.src = frames[opening].preview;
    try {
      await image.decode();
      if (!signal.aborted && current === -1 && requested === opening)
        display(image, opening);
    } catch {}
  }
  const timer = setTimeout(preview, 160);
  async function show(index) {
    const request = ++serial;
    requested = (index + frames.length) % frames.length;
    for (let offset = 0; offset < frames.length; offset++) {
      const next = (requested + offset) % frames.length;
      if (next === current) {
        requested = current;
        return;
      }
      const image = new Image();
      image.fetchPriority = "high";
      image.src = frames[next].src;
      try {
        await image.decode();
      } catch {
        if (signal.aborted || request !== serial) return;
        continue;
      }
      if (signal.aborted || request !== serial) return;
      clearTimeout(timer);
      current = requested = next;
      display(image, next);
      try {
        sessionStorage.setItem(storageKey, frames[next].id);
      } catch {}
      button.setAttribute(
        "aria-label",
        frames[current].alt + ". Next photograph",
      );
      return;
    }
    clearTimeout(timer);
    if (!button.childElementCount) stage.dataset.scene = "off";
  }

  button.addEventListener("click", () => show(requested + 1), { signal });
  stage.addEventListener(
    "keydown",
    (event) => {
      if (event.altKey || event.metaKey || event.ctrlKey) return;
      const next = {
        ArrowRight: requested + 1,
        ArrowLeft: requested - 1,
        Home: 0,
        End: frames.length - 1,
      };
      if (!Object.hasOwn(next, event.key)) return;
      event.preventDefault();
      void show(next[event.key]);
    },
    { signal },
  );
  reduced.addEventListener(
    "change",
    () => {
      if (reduced.matches)
        for (const animation of button.getAnimations({ subtree: true }))
          animation.finish();
    },
    { signal },
  );
  void show(opening);
  return () => {
    controller.abort();
    clearTimeout(timer);
    sidebar.style.removeProperty("--frame-hue");
    sidebar.style.removeProperty("--frame-secondary");
    for (const animation of button.getAnimations({ subtree: true }))
      animation.cancel();
    button.remove();
  };
}
