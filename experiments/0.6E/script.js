document.documentElement.classList.remove("no-js");

const root = document.documentElement;
const topbar = document.querySelector("#topbar");
const introTrack = document.querySelector("#home");
const aboutSection = document.querySelector("#about");
const projectsSection = document.querySelector("#projects");
const contactSection = document.querySelector("#email");
const wordGrid = document.querySelector(".word-grid");
const portraitImage = document.querySelector(".portrait-image");
const wordLetters = [...document.querySelectorAll("[data-word-index]")].sort(
    (first, second) =>
        Number(first.dataset.wordIndex) - Number(second.dataset.wordIndex)
);
const worldDestinations = [
    ...document.querySelectorAll("[data-destination-index]")
].sort(
    (first, second) =>
        Number(first.dataset.destinationIndex) -
        Number(second.dataset.destinationIndex)
);
const navigationLinks = [...document.querySelectorAll("[data-scroll-target]")];
const copyEmailButton = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const emailAddress = "kzrsmn@proton.me";
const portraitFrameSources = Array.from(
    { length: 6 },
    (_, index) => `assets/images/profile-stage/frame-${index + 1}.png`
);

let storyFrame = null;
let copyResetTimer = null;
let letterGeometry = [];
let portraitFramesReady = false;
let currentPortraitFrame = 1;
let lastPortraitSource = portraitFrameSources[0];

function preloadPortraitFrame(source) {
    return new Promise((resolve) => {
        const image = new Image();

        image.decoding = "async";
        image.onload = () => resolve(true);
        image.onerror = () => resolve(false);
        image.src = source;
    });
}

async function preparePortraitFrames() {
    await Promise.all(portraitFrameSources.map(preloadPortraitFrame));
    portraitFramesReady = true;
    scheduleStoryUpdate();
}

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

function interpolate(start, end, progress) {
    return start + (end - start) * progress;
}

function getPortraitStageRect() {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const heightLimit = viewportWidth <= 700 ? 0.72 : 0.84;
    const height = Math.min(viewportHeight * heightLimit, 840);
    const width = height * (4 / 3);

    return {
        x: (viewportWidth - width) / 2,
        y: viewportHeight - height + (viewportWidth <= 700 ? 12 : 26),
        width,
        height
    };
}

function measureLetterGeometry() {
    if (!wordGrid || wordLetters.length !== worldDestinations.length) {
        return;
    }

    const gridRect = wordGrid.getBoundingClientRect();

    letterGeometry = wordLetters.map((letter, index) => {
        const destination = worldDestinations[index];
        const destinationRect = destination.getBoundingClientRect();
        const sourceX =
            gridRect.left + letter.offsetLeft + letter.offsetWidth / 2;
        const sourceY =
            gridRect.top + letter.offsetTop + letter.offsetHeight / 2;
        const destinationX =
            destinationRect.left + destinationRect.width / 2;
        const destinationY =
            destinationRect.top + destinationRect.height / 2;
        const sourceFontSize = parseFloat(
            window.getComputedStyle(letter).fontSize
        );
        const destinationFontSize = parseFloat(
            window.getComputedStyle(destination).fontSize
        );

        return {
            x: destinationX - sourceX,
            y: destinationY - sourceY,
            scale: destinationFontSize / sourceFontSize
        };
    });
}

function updateLetterDiscovery(heroProgress) {
    const rawFoundCount = Math.floor((heroProgress - 0.05) / 0.022) + 1;
    const foundCount = clamp(rawFoundCount, 0, wordLetters.length);

    wordLetters.forEach((letter, index) => {
        letter.classList.toggle("is-found", index < foundCount);
    });
}

function updateLetterExtraction(progress) {
    wordLetters.forEach((letter, index) => {
        const geometry = letterGeometry[index];

        if (!geometry) {
            return;
        }

        const x = geometry.x * progress;
        const y = geometry.y * progress;
        const scale = interpolate(1, geometry.scale, progress);

        letter.style.transform =
            `translate3d(${x}px, ${y}px, 0) scale(${scale})`;

        if (progress <= 0) {
            letter.style.removeProperty("color");
            return;
        }

        const red = Math.round(interpolate(12, 244, progress));
        const green = Math.round(interpolate(13, 241, progress));
        const blue = Math.round(interpolate(14, 232, progress));

        letter.style.color = `rgb(${red}, ${green}, ${blue})`;
    });
}

function showPortraitFrame(frameNumber) {
    const safeFrame = clamp(
        frameNumber,
        1,
        portraitFrameSources.length
    );

    if (!portraitFramesReady || safeFrame === currentPortraitFrame) {
        return;
    }

    const source = portraitFrameSources[safeFrame - 1];

    currentPortraitFrame = safeFrame;
    lastPortraitSource = source;
    portraitImage.src = source;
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
        aboutSection,
        projectsSection,
        contactSection
    ];
    let currentChapter = "home";

    chapters.forEach((chapter) => {
        if (chapter && probe >= chapter.offsetTop) {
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

    const heroTravel = Math.max(1, introTrack.offsetHeight - viewportHeight);
    const heroProgress = progressBetween(
        scrollPosition,
        introTrack.offsetTop,
        introTrack.offsetTop + heroTravel
    );
    const extraction = rangeProgress(heroProgress, 0.29, 0.43);
    const portraitReveal = rangeProgress(heroProgress, 0.39, 0.56);
    const portraitSequenceProgress = progressBetween(
        heroProgress,
        0.44,
        0.67
    );
    const requestedPortraitFrame =
        1 + Math.round(
            portraitSequenceProgress * (portraitFrameSources.length - 1)
        );
    const wordDepth = rangeProgress(heroProgress, 0.5, 0.65);
    const nameReveal = rangeProgress(heroProgress, 0.62, 0.77);
    const heroExit = rangeProgress(heroProgress, 0.86, 0.99);
    const cueExit = rangeProgress(heroProgress, 0.02, 0.14);

    updateLetterDiscovery(heroProgress);
    updateLetterExtraction(extraction);
    showPortraitFrame(requestedPortraitFrame);

    root.style.setProperty("--grid-opacity", (1 - extraction).toFixed(3));
    root.style.setProperty(
        "--selection-opacity",
        (1 - extraction).toFixed(3)
    );
    root.style.setProperty(
        "--word-layer-opacity",
        ((1 - wordDepth * 0.68) * (1 - heroExit)).toFixed(3)
    );
    root.style.setProperty("--hero-opacity", (1 - heroExit).toFixed(3));
    root.style.setProperty("--hero-lift", `${heroExit * -120}px`);
    root.style.setProperty(
        "--name-opacity",
        (nameReveal * (1 - heroExit)).toFixed(3)
    );
    root.style.setProperty(
        "--name-y",
        `${(1 - nameReveal) * 160 - heroExit * 110}px`
    );
    root.style.setProperty(
        "--scroll-cue-opacity",
        (1 - cueExit).toFixed(3)
    );

    const portraitRect = getPortraitStageRect();
    const entranceScale = interpolate(0.84, 1, portraitReveal);
    const portraitWidth = portraitRect.width * entranceScale;
    const portraitHeight = portraitRect.height * entranceScale;
    const portraitX =
        portraitRect.x + (portraitRect.width - portraitWidth) / 2;
    const portraitY =
        portraitRect.y +
        (portraitRect.height - portraitHeight) / 2 +
        (1 - portraitReveal) * 90 -
        heroExit * 110;

    root.style.setProperty("--portrait-x", `${portraitX}px`);
    root.style.setProperty("--portrait-y", `${portraitY}px`);
    root.style.setProperty("--portrait-size", `${portraitWidth}px`);
    root.style.setProperty("--portrait-height", `${portraitHeight}px`);
    root.style.setProperty(
        "--portrait-opacity",
        (portraitReveal * (1 - heroExit)).toFixed(3)
    );
}

function scheduleStoryUpdate() {
    if (storyFrame !== null) {
        return;
    }

    storyFrame = window.requestAnimationFrame(updateStory);
}

function handleViewportChange() {
    window.requestAnimationFrame(() => {
        measureLetterGeometry();
        scheduleStoryUpdate();
    });
}

function getNavigationDestination(chapterId) {
    const chapter = document.querySelector(`#${chapterId}`);

    if (!chapter) {
        return 0;
    }

    return Math.max(0, chapter.offsetTop - topbar.offsetHeight + 1);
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

function clearAnimatedStyles() {
    [
        "--hero-opacity",
        "--hero-lift",
        "--grid-opacity",
        "--selection-opacity",
        "--word-layer-opacity",
        "--name-opacity",
        "--name-y",
        "--scroll-cue-opacity",
        "--portrait-x",
        "--portrait-y",
        "--portrait-size",
        "--portrait-height",
        "--portrait-opacity"
    ].forEach((property) => root.style.removeProperty(property));

    wordLetters.forEach((letter) => {
        letter.classList.remove("is-found");
        letter.style.removeProperty("color");
        letter.style.removeProperty("transform");
    });
}

navigationLinks.forEach((link) => {
    link.addEventListener("click", navigateToChapter);
});

copyEmailButton.addEventListener("click", copyEmail);

portraitImage.addEventListener("error", () => {
    if (currentPortraitFrame !== 1) {
        currentPortraitFrame = 1;
        lastPortraitSource = portraitFrameSources[0];
        portraitImage.src = lastPortraitSource;
    } else {
        portraitImage.style.opacity = "0";
    }
});

window.addEventListener("scroll", scheduleStoryUpdate, { passive: true });
window.addEventListener("resize", handleViewportChange);
window.addEventListener("orientationchange", handleViewportChange);

reducedMotion.addEventListener("change", () => {
    clearAnimatedStyles();
    handleViewportChange();
});

window.addEventListener("load", () => {
    measureLetterGeometry();
    navigateToInitialHash();
    scheduleStoryUpdate();
});

measureLetterGeometry();
preparePortraitFrames();
scheduleStoryUpdate();
