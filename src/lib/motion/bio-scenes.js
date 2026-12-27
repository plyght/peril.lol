const companies = {
  "semicentric.co": "semicentric",
  "ghost.ai": "ghost",
  "char.com": "char",
};

export function mount(bio) {
  const desktop = matchMedia(
    "(min-width: 768px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)",
  );
  let dispose;
  const update = () => {
    dispose?.();
    dispose = desktop.matches ? listen(bio) : undefined;
  };
  update();
  desktop.addEventListener("change", update);
  return () => {
    desktop.removeEventListener("change", update);
    dispose?.();
  };
}

function listen(bio) {
  const events = new AbortController();
  const options = { signal: events.signal };
  let active;
  let current;
  const exiting = new Set();
  let revision = 0;

  function clear(immediate = false) {
    revision++;
    active = undefined;
    document.removeEventListener("scroll", reset);
    if (!current) return;
    const { stage, art } = current;
    current = undefined;
    let exit;
    const remove = () => {
      exiting.delete(remove);
      exit?.cancel();
      art?.stop();
      stage.remove();
    };
    if (immediate) return remove();
    exit = art.leave();
    exiting.add(remove);
    exit.onfinish = remove;
  }

  async function enter(link) {
    const company = companies[link.hostname];
    if (!company || document.hidden || active === link) return;
    if (active) clear();
    active = link;
    document.addEventListener("scroll", reset, {
      ...options,
      once: true,
      passive: true,
    });
    const token = ++revision;
    try {
      const { play } = await import("./link-art");
      if (token !== revision) return;
      const stage = document.createElement("div");
      stage.dataset.backdropScene = "company";
      stage.dataset.company = company;
      stage.setAttribute("aria-hidden", "true");
      document.body.append(stage);
      current = { stage };
      current.art = play(stage, company, () => {
        if (current?.stage === stage) clear(true);
      });
    } catch {
      if (token === revision) clear(true);
    }
  }

  const reset = () => {
    clear(true);
    for (const remove of exiting) remove();
  };
  for (const link of bio.querySelectorAll("a")) {
    const exit = () => {
      if (active === link) clear();
    };
    link.addEventListener(
      "pointerenter",
      (e) => {
        if (e.pointerType !== "touch") enter(link);
      },
      options,
    );
    link.addEventListener("pointerleave", exit, options);
    link.addEventListener("pointercancel", exit, options);
    link.addEventListener(
      "focus",
      () => {
        if (link.matches(":focus-visible")) enter(link);
      },
      options,
    );
    link.addEventListener("blur", exit, options);
  }
  document.addEventListener("visibilitychange", reset, options);
  window.addEventListener("resize", reset, options);
  window.addEventListener("pagehide", reset, options);
  return () => {
    events.abort();
    reset();
  };
}
