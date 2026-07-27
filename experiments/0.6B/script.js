document.documentElement.classList.remove("no-js");

const root = document.documentElement;
const topbar = document.querySelector("#topbar");
const introTrack = document.querySelector("#home");
const aboutTrack = document.querySelector("#about");
const projectsSection = document.querySelector("#projects");
const contactSection = document.querySelector("#email");
const portraitTarget = document.querySelector(".portrait-target");
const navigationLinks = [...document.querySelectorAll("[data-scroll-target]")];
const copyEmailButton = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const emailAddress = "kzrsmn@proton.me";

let storyFrame = null;
let copyResetTimer = null;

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

function getPortraitStartRect() {
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    if (viewportWidth <= 700) {
        const size = Math.min(viewportWidth * 0.58, 286);

        return {
            x: (viewportWidth - size) / 2,
            y: Math.max(330, viewportHeight * 0.55 - size / 2),
            width: size,
            height: size
        };
    }

    if (viewportWidth <= 1000) {
        const size = Math.min(viewportWidth * 0.38, 360);

        return {
            x: (viewportWidth - size) / 2,
            y: Math.max(190, viewportHeight * 0.47 - size / 2),
            width: size,
            height: size
        };
    }

    const size = clamp(viewportWidth * 0.28, 310, 430);

    return {
        x: viewportWidth * 0.72 - size / 2,
        y: viewportHeight * 0.5 - size / 2 + 18,
        width: size,
        height: size
    };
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

    const startRect = getPortraitStartRect();
    const targetRect = portraitTarget.getBoundingClientRect();

    const portraitTransitionStart =
        introTrack.offsetTop + viewportHeight * 0.24;
    const portraitTransitionEnd =
        aboutTrack.offsetTop + viewportHeight * 0.64;
    const portraitProgress = smoothStep(
        progressBetween(
            scrollPosition,
            portraitTransitionStart,
            portraitTransitionEnd
        )
    );

    const introFade = rangeProgress(
        scrollPosition,
        introTrack.offsetTop + viewportHeight * 0.18,
        aboutTrack.offsetTop - viewportHeight * 0.08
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
    const portraitOpacity = 1 - storyExit;
    const storyOpacity = 1 - storyExit;

    const portraitX = interpolate(
        startRect.x,
        targetRect.left,
        portraitProgress
    );
    const portraitY = interpolate(
        startRect.y,
        targetRect.top,
        portraitProgress
    );
    const portraitWidth = interpolate(
        startRect.width,
        targetRect.width,
        portraitProgress
    );
    const portraitHeight = interpolate(
        startRect.height,
        targetRect.height,
        portraitProgress
    );
    const portraitRadius = interpolate(34, 4, portraitProgress);

    root.style.setProperty("--portrait-x", `${portraitX}px`);
    root.style.setProperty("--portrait-y", `${portraitY}px`);
    root.style.setProperty("--portrait-size", `${portraitWidth}px`);
    root.style.setProperty("--portrait-height", `${portraitHeight}px`);
    root.style.setProperty("--portrait-radius", `${portraitRadius}px`);
    root.style.setProperty("--portrait-opacity", portraitOpacity.toFixed(3));
    root.style.setProperty("--intro-opacity", (1 - introFade).toFixed(3));
    root.style.setProperty("--intro-shift", `${introFade * -54}px`);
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
    root.style.setProperty("--story-opacity", storyOpacity.toFixed(3));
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

window.addEventListener("scroll", scheduleStoryUpdate, { passive: true });
window.addEventListener("resize", scheduleStoryUpdate);
window.addEventListener("orientationchange", scheduleStoryUpdate);

reducedMotion.addEventListener("change", () => {
    root.style.removeProperty("--portrait-x");
    root.style.removeProperty("--portrait-y");
    root.style.removeProperty("--portrait-size");
    root.style.removeProperty("--portrait-height");
    root.style.removeProperty("--portrait-radius");
    root.style.removeProperty("--portrait-opacity");
    root.style.removeProperty("--intro-opacity");
    root.style.removeProperty("--intro-shift");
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

scheduleStoryUpdate();
