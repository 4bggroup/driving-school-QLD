"use strict";

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const scenePanels = [...document.querySelectorAll("[data-scene]")];
const pageProgress = document.querySelector(".page-progress");
const backToTop = document.querySelector(".back-top");
const journeyRail = document.querySelector(".journey ol");
const journeyStops = [...journeyRail.querySelectorAll("a")].map(link => document.getElementById(link.hash.slice(1)));
const trackingLinks = [...document.querySelectorAll("#site-nav a, .journey a")];
const trackedSections = [...new Set(trackingLinks.map(link => link.hash))]
  .map(hash => document.getElementById(hash.slice(1)))
  .filter(Boolean)
  .sort((a, b) => a.offsetTop - b.offsetTop);

// Each phase carries either a route or a stationary beat at the last position.
const sceneTimelines = {
  bay: [
    { label: "Approach the bay", duration: 2900, route: "approach", easing: "brake" },
    { label: "Pause beside the bay", duration: 850 },
    { label: "Turn into the space", duration: 3150, route: "turn", easing: "smooth" },
    { label: "Parked inside the bay", duration: 1800 }
  ],
  intersection: [
    { label: "Approach on red", duration: 2600, route: "approach", easing: "brake", signal: "red" },
    { label: "Wait at the red light", duration: 1500, signal: "red" },
    { label: "Green light", duration: 650, signal: "green" },
    { label: "Take the left turn", duration: 3050, route: "turn", easing: "smooth", signal: "green" },
    { label: "Clear of the intersection", duration: 1450, signal: "green" }
  ],
  roundabout: [
    { label: "Slow at the entry", duration: 2250, route: "approach", easing: "brake" },
    { label: "Check the entry", duration: 900 },
    { label: "Follow the curve", duration: 3350, route: "circle", easing: "enter" },
    { label: "Take the exit", duration: 3000, route: "exit", easing: "brake" },
    { label: "Clear of the roundabout", duration: 1450 }
  ],
  parallel: [
    { label: "Pull forward past the space", duration: 3050, route: "approach", easing: "brake" },
    { label: "Stop and set up", duration: 950 },
    { label: "Reverse into the space", duration: 3950, route: "reverse", easing: "smooth", reverse: true },
    { label: "Straighten and centre", duration: 1200, route: "straighten", easing: "smooth" },
    { label: "Parked beside the kerb", duration: 1650 }
  ]
};

const easing = {
  brake: progress => progress * (2 - progress),
  smooth: progress => progress * progress * (3 - 2 * progress),
  enter: progress => progress * progress * (2 - progress)
};

function positionOn(route, progress, reverse) {
  const distance = route.length * progress;
  const point = route.path.getPointAtLength(distance);
  const before = route.path.getPointAtLength(Math.max(0, distance - .75));
  const after = route.path.getPointAtLength(Math.min(route.length, distance + .75));
  const heading = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI + (reverse ? 180 : 0);
  return `translate(${point.x.toFixed(2)} ${point.y.toFixed(2)}) rotate(${heading.toFixed(2)})`;
}

function prepareScene(panel) {
  const routes = new Map([...panel.querySelectorAll("[data-route]")].map(path => [
    path.dataset.route,
    { path, length: path.getTotalLength(), drawn: -1 }
  ]));
  const vehicle = panel.querySelector("[data-scene-vehicle]");
  let previousPosition = vehicle.getAttribute("transform");
  let time = 0;
  const phases = sceneTimelines[panel.dataset.scene].map(phase => {
    const route = routes.get(phase.route);
    const item = { ...phase, route, start: time, end: time + phase.duration, position: previousPosition };
    if (route) previousPosition = positionOn(route, 1, phase.reverse);
    time = item.end;
    return item;
  });

  return {
    panel, vehicle, routes, phases,
    control: panel.querySelector("[data-scene-toggle]"),
    controlText: panel.querySelector("[data-scene-toggle] small"),
    step: panel.querySelector("[data-scene-step]"),
    progress: panel.querySelector("[data-scene-progress]"),
    time: 0, duration: time, currentPhase: -1, paused: motionPreference.matches, visible: false
  };
}

function drawScene(scene) {
  const phaseIndex = scene.phases.findIndex(phase => scene.time < phase.end);
  const phase = scene.phases[phaseIndex];
  const fraction = (scene.time - phase.start) / phase.duration;
  const distance = easing[phase.easing]?.(fraction) ?? fraction;

  if (phaseIndex !== scene.currentPhase) {
    scene.currentPhase = phaseIndex;
    scene.step.textContent = phase.label;
    if (phase.signal) scene.panel.dataset.signalState = phase.signal;
  }

  const position = phase.route ? positionOn(phase.route, distance, phase.reverse) : phase.position;
  scene.vehicle.setAttribute("transform", position);
  const lead = scene.time / 285;
  const tail = (scene.duration - scene.time) / 340;
  scene.vehicle.style.opacity = scene.time === 0 ? "1" : Math.min(1, .33 + lead * .67, tail).toFixed(3);
  scene.progress.style.transform = `scaleX(${(scene.time / scene.duration).toFixed(4)})`;

  for (const route of scene.routes.values()) {
    const routeIndex = scene.phases.findIndex(item => item.route === route);
    const drawn = routeIndex < phaseIndex ? 1 : routeIndex === phaseIndex ? distance : 0;
    if (route.drawn !== drawn) {
      route.path.setAttribute("stroke-dashoffset", (1 - drawn).toFixed(4));
      route.drawn = drawn;
    }
  }
}

const illustratedScenes = new Map();
const playingScenes = new Set();
let frameId = 0;
let previousFrame;

function animateScenes(now) {
  frameId = 0;
  const elapsed = previousFrame === undefined ? 0 : Math.max(0, now - previousFrame);
  previousFrame = now;

  for (const scene of playingScenes) {
    scene.time = (scene.time + elapsed) % scene.duration;
    drawScene(scene);
  }
  if (playingScenes.size) frameId = requestAnimationFrame(animateScenes);
}

function updateScenePlayback(scene) {
  scene.control.dataset.paused = String(scene.paused);
  scene.controlText.textContent = scene.paused ? "Play animation" : "Pause animation";
  if (scene.paused || !scene.visible || document.hidden || scene.panel.closest("[hidden]")) {
    playingScenes.delete(scene);
  } else {
    playingScenes.add(scene);
  }
  if (playingScenes.size && !frameId) {
    previousFrame = undefined;
    frameId = requestAnimationFrame(animateScenes);
  } else if (!playingScenes.size && frameId) {
    cancelAnimationFrame(frameId);
    frameId = 0;
  }
}

for (const panel of scenePanels) {
  const firstPath = panel.querySelector("[data-route]");
  if (!firstPath || typeof firstPath.getPointAtLength !== "function") continue;
  const scene = prepareScene(panel);
  illustratedScenes.set(panel, scene);
  drawScene(scene);
  updateScenePlayback(scene);
  panel.querySelector("[data-scene-controls]").hidden = false;

  scene.control.addEventListener("click", () => {
    scene.paused = !scene.paused;
    updateScenePlayback(scene);
  });
  panel.querySelector("[data-scene-replay]").addEventListener("click", () => {
    scene.time = 0;
    scene.paused = false;
    drawScene(scene);
    updateScenePlayback(scene);
  });
}

const demoTabs = document.querySelector("[data-demo-tabs]");
const demoTabButtons = [...demoTabs.querySelectorAll("[data-demo-tab]")];
const demoPanels = [...document.querySelectorAll("[data-demo-panel]")];

function selectDemo(key, animate = true) {
  for (const tab of demoTabButtons) {
    const selected = tab.dataset.demoTab === key;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  }
  for (const panel of demoPanels) {
    const selected = panel.dataset.demoPanel === key;
    const wasHidden = panel.hidden;
    panel.hidden = !selected;
    const scene = illustratedScenes.get(panel.querySelector("[data-scene]"));
    if (scene) updateScenePlayback(scene);

    for (const effect of panel.getAnimations()) effect.cancel();
    if (selected && wasHidden && animate && !motionPreference.matches) {
      panel.animate([{ opacity: .45, transform: "translateY(5px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 260, easing: "cubic-bezier(.2,.72,.24,1)" });
    }
  }
}

for (const panel of demoPanels) {
  panel.setAttribute("role", "tabpanel");
  panel.tabIndex = 0;
}
selectDemo(demoTabButtons[0].dataset.demoTab, false);
demoTabs.hidden = false;

demoTabs.addEventListener("click", event => {
  const tab = event.target.closest("[data-demo-tab]");
  if (tab) selectDemo(tab.dataset.demoTab);
});
demoTabs.addEventListener("keydown", event => {
  const index = demoTabButtons.indexOf(event.target);
  const lastIndex = demoTabButtons.length - 1;
  let next;
  switch (event.key) {
    case "ArrowLeft": next = index <= 0 ? lastIndex : index - 1; break;
    case "ArrowRight": next = index >= lastIndex ? 0 : index + 1; break;
    case "ArrowUp": next = (index - 2 + demoTabButtons.length) % demoTabButtons.length; break;
    case "ArrowDown": next = (index + 2) % (lastIndex + 1); break;
    case "Home": next = 0; break;
    case "End": next = lastIndex; break;
    default: return;
  }
  if (index < 0) return;

  event.preventDefault();
  const tab = demoTabButtons[next];
  selectDemo(tab.dataset.demoTab);
  tab.focus();
});
document.querySelectorAll("[data-scene-link]").forEach(link => {
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    selectDemo(link.dataset.sceneLink, false);
  });
});

if ("IntersectionObserver" in window) {
  const visibilityObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const scene = illustratedScenes.get(entry.target);
      scene.visible = entry.intersectionRatio >= .16;
      updateScenePlayback(scene);
    }
  }, { threshold: .16 });

  for (const panel of illustratedScenes.keys()) visibilityObserver.observe(panel);

  if (!motionPreference.matches) {
    const entranceObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target;
        entranceObserver.unobserve(element);
        if (motionPreference.matches || element.contains(document.activeElement)) continue;
        const frames = element.querySelector("a[href], button, input, select")
          ? [{ opacity: .62 }, { opacity: 1 }]
          : [{ opacity: .48, transform: "translateY(18px)" }, { opacity: 1, transform: "translateY(0)" }];
        element.animate(frames, {
          duration: 620,
          delay: Number(element.dataset.delay || 0),
          easing: "cubic-bezier(.21,.76,.26,1)",
          fill: "backwards"
        });
      }
    }, { threshold: .12 });
    document.querySelectorAll("[data-reveal]").forEach(element => entranceObserver.observe(element));
  }
} else {
  for (const scene of illustratedScenes.values()) {
    scene.visible = true;
    updateScenePlayback(scene);
  }
}

document.addEventListener("visibilitychange", () => {
  illustratedScenes.forEach(updateScenePlayback);
});

motionPreference.addEventListener("change", event => {
  if (!event.matches) return;
  for (const scene of illustratedScenes.values()) {
    scene.paused = true;
    updateScenePlayback(scene);
  }
});

let scrollQueued = false;
let markedSection = "";

function updateScrollState() {
  const pageLength = document.documentElement.scrollHeight - window.innerHeight;
  const readThrough = pageLength > 0 ? Math.min(1, window.scrollY / pageLength) : 0;
  pageProgress.style.setProperty("--read-through", readThrough);
  backToTop.hidden = window.scrollY < 690;
  const active = trackedSections.findLast(section => section.getBoundingClientRect().top <= 170);
  if (active && active.id !== markedSection) {
    markedSection = active.id;
    const completedStops = journeyStops.filter(stop => stop.getBoundingClientRect().top <= 170).length;
    journeyRail.style.setProperty("--journey-progress", completedStops / journeyStops.length);
    for (const link of trackingLinks) {
      if (link.hash === "#" + markedSection) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  }
  scrollQueued = false;
}

function queueScrollState() {
  if (scrollQueued) return;
  scrollQueued = true;
  requestAnimationFrame(updateScrollState);
}

window.addEventListener("scroll", queueScrollState, { passive: true });
window.addEventListener("resize", queueScrollState);
updateScrollState();
