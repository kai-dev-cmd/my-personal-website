document.documentElement.classList.remove("no-js");

const root = document.documentElement;
const topbar = document.querySelector("#topbar");
const introTrack = document.querySelector("#home");
const aboutTrack = document.querySelector("#about");
const projectsSection = document.querySelector("#projects");
const contactSection = document.querySelector("#email");
const origamiSequence = document.querySelector(".origami-sequence");
const origamiFrame = document.querySelector("#origami-frame");
const origamiStatus = document.querySelector("#origami-status");
const origamiFrameNumber = document.querySelector("#origami-frame-number");
const navigationLinks = [...document.querySelectorAll("[data-scroll-target]")];
const copyEmailButton = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const emailAddress = "kzrsmn@proton.me";
const origamiFrameNumbers = Array.from(
    { length: 14 },
    (_, index) => 14 - index
);
const origamiSources = new Map(
    origamiFrameNumbers.map((frameNumber) => [
        frameNumber,
        `assets/frames/frame-${frameNumber}.png`
    ])
);
const origamiFrameScales = new Map([
    [13, 0.8],
    [12, 0.78],
    [11, 0.74],
    [10, 0.78],
    [6, 0.8],
    [5, 0.78],
    [4, 0.76],
    [3, 0.78],
    [2, 0.76],
    [1, 0.72]
]);

let storyFrame = null;
let copyResetTimer = null;
let origamiReady = false;
let currentOrigamiFrame = 14;
let lastWorkingSource = origamiSources.get(14);
const availableOrigamiFrames = new Set([14]);

function clamp(value, minimum = 0, maximum = 1) {
    return Math.min(Math.max(value, minimum), maximum);
}

function progressBetween(value, start, end) {
    if (end === start) {
        return value >= end ? 1 : 0;
    }

    return clamp((value - start) / (end - start));
}

function smoothStep(value) {
    const progress = clamp(value);
    return progress * progress * (3 - 2 * progress);
}

function rangeProgress(value, start, end) {
    return smoothStep(progressBetween(value, start, end));
}

function preloadOrigamiFrame(frameNumber) {
    return new Promise((resolve) => {
        const image = new Image();
        const source = origamiSources.get(frameNumber);

        image.decoding = "async";
        image.onload = () => {
            availableOrigamiFrames.add(frameNumber);
            resolve(true);
        };
        image.onerror = () => resolve(false);
        image.src = source;
    });
}

async function prepareOrigamiSequence() {
    await Promise.all(origamiFrameNumbers.map(preloadOrigamiFrame));

    origamiReady = true;
    origamiSequence.classList.add("is-ready");
    origamiStatus.textContent = "Scroll to unfold";
    scheduleStoryUpdate();
}

function closestAvailableFrame(requestedFrame) {
    if (availableOrigamiFrames.has(requestedFrame)) {
        return requestedFrame;
    }

    return [...availableOrigamiFrames].reduce((closest, frameNumber) => {
        const currentDistance = Math.abs(frameNumber - requestedFrame);
        const closestDistance = Math.abs(closest - requestedFrame);

        return currentDistance < closestDistance ? frameNumber : closest;
    }, currentOrigamiFrame);
}

function showOrigamiFrame(requestedFrame) {
    if (!origamiReady) {
        return;
    }

    const frameNumber = closestAvailableFrame(requestedFrame);

    if (frameNumber === currentOrigamiFrame) {
        return;
    }

    const source = origamiSources.get(frameNumber);

    currentOrigamiFrame = frameNumber;
    lastWorkingSource = source;
    root.style.setProperty(
        "--frame-scale",
        origamiFrameScales.get(frameNumber) ?? 1
    );
    origamiFrame.src = source;
    origamiFrameNumber.textContent = String(frameNumber).padStart(2, "0");
}

function setCurrentNavigation(chapterId) {
    navigationLinks.forEach((link) => {
        const isCurrent = link.dataset.scrollTarget === chapterId;

        if (isCurrent) {
            link.setAttribute("aria-current", "true");
        } else {
            link.removeAttribute("aria-current");
        }
    });
}

function updateCurrentChapter(scrollPosition) {
    const probe = scrollPosition + window.innerHeight * 0.32;
    const chapters = [
        introTrack,
        aboutTrack,
        projectsSection,
        contactSection
    ];
    let currentChapter = "home";

    chapters.forEach((chapter) => {
        if (probe >= chapter.offsetTop) {
            currentChapter = chapter.id;
        }
    });

    setCurrentNavigation(currentChapter);
}

function updateStory() {
    storyFrame = null;

    const scrollPosition = window.scrollY;
    const viewportHeight = window.innerHeight;

    topbar.classList.toggle("is-scrolled", scrollPosition > 24);
    updateCurrentChapter(scrollPosition);

    if (reducedMotion.matches) {
        return;
    }

    const heroTravel = Math.max(
        1,
        introTrack.offsetHeight - viewportHeight
    );
    const heroProgress = progressBetween(
        scrollPosition,
        introTrack.offsetTop,
        introTrack.offsetTop + heroTravel
    );
    const sequenceProgress = clamp(heroProgress / 0.88);
    const sequenceIndex = Math.round(sequenceProgress * 13);
    const requestedFrame = 14 - sequenceIndex;
    const heroExit = rangeProgress(heroProgress, 0.92, 1);
    const cueExit = rangeProgress(heroProgress, 0.02, 0.18);

    showOrigamiFrame(requestedFrame);

    root.style.setProperty(
        "--origami-opacity",
        (1 - heroExit * 0.35).toFixed(3)
    );
    root.style.setProperty(
        "--origami-scale",
        (1 - heroExit * 0.025).toFixed(4)
    );
    root.style.setProperty("--origami-y", `${heroExit * -20}px`);
    root.style.setProperty(
        "--scroll-cue-opacity",
        (1 - cueExit).toFixed(3)
    );

    const aboutProgress = progressBetween(
        scrollPosition,
        aboutTrack.offsetTop - viewportHeight * 0.12,
        aboutTrack.offsetTop + viewportHeight * 0.78
    );
    const storyExit = rangeProgress(
        scrollPosition,
        projectsSection.offsetTop - viewportHeight * 0.78,
        projectsSection.offsetTop - viewportHeight * 0.28
    );
    const identityReveal = rangeProgress(aboutProgress, 0.13, 0.52);
    const aboutReveal = rangeProgress(aboutProgress, 0.42, 0.82);

    root.style.setProperty("--identity-opacity", identityReveal.toFixed(3));
    root.style.setProperty(
        "--identity-shift",
        `${(1 - identityReveal) * 24}px`
    );
    root.style.setProperty("--about-opacity", aboutReveal.toFixed(3));
    root.style.setProperty(
        "--about-shift",
        `${(1 - aboutReveal) * 28}px`
    );
    root.style.setProperty(
        "--story-opacity",
        (1 - storyExit).toFixed(3)
    );
}

function scheduleStoryUpdate() {
    if (storyFrame !== null) {
        return;
    }

    storyFrame = window.requestAnimationFrame(updateStory);
}

function getNavigationDestination(chapterId) {
    const topbarHeight = topbar.offsetHeight;

    if (chapterId === "about" && !reducedMotion.matches) {
        return aboutTrack.offsetTop + window.innerHeight * 0.74;
    }

    const chapter = document.querySelector(`#${chapterId}`);

    if (!chapter) {
        return 0;
    }

    return Math.max(0, chapter.offsetTop - topbarHeight + 1);
}

function navigateToChapter(event) {
    const chapterId = event.currentTarget.dataset.scrollTarget;

    if (!chapterId) {
        return;
    }

    event.preventDefault();
    window.scrollTo({
        top: getNavigationDestination(chapterId),
        behavior: reducedMotion.matches ? "auto" : "smooth"
    });

    window.history.replaceState(null, "", `#${chapterId}`);
}

function navigateToInitialHash() {
    const chapterId = window.location.hash.slice(1);

    if (!chapterId || !document.querySelector(`#${chapterId}`)) {
        return;
    }

    window.scrollTo({
        top: getNavigationDestination(chapterId),
        behavior: "auto"
    });
}

function resetCopyStatus() {
    if (copyResetTimer !== null) {
        window.clearTimeout(copyResetTimer);
        copyResetTimer = null;
    }

    copyEmailButton.textContent = "Copy email";
    copyStatus.textContent = "";
}

async function copyEmail() {
    resetCopyStatus();

    try {
        if (!navigator.clipboard?.writeText) {
            throw new Error("Clipboard API unavailable");
        }

        await navigator.clipboard.writeText(emailAddress);
        copyEmailButton.textContent = "Copied";
        copyStatus.textContent = "Email address copied.";
    } catch {
        copyEmailButton.textContent = "Select email";
        copyStatus.textContent =
            "Copy is unavailable. Select the email address above.";
    }

    copyResetTimer = window.setTimeout(resetCopyStatus, 2600);
}

navigationLinks.forEach((link) => {
    link.addEventListener("click", navigateToChapter);
});

copyEmailButton.addEventListener("click", copyEmail);

origamiFrame.addEventListener("error", () => {
    origamiFrame.src = lastWorkingSource;
});

window.addEventListener("scroll", scheduleStoryUpdate, { passive: true });
window.addEventListener("resize", scheduleStoryUpdate);
window.addEventListener("orientationchange", scheduleStoryUpdate);

reducedMotion.addEventListener("change", () => {
    root.style.removeProperty("--origami-opacity");
    root.style.removeProperty("--origami-scale");
    root.style.removeProperty("--origami-y");
    root.style.removeProperty("--scroll-cue-opacity");
    root.style.removeProperty("--identity-opacity");
    root.style.removeProperty("--identity-shift");
    root.style.removeProperty("--about-opacity");
    root.style.removeProperty("--about-shift");
    root.style.removeProperty("--story-opacity");
    scheduleStoryUpdate();
});

window.addEventListener("load", () => {
    navigateToInitialHash();
    scheduleStoryUpdate();
});

prepareOrigamiSequence();
scheduleStoryUpdate();
