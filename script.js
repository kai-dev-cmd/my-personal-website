document.documentElement.classList.remove("no-js");

const root = document.documentElement;
const topbar = document.querySelector("#topbar");
const introTrack = document.querySelector("#home");
const aboutSection = document.querySelector("#about");
const projectsSection = document.querySelector("#projects");
const contactSection = document.querySelector("#email");
const crosswordBoard = document.querySelector("#crossword-board");
const portraitStageActor = document.querySelector(".portrait-stage-actor");
const portraitImage = document.querySelector(".portrait-image");
const polaroidActor = document.querySelector(".polaroid-actor");
const aboutPolaroidCard = document.querySelector(".about-polaroid-card");
const navigationLinks = [...document.querySelectorAll("[data-scroll-target]")];
const copyEmailButton = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const emailAddress = "kzrsmn@proton.me";
const portraitFrameSources = Array.from(
    { length: 9 },
    (_, index) => `assets/images/lens-stage/frame-${index + 1}.png`
);
const portraitVisualCenterX = 791.44;

const wordSearchRows = [
    "FQNRHTCVA",
    "MABKESIYU",
    "PDTULXGNO",
    "ZSAVLDQKM",
    "CBPWORLDF",
    "YIRNEXATG",
    "UKSDMOJPH",
    "VAGCTYENR",
    "NXQIBSKUZ"
];

const wordSearchSelections = [
    {
        id: "hello-h",
        row: 0,
        column: 4,
        revealStart: 0.08,
        exitBatch: 0
    },
    {
        id: "hello-e",
        row: 1,
        column: 4,
        revealStart: 0.105,
        exitBatch: 1
    },
    {
        id: "hello-l-one",
        row: 2,
        column: 4,
        revealStart: 0.13,
        exitBatch: 2
    },
    {
        id: "hello-l-two",
        row: 3,
        column: 4,
        revealStart: 0.155,
        exitBatch: 3
    },
    {
        id: "world-w",
        row: 4,
        column: 3,
        revealStart: 0.205,
        exitBatch: 3
    },
    {
        id: "world-r",
        row: 4,
        column: 5,
        revealStart: 0.23,
        exitBatch: 2
    },
    {
        id: "world-l",
        row: 4,
        column: 6,
        revealStart: 0.255,
        exitBatch: 1
    },
    {
        id: "world-d",
        row: 4,
        column: 7,
        revealStart: 0.28,
        exitBatch: 0
    },
    { id: "shared-o", row: 4, column: 4, revealStart: 0.305 }
];

let storyFrame = null;
let copyResetTimer = null;
let portraitFramesReady = false;
let currentPortraitFrame = 1;
let lastPortraitSource = portraitFrameSources[0];
let wordCells = [];
let clearableCells = [];
let selectedWordCells = [];
let focusO = null;
let focusMetrics = {
    cellTargetScale: 24
};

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

function getPolaroidMetrics(viewportWidth, viewportHeight) {
    let cardWidth;

    if (viewportWidth <= 700) {
        cardWidth = Math.min(viewportWidth * 0.52, 240);
    } else if (viewportWidth <= 1200) {
        cardWidth = Math.min(viewportWidth * 0.3, 300);
    } else {
        cardWidth = Math.min(viewportWidth * 0.2, 320);
    }

    const cardHeight = cardWidth / 0.641;
    const photoWidth = cardWidth * 0.8492;
    const photoHeight = cardHeight * 0.7264;
    const photoLeft = cardWidth * 0.0778;
    const photoTop = cardHeight * 0.0855;
    const photoCenterCorrectionX =
        cardWidth / 2 - (photoLeft + photoWidth / 2);
    const photoCenterCorrectionY =
        cardHeight / 2 - (photoTop + photoHeight / 2);
    const coverScale = Math.max(
        viewportWidth / 1600,
        viewportHeight / 900
    );
    const matchingScale =
        Math.max(
            viewportWidth / photoWidth,
            viewportHeight / photoHeight
        ) * 1.08;
    const initialImageScale = coverScale / matchingScale;
    const finalImageScale = Math.max(
        photoWidth / 1600,
        photoHeight / 900
    );

    return {
        cardWidth,
        coverScale,
        finalImageScale,
        initialImageScale,
        matchingScale,
        photoCenterCorrectionX,
        photoCenterCorrectionY,
        photoHeight,
        photoWidth
    };
}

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

function buildCrossword() {
    const selectionByPosition = new Map(
        wordSearchSelections.map((selection) => [
            `${selection.row}-${selection.column}`,
            selection
        ])
    );

    wordCells = [];
    selectedWordCells = [];
    crosswordBoard.replaceChildren();

    wordSearchRows.forEach((row, rowIndex) => {
        [...row].forEach((character, columnIndex) => {
            const position = `${rowIndex}-${columnIndex}`;
            const selection = selectionByPosition.get(position);
            const cell = document.createElement("span");
            const letter = document.createElement("span");
            const cellData = {
                element: cell,
                letterElement: letter,
                row: rowIndex,
                column: columnIndex,
                selection
            };

            cell.className = "crossword-cell";
            letter.className = "cell-letter";
            letter.textContent = character;
            cell.append(letter);

            if (selection) {
                Object.assign(cellData, selection);

                cell.classList.add("is-word");
                cell.dataset.tileId = selection.id;
                selectedWordCells.push(cellData);

                if (selection.id === "shared-o") {
                    cell.classList.add("is-focus-o");
                    focusO = cell;
                }
            }

            wordCells.push(cellData);
            crosswordBoard.append(cell);
        });
    });

    clearableCells = wordCells
        .filter(({ selection }) => !selection)
        .sort((first, second) => {
            const firstDistance = Math.max(
                Math.abs(first.row - 4),
                Math.abs(first.column - 4)
            );
            const secondDistance = Math.max(
                Math.abs(second.row - 4),
                Math.abs(second.column - 4)
            );

            return (
                secondDistance - firstDistance ||
                ((first.row * 17 + first.column * 29) % 81) -
                    ((second.row * 17 + second.column * 29) % 81)
            );
        })
        .map((cellData, index) => ({
            ...cellData,
            clearBatch: Math.floor(index / 5)
        }));
}

function measureFocusO() {
    if (!focusO) {
        return;
    }

    const activeScale = root.style.getPropertyValue(
        "--focus-cell-scale"
    );

    root.style.setProperty("--focus-cell-scale", "1");

    const focusRect = focusO.getBoundingClientRect();
    const cellTargetScale = clamp(
        Math.max(
            window.innerWidth / Math.max(1, focusRect.width),
            window.innerHeight / Math.max(1, focusRect.height)
        ) * 1.08,
        12,
        80
    );

    if (activeScale) {
        root.style.setProperty("--focus-cell-scale", activeScale);
    } else {
        root.style.removeProperty("--focus-cell-scale");
    }

    focusMetrics = { cellTargetScale };
}

function updateWordSearch(heroProgress) {
    selectedWordCells.forEach((cellData) => {
        const findProgress = rangeProgress(
            heroProgress,
            cellData.revealStart,
            cellData.revealStart + 0.032
        );

        cellData.element.classList.toggle(
            "is-found",
            findProgress >= 0.5
        );
    });

    const clearProgress = progressBetween(heroProgress, 0.35, 0.47);
    const clearBatchCount =
        Math.max(...clearableCells.map(({ clearBatch }) => clearBatch), 0) + 1;
    const clearedThrough =
        clearProgress <= 0
            ? -1
            : Math.ceil(clearProgress * clearBatchCount) - 1;

    clearableCells.forEach(({ element, clearBatch }) => {
        element.classList.toggle(
            "is-cleared",
            clearBatch <= clearedThrough
        );
    });

    const wordExitProgress = progressBetween(heroProgress, 0.47, 0.535);
    const wordClearedThrough =
        wordExitProgress <= 0
            ? -1
            : Math.ceil(wordExitProgress * 4) - 1;

    selectedWordCells.forEach(({ element, exitBatch }) => {
        element.classList.toggle(
            "is-cleared",
            Number.isInteger(exitBatch) &&
                exitBatch <= wordClearedThrough
        );
    });
}

function showPortraitFrame(frameNumber) {
    const safeFrame = Math.round(
        clamp(frameNumber, 1, portraitFrameSources.length)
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
    const viewportWidth =
        window.visualViewport?.width ?? window.innerWidth;
    const visualViewportHeight =
        window.visualViewport?.height ?? window.innerHeight;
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
    const redZoomProgress = rangeProgress(heroProgress, 0.535, 0.605);
    const redBackgroundExit = rangeProgress(heroProgress, 0.565, 0.605);
    const foregroundOHandoff = heroProgress >= 0.565;
    const foregroundOExpansion = rangeProgress(heroProgress, 0.605, 0.77);
    const foregroundOVisible =
        foregroundOHandoff && heroProgress < 0.78;
    const cameraRevealProgress = rangeProgress(
        heroProgress,
        0.655,
        0.74
    );
    const cameraRevealComplete = cameraRevealProgress >= 0.995;
    const portraitSequenceProgress = progressBetween(
        heroProgress,
        0.74,
        0.84
    );
    const requestedPortraitFrame =
        1 + Math.round(
            portraitSequenceProgress * (portraitFrameSources.length - 1)
        );
    const nameReveal = rangeProgress(heroProgress, 0.775, 0.84);
    const nameExit = rangeProgress(heroProgress, 0.855, 0.925);
    const polaroidHandoff = heroProgress >= 0.855;
    const polaroidAdjust = rangeProgress(heroProgress, 0.855, 0.925);
    const portraitBackgroundExit = rangeProgress(
        heroProgress,
        0.925,
        0.955
    );
    const handoverStart =
        aboutSection.offsetTop - viewportHeight * 0.58;
    const handoverEnd =
        aboutSection.offsetTop + viewportHeight * 0.05;
    const polaroidHandover = rangeProgress(
        scrollPosition,
        handoverStart,
        handoverEnd
    );
    const polaroidHandoverComplete = polaroidHandover >= 0.98;
    const polaroidMetrics = getPolaroidMetrics(
        viewportWidth,
        visualViewportHeight
    );
    const adjustedPolaroidScale = interpolate(
        polaroidMetrics.matchingScale,
        1,
        polaroidAdjust
    );
    const polaroidImageScale = interpolate(
        polaroidMetrics.initialImageScale,
        polaroidMetrics.finalImageScale,
        polaroidAdjust
    );
    const effectiveImageScale =
        polaroidImageScale * adjustedPolaroidScale;
    const portraitDriftCorrectionX =
        (portraitVisualCenterX - 800) *
        (polaroidMetrics.coverScale - effectiveImageScale);
    const polaroidImageX =
        portraitDriftCorrectionX /
        Math.max(adjustedPolaroidScale, 0.001) *
        (1 - polaroidHandover);
    const polaroidRotation = interpolate(
        0,
        -0.8,
        polaroidHandover
    );
    const polaroidPhotoCenterY =
        polaroidMetrics.photoCenterCorrectionY *
        adjustedPolaroidScale *
        (1 - polaroidAdjust);
    const polaroidPhotoCenterX =
        polaroidMetrics.photoCenterCorrectionX *
        adjustedPolaroidScale *
        (1 - polaroidHandover);
    const storyExit = rangeProgress(
        scrollPosition,
        aboutSection.offsetTop,
        aboutSection.offsetTop + viewportHeight * 0.25
    );
    const aboutPolaroidRect = aboutPolaroidCard.getBoundingClientRect();
    const handoverScale = aboutPolaroidRect.width /
        Math.max(1, polaroidMetrics.cardWidth);
    const polaroidScale = interpolate(
        adjustedPolaroidScale,
        handoverScale,
        polaroidHandover
    );
    const polaroidTargetX =
        aboutPolaroidRect.left +
        aboutPolaroidRect.width / 2 -
        viewportWidth / 2;
    const polaroidTargetY =
        aboutPolaroidRect.top +
        aboutPolaroidRect.height / 2 -
        visualViewportHeight / 2;
    const polaroidX =
        polaroidPhotoCenterX +
        polaroidTargetX * polaroidHandover;
    const polaroidY =
        polaroidPhotoCenterY +
        polaroidTargetY * polaroidHandover;
    const cueExit = rangeProgress(heroProgress, 0.02, 0.12);
    const focusCellScale = interpolate(
        1,
        focusMetrics.cellTargetScale,
        redZoomProgress
    );
    const foregroundOScale = interpolate(
        focusCellScale,
        focusMetrics.cellTargetScale * 6,
        foregroundOExpansion
    );
    const cameraRevealRadius =
        (
            Math.hypot(
                viewportWidth,
                Math.max(viewportHeight, visualViewportHeight)
            ) / 2 +
            64
        ) * cameraRevealProgress;
    const portraitBackgroundReveal = rangeProgress(
        heroProgress,
        0.73,
        0.755
    );

    updateWordSearch(heroProgress);
    showPortraitFrame(requestedPortraitFrame);
    portraitStageActor.classList.toggle("is-hidden", polaroidHandoff);
    polaroidActor.classList.toggle(
        "is-visible",
        polaroidHandoff && !polaroidHandoverComplete
    );

    root.style.setProperty(
        "--focus-cell-scale",
        focusCellScale.toFixed(4)
    );
    root.style.setProperty(
        "--focus-red-opacity",
        (1 - redBackgroundExit).toFixed(3)
    );
    root.style.setProperty(
        "--focus-foreground-scale",
        foregroundOScale.toFixed(4)
    );
    root.style.setProperty(
        "--camera-reveal-radius",
        `${cameraRevealRadius.toFixed(2)}px`
    );
    root.style.setProperty(
        "--focus-letter-opacity",
        foregroundOHandoff ? "0" : "1"
    );
    root.style.setProperty(
        "--focus-foreground-opacity",
        foregroundOVisible ? "1" : "0"
    );
    root.style.setProperty(
        "--crossword-opacity",
        cameraRevealComplete ? "0" : "1"
    );
    root.style.setProperty(
        "--scroll-cue-opacity",
        (1 - cueExit).toFixed(3)
    );
    root.style.setProperty(
        "--portrait-opacity",
        cameraRevealProgress > 0
            ? (1 - storyExit).toFixed(3)
            : "0"
    );
    root.style.setProperty(
        "--portrait-stage-background-opacity",
        (
            portraitBackgroundReveal
            * (1 - portraitBackgroundExit)
            * (1 - storyExit)
        ).toFixed(3)
    );
    root.style.setProperty(
        "--name-stage-opacity",
        (
            nameReveal
            * (1 - nameExit)
            * (1 - storyExit)
        ).toFixed(3)
    );
    root.style.setProperty(
        "--name-stage-y",
        `${((1 - nameReveal) * 24 - nameExit * 18).toFixed(2)}px`
    );
    root.style.setProperty("--portrait-stage-scale", "1");
    root.style.setProperty(
        "--polaroid-card-width",
        `${polaroidMetrics.cardWidth.toFixed(2)}px`
    );
    root.style.setProperty(
        "--polaroid-scale",
        polaroidScale.toFixed(4)
    );
    root.style.setProperty(
        "--polaroid-image-scale",
        polaroidImageScale.toFixed(5)
    );
    root.style.setProperty(
        "--polaroid-image-x",
        `${polaroidImageX.toFixed(3)}px`
    );
    root.style.setProperty(
        "--polaroid-x",
        `${polaroidX.toFixed(2)}px`
    );
    root.style.setProperty(
        "--polaroid-y",
        `${polaroidY.toFixed(2)}px`
    );
    root.style.setProperty(
        "--polaroid-rotation",
        `${polaroidRotation.toFixed(3)}deg`
    );
    root.style.setProperty(
        "--about-polaroid-opacity",
        polaroidHandoverComplete ? "1" : "0"
    );
    root.style.setProperty("--story-opacity", (1 - storyExit).toFixed(3));
}

function scheduleStoryUpdate() {
    if (storyFrame !== null) {
        return;
    }

    storyFrame = window.requestAnimationFrame(updateStory);
}

function handleViewportChange() {
    window.requestAnimationFrame(() => {
        measureFocusO();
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
        "--crossword-opacity",
        "--focus-cell-scale",
        "--focus-red-opacity",
        "--focus-letter-opacity",
        "--focus-foreground-opacity",
        "--focus-foreground-scale",
        "--camera-reveal-radius",
        "--scroll-cue-opacity",
        "--portrait-opacity",
        "--portrait-stage-scale",
        "--portrait-stage-background-opacity",
        "--name-stage-opacity",
        "--name-stage-y",
        "--polaroid-card-width",
        "--polaroid-scale",
        "--polaroid-image-scale",
        "--polaroid-image-x",
        "--polaroid-x",
        "--polaroid-y",
        "--polaroid-rotation",
        "--about-polaroid-opacity",
        "--story-opacity"
    ].forEach((property) => root.style.removeProperty(property));

    selectedWordCells.forEach(({ element }) => {
        element.classList.remove("is-found");
        element.classList.remove("is-cleared");
    });

    clearableCells.forEach(({ element }) => {
        element.classList.remove("is-cleared");
    });

    portraitStageActor.classList.remove("is-hidden");
    polaroidActor.classList.remove("is-visible");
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
window.visualViewport?.addEventListener("resize", handleViewportChange);

reducedMotion.addEventListener("change", () => {
    clearAnimatedStyles();
    handleViewportChange();
});

window.addEventListener("load", () => {
    measureFocusO();
    navigateToInitialHash();
    scheduleStoryUpdate();
});

buildCrossword();
measureFocusO();
updateStory();
preparePortraitFrames();
scheduleStoryUpdate();

if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
        measureFocusO();
        scheduleStoryUpdate();
    });
}
