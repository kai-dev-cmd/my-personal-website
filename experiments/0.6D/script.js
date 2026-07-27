document.documentElement.classList.remove("no-js");

const root = document.documentElement;
const topbar = document.querySelector("#topbar");
const introTrack = document.querySelector("#home");
const aboutTrack = document.querySelector("#about");
const projectsSection = document.querySelector("#projects");
const contactSection = document.querySelector("#email");
const wordGrid = document.querySelector(".word-grid");
const portraitImage = document.querySelector(".portrait-image");
const wordLetters = [
    ...document.querySelectorAll("[data-word-index]")
].sort(
    (first, second) =>
        Number(first.dataset.wordIndex) - Number(second.dataset.wordIndex)
);
const helloDestinations = [
    ...document.querySelectorAll("[data-destination-index]")
].sort(
    (first, second) =>
        Number(first.dataset.destinationIndex) -
        Number(second.dataset.destinationIndex)
);
const portraitTarget = document.querySelector(".portrait-target");
const navigationLinks = [...document.querySelectorAll("[data-scroll-target]")];
const copyEmailButton = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const emailAddress = "kzrsmn@proton.me";
const portraitFrameSources = Array.from(
    { length: 6 },
    (_, index) => `assets/images/profile-frames/frame-${index + 1}.jpg`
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

function getHeroPortraitRect() {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    if (viewportWidth <= 700) {
        const width = clamp(viewportWidth * 0.3, 112, 150);

        return {
            x: viewportWidth - 18 - width,
            y: Math.max(154, viewportHeight * 0.2),
            width,
            height: width * 1.16
        };
    }

    if (viewportWidth <= 1000) {
        const width = clamp(viewportWidth * 0.24, 180, 250);
        const gutter = Math.max(28, viewportWidth * 0.06);

        return {
            x: viewportWidth - gutter - width,
            y: Math.max(132, viewportHeight * 0.17),
            width,
            height: width * 1.18
        };
    }

    const width = clamp(viewportWidth * 0.2, 210, 300);
    const gutter = clamp(viewportWidth * 0.055, 44, 90);

    return {
        x: viewportWidth - gutter - width,
        y: Math.max(130, viewportHeight * 0.16),
        width,
        height: width * 1.18
    };
}

function measureLetterGeometry() {
    const gridRect = wordGrid.getBoundingClientRect();

    letterGeometry = wordLetters.map((letter, index) => {
        const destinationRect =
            helloDestinations[index].getBoundingClientRect();
        const sourceWidth = letter.offsetWidth;
        const sourceHeight = letter.offsetHeight;
        const sourceX =
            gridRect.left + letter.offsetLeft + sourceWidth / 2;
        const sourceY =
            gridRect.top + letter.offsetTop + sourceHeight / 2;
        const destinationX =
            destinationRect.left + destinationRect.width / 2;
        const destinationY =
            destinationRect.top + destinationRect.height / 2;
        const sourceFontSize = parseFloat(
            window.getComputedStyle(letter).fontSize
        );
        const destinationFontSize = parseFloat(
            window.getComputedStyle(helloDestinations[index]).fontSize
        );

        return {
            x: destinationX - sourceX,
            y: destinationY - sourceY,
            scale: destinationFontSize / sourceFontSize
        };
    });
}

function updateLetterDiscovery(heroProgress) {
    const rawFoundCount = Math.floor((heroProgress - 0.08) / 0.04) + 1;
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
        } else {
            const red = Math.round(interpolate(12, 244, progress));
            const green = Math.round(interpolate(13, 241, progress));
            const blue = Math.round(interpolate(14, 232, progress));

            letter.style.color = `rgb(${red}, ${green}, ${blue})`;
        }
    });
}

function showPortraitFrame(frameNumber) {
    if (!portraitFramesReady || frameNumber === currentPortraitFrame) {
        return;
    }

    const source = portraitFrameSources[frameNumber - 1];

    currentPortraitFrame = frameNumber;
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
    const extraction = rangeProgress(heroProgress, 0.28, 0.44);
    const nameReveal = rangeProgress(heroProgress, 0.42, 0.56);
    const portraitReveal = rangeProgress(heroProgress, 0.52, 0.68);
    const portraitSequenceProgress = progressBetween(
        heroProgress,
        0.52,
        0.76
    );
    const requestedPortraitFrame =
        1 + Math.round(portraitSequenceProgress * 5);
    const heroExit = rangeProgress(heroProgress, 0.8, 0.98);
    const cueExit = rangeProgress(heroProgress, 0.02, 0.16);

    updateLetterDiscovery(heroProgress);
    updateLetterExtraction(extraction);
    showPortraitFrame(requestedPortraitFrame);

    root.style.setProperty("--grid-opacity", (1 - extraction).toFixed(3));
    root.style.setProperty(
        "--selection-opacity",
        (1 - extraction).toFixed(3)
    );
    root.style.setProperty(
        "--name-opacity",
        (nameReveal * (1 - heroExit)).toFixed(3)
    );
    root.style.setProperty(
        "--name-y",
        `${(1 - nameReveal) * 30}px`
    );
    root.style.setProperty(
        "--hero-opacity",
        (1 - heroExit).toFixed(3)
    );
    root.style.setProperty(
        "--scroll-cue-opacity",
        (1 - cueExit).toFixed(3)
    );

    const heroPortraitRect = getHeroPortraitRect();
    const targetRect = portraitTarget.getBoundingClientRect();
    const handoffStart =
        introTrack.offsetTop + heroTravel * 0.8;
    const handoffEnd =
        aboutTrack.offsetTop + viewportHeight * 0.64;
    const handoff = rangeProgress(
        scrollPosition,
        handoffStart,
        handoffEnd
    );
    const entranceScale = interpolate(0.82, 1, portraitReveal);
    const revealedWidth = heroPortraitRect.width * entranceScale;
    const revealedHeight = heroPortraitRect.height * entranceScale;
    const revealedX =
        heroPortraitRect.x +
        (heroPortraitRect.width - revealedWidth) / 2;
    const revealedY =
        heroPortraitRect.y +
        (heroPortraitRect.height - revealedHeight) / 2;
    const portraitX = interpolate(
        portraitReveal < 1 ? revealedX : heroPortraitRect.x,
        targetRect.left,
        handoff
    );
    const portraitY = interpolate(
        portraitReveal < 1 ? revealedY : heroPortraitRect.y,
        targetRect.top,
        handoff
    );
    const portraitWidth = interpolate(
        portraitReveal < 1 ? revealedWidth : heroPortraitRect.width,
        targetRect.width,
        handoff
    );
    const portraitHeight = interpolate(
        portraitReveal < 1 ? revealedHeight : heroPortraitRect.height,
        targetRect.height,
        handoff
    );
    const portraitRadius = interpolate(8, 4, handoff);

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
    const identityReveal = rangeProgress(handoff, 0.42, 0.9);
    const aboutReveal = rangeProgress(aboutProgress, 0.42, 0.82);

    root.style.setProperty("--portrait-x", `${portraitX}px`);
    root.style.setProperty("--portrait-y", `${portraitY}px`);
    root.style.setProperty("--portrait-size", `${portraitWidth}px`);
    root.style.setProperty("--portrait-height", `${portraitHeight}px`);
    root.style.setProperty("--portrait-radius", `${portraitRadius}px`);
    root.style.setProperty(
        "--portrait-opacity",
        (portraitReveal * (1 - storyExit)).toFixed(3)
    );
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

function handleViewportChange() {
    window.requestAnimationFrame(() => {
        measureLetterGeometry();
        scheduleStoryUpdate();
    });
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

portraitImage.addEventListener("error", () => {
    portraitImage.src = lastPortraitSource;
});

window.addEventListener("scroll", scheduleStoryUpdate, { passive: true });
window.addEventListener("resize", handleViewportChange);
window.addEventListener("orientationchange", handleViewportChange);

reducedMotion.addEventListener("change", () => {
    root.style.removeProperty("--hero-opacity");
    root.style.removeProperty("--grid-opacity");
    root.style.removeProperty("--selection-opacity");
    root.style.removeProperty("--name-opacity");
    root.style.removeProperty("--name-y");
    root.style.removeProperty("--scroll-cue-opacity");
    root.style.removeProperty("--portrait-x");
    root.style.removeProperty("--portrait-y");
    root.style.removeProperty("--portrait-size");
    root.style.removeProperty("--portrait-height");
    root.style.removeProperty("--portrait-radius");
    root.style.removeProperty("--portrait-opacity");
    root.style.removeProperty("--identity-opacity");
    root.style.removeProperty("--identity-shift");
    root.style.removeProperty("--about-opacity");
    root.style.removeProperty("--about-shift");
    root.style.removeProperty("--story-opacity");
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
