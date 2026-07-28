document.documentElement.classList.remove("no-js");

const root = document.documentElement;
const topbar = document.querySelector("#topbar");
const introTrack = document.querySelector("#home");
const aboutSection = document.querySelector("#about");
const projectsSection = document.querySelector("#projects");
const contactSection = document.querySelector("#email");
const crosswordBoard = document.querySelector("#crossword-board");
const portraitImage = document.querySelector(".portrait-image");
const navigationLinks = [...document.querySelectorAll("[data-scroll-target]")];
const copyEmailButton = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const emailAddress = "kzrsmn@proton.me";
const portraitFrameSources = Array.from(
    { length: 9 },
    (_, index) => `assets/images/lens-stage/frame-${index + 1}.png`
);

const decodeTiles = [
    {
        id: "hello-h",
        letter: "H",
        row: 3,
        column: 7,
        startRow: 5,
        startColumn: 5,
        solveStart: 0.24,
        sequence: ["+", "7", "?", "M", "H"]
    },
    {
        id: "hello-e",
        letter: "E",
        row: 4,
        column: 7,
        startRow: 5,
        startColumn: 7,
        solveStart: 0.255,
        sequence: ["#", "0", "A", "3", "E"]
    },
    {
        id: "hello-l-one",
        letter: "L",
        row: 5,
        column: 7,
        startRow: 5,
        startColumn: 9,
        solveStart: 0.27,
        sequence: ["/", "4", "T", "I", "L"]
    },
    {
        id: "hello-l-two",
        letter: "L",
        row: 6,
        column: 7,
        startRow: 7,
        startColumn: 5,
        solveStart: 0.285,
        sequence: ["?", "1", "V", "J", "L"]
    },
    {
        id: "world-w",
        letter: "W",
        row: 7,
        column: 6,
        startRow: 7,
        startColumn: 9,
        solveStart: 0.3,
        sequence: ["%", "1", "N", "V", "W"]
    },
    {
        id: "world-r",
        letter: "R",
        row: 7,
        column: 8,
        startRow: 9,
        startColumn: 5,
        solveStart: 0.315,
        sequence: ["+", "2", "P", "K", "R"]
    },
    {
        id: "world-l",
        letter: "L",
        row: 7,
        column: 9,
        startRow: 9,
        startColumn: 7,
        solveStart: 0.33,
        sequence: ["#", "7", "I", "T", "L"]
    },
    {
        id: "world-d",
        letter: "D",
        row: 7,
        column: 10,
        startRow: 9,
        startColumn: 9,
        solveStart: 0.345,
        sequence: ["/", "0", "B", "P", "D"]
    },
    {
        id: "shared-o",
        letter: "O",
        row: 7,
        column: 7,
        startRow: 7,
        startColumn: 7,
        solveStart: 0.365,
        sequence: ["0", "Q", "C", "@", "O"]
    }
];

let storyFrame = null;
let copyResetTimer = null;
let portraitFramesReady = false;
let currentPortraitFrame = 1;
let lastPortraitSource = portraitFrameSources[0];
let crosswordCells = [];
let focusO = null;
let focusOGlyph = null;
let focusMetrics = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    width: 40,
    targetScale: 70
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

function getResolvedPortraitScale() {
    if (window.innerWidth <= 700) {
        return 0.84;
    }

    if (window.innerWidth <= 1000) {
        return 0.8;
    }

    return 0.76;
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
    crosswordCells = decodeTiles.map((tile) => ({ ...tile }));
    crosswordBoard.replaceChildren();

    crosswordCells.forEach((cellData) => {
        const cell = document.createElement("span");
        const letter = document.createElement("span");
        const cellKey = `${cellData.row}-${cellData.column}`;

        cell.className = "crossword-cell is-key";
        cell.style.gridRow = String(cellData.row);
        cell.style.gridColumn = String(cellData.column);
        cell.dataset.row = String(cellData.row);
        cell.dataset.column = String(cellData.column);
        cell.dataset.tileId = cellData.id;
        letter.textContent = "";
        cell.append(letter);
        cellData.letterElement = letter;
        cellData.currentCharacter = "";

        if (cellKey === "7-7") {
            cell.classList.add("is-focus-o");
            focusO = cell;
            focusOGlyph = cellData.letterElement;
        }

        cellData.element = cell;
        crosswordBoard.append(cell);
    });
}

function measureFocusO() {
    if (!focusO || !focusOGlyph) {
        return;
    }

    const boardWidth = crosswordBoard.offsetWidth;
    const boardHeight = crosswordBoard.offsetHeight;
    const cellWidth = boardWidth / 13;
    const cellHeight = boardHeight / 13;
    const boardLeft = (window.innerWidth - boardWidth) / 2;
    const boardTop = (window.innerHeight - boardHeight) / 2;
    const x =
        boardLeft +
        focusO.offsetLeft +
        focusO.offsetWidth / 2;
    const y =
        boardTop +
        focusO.offsetTop +
        focusO.offsetHeight / 2;
    const maxViewportEdge = Math.max(
        window.innerWidth,
        window.innerHeight
    );
    const focusScale =
        Number.parseFloat(
            window
                .getComputedStyle(root)
                .getPropertyValue("--focus-o-scale-x")
        ) || 1;
    const visibleCharacter = focusOGlyph.textContent;

    focusOGlyph.textContent = "O";
    const glyphWidth = focusOGlyph.offsetWidth * focusScale;
    focusOGlyph.textContent = visibleCharacter;
    const targetScale = clamp(
        maxViewportEdge / Math.max(1, glyphWidth * 0.42),
        32,
        125
    );

    focusMetrics = {
        x,
        y,
        width: glyphWidth,
        targetScale
    };

    root.style.setProperty("--crossword-origin-x", `${x}px`);
    root.style.setProperty("--crossword-origin-y", `${y}px`);

    crosswordCells.forEach((cellData) => {
        cellData.initialX =
            (cellData.startColumn - cellData.column) * cellWidth;
        cellData.initialY =
            (cellData.startRow - cellData.row) * cellHeight;
    });
}

function updateCrossword(heroProgress) {
    crosswordCells.forEach((cellData) => {
        const cell = cellData.element;
        const positionStart = 0.1;
        const positionProgress = rangeProgress(
            heroProgress,
            positionStart,
            positionStart + 0.16
        );
        const entranceProgress = rangeProgress(
            heroProgress,
            0,
            0.08
        );
        const solveProgress = progressBetween(
            heroProgress,
            cellData.solveStart,
            cellData.solveStart + 0.07
        );
        let character = "";

        if (solveProgress > 0) {
            const sequenceIndex = Math.min(
                cellData.sequence.length - 1,
                Math.floor(solveProgress * cellData.sequence.length)
            );

            character = cellData.sequence[sequenceIndex];
        }

        cell.style.setProperty(
            "--tile-x",
            `${interpolate(
                cellData.initialX ?? 0,
                0,
                positionProgress
            )}px`
        );
        cell.style.setProperty(
            "--tile-y",
            `${interpolate(
                cellData.initialY ?? 0,
                0,
                positionProgress
            )}px`
        );
        cell.style.setProperty(
            "--cell-scale",
            interpolate(0.94, 1, entranceProgress).toFixed(3)
        );
        cell.style.setProperty(
            "--letter-opacity",
            character ? "1" : "0"
        );
        cell.style.setProperty(
            "--letter-scale",
            character ? "1" : "0.82"
        );

        if (character !== cellData.currentCharacter) {
            cellData.letterElement.textContent = character;
            cellData.currentCharacter = character;
        }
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
    const supportFade = rangeProgress(heroProgress, 0.48, 0.55);
    const focusDarken = rangeProgress(heroProgress, 0.5, 0.56);
    const zoomProgress = rangeProgress(heroProgress, 0.52, 0.615);
    const crosswordExit = rangeProgress(heroProgress, 0.6, 0.655);
    const blackIn = rangeProgress(heroProgress, 0.575, 0.635);
    const portraitReveal = rangeProgress(heroProgress, 0.62, 0.68);
    const portraitSequenceProgress = progressBetween(
        heroProgress,
        0.65,
        0.84
    );
    const requestedPortraitFrame =
        1 + Math.round(
            portraitSequenceProgress * (portraitFrameSources.length - 1)
        );
    const portraitScaleProgress = rangeProgress(
        heroProgress,
        0.71,
        0.84
    );
    const portraitStageScale = interpolate(
        1,
        getResolvedPortraitScale(),
        portraitScaleProgress
    );
    const portraitWorldReveal = rangeProgress(heroProgress, 0.75, 0.87);
    const nameReveal = rangeProgress(heroProgress, 0.84, 0.92);
    const storyExit = rangeProgress(
        scrollPosition,
        aboutSection.offsetTop,
        aboutSection.offsetTop + viewportHeight * 0.25
    );
    const cueExit = rangeProgress(heroProgress, 0.02, 0.12);
    const zoomScale = Math.pow(focusMetrics.targetScale, zoomProgress);
    const crosswordX =
        (window.innerWidth / 2 - focusMetrics.x) * zoomProgress;
    const crosswordY =
        (window.innerHeight / 2 - focusMetrics.y) * zoomProgress;

    updateCrossword(heroProgress);
    showPortraitFrame(requestedPortraitFrame);

    root.style.setProperty(
        "--support-opacity",
        (1 - supportFade).toFixed(3)
    );
    root.style.setProperty("--focus-o-darken", focusDarken.toFixed(3));
    root.style.setProperty("--crossword-x", `${crosswordX}px`);
    root.style.setProperty("--crossword-y", `${crosswordY}px`);
    root.style.setProperty("--crossword-scale", zoomScale.toFixed(4));
    root.style.setProperty(
        "--crossword-opacity",
        (1 - crosswordExit).toFixed(3)
    );
    root.style.setProperty("--match-opacity", blackIn.toFixed(3));
    root.style.setProperty(
        "--scroll-cue-opacity",
        (1 - cueExit).toFixed(3)
    );
    root.style.setProperty(
        "--portrait-opacity",
        (portraitReveal * (1 - storyExit)).toFixed(3)
    );
    root.style.setProperty(
        "--portrait-stage-scale",
        portraitStageScale.toFixed(4)
    );
    root.style.setProperty(
        "--portrait-world-opacity",
        (portraitWorldReveal * 0.3 * (1 - storyExit)).toFixed(3)
    );
    root.style.setProperty(
        "--name-opacity",
        (nameReveal * (1 - storyExit)).toFixed(3)
    );
    root.style.setProperty(
        "--name-y",
        `${(1 - nameReveal) * 160}px`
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
        "--crossword-x",
        "--crossword-y",
        "--crossword-scale",
        "--support-opacity",
        "--focus-o-darken",
        "--match-opacity",
        "--portrait-world-opacity",
        "--name-opacity",
        "--name-y",
        "--scroll-cue-opacity",
        "--portrait-opacity",
        "--portrait-stage-scale",
        "--story-opacity"
    ].forEach((property) => root.style.removeProperty(property));

    crosswordCells.forEach(({ element }) => {
        element.style.removeProperty("--tile-x");
        element.style.removeProperty("--tile-y");
        element.style.removeProperty("--cell-scale");
        element.style.removeProperty("--letter-opacity");
        element.style.removeProperty("--letter-scale");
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
