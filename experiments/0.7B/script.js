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

const crosswordWords = [
    {
        id: "code",
        word: "CODE",
        row: 4,
        column: 4,
        direction: "across",
        key: false
    },
    {
        id: "build",
        word: "BUILD",
        row: 4,
        column: 9,
        direction: "down",
        key: false
    },
    {
        id: "ideas",
        word: "IDEAS",
        row: 6,
        column: 9,
        direction: "across",
        key: false
    },
    {
        id: "work",
        word: "WORK",
        row: 7,
        column: 6,
        direction: "down",
        key: false
    },
    {
        id: "camera",
        word: "CAMERA",
        row: 9,
        column: 2,
        direction: "across",
        key: false
    },
    {
        id: "draw",
        word: "DRAW",
        row: 8,
        column: 9,
        direction: "across",
        key: false
    },
    {
        id: "hello",
        word: "HELLO",
        row: 3,
        column: 7,
        direction: "down",
        key: true
    },
    {
        id: "world",
        word: "WORLD",
        row: 7,
        column: 6,
        direction: "across",
        key: true
    }
];

const keyLetterReveal = new Map([
    ["3-7", 0.12],
    ["4-7", 0.145],
    ["5-7", 0.17],
    ["6-7", 0.195],
    ["7-6", 0.22],
    ["7-8", 0.245],
    ["7-9", 0.27],
    ["7-10", 0.295],
    ["7-7", 0.32]
]);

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
    const wordCellMap = new Map();
    const supportWords = crosswordWords.filter((word) => !word.key);

    crosswordWords.forEach((entry) => {
        [...entry.word].forEach((letter, index) => {
            const row =
                entry.row + (entry.direction === "down" ? index : 0);
            const column =
                entry.column + (entry.direction === "across" ? index : 0);
            const cellKey = `${row}-${column}`;
            const existing = wordCellMap.get(cellKey);

            if (existing && existing.letter !== letter) {
                throw new Error(
                    `Crossword conflict at ${cellKey}: ` +
                    `${existing.letter} / ${letter}`
                );
            }

            const supportIndex = supportWords.findIndex(
                (word) => word.id === entry.id
            );
            const supportReveal =
                supportIndex >= 0
                    ? 0.08 + supportIndex * 0.014 + index * 0.003
                    : 1;

            if (existing) {
                existing.key ||= entry.key;
                existing.revealStart = Math.min(
                    existing.revealStart,
                    supportReveal
                );
                existing.words.add(entry.id);
                return;
            }

            wordCellMap.set(cellKey, {
                row,
                column,
                letter,
                key: entry.key,
                revealStart: supportReveal,
                words: new Set([entry.id])
            });
        });
    });

    crosswordCells = [...wordCellMap.values()].sort(
        (first, second) =>
            first.row - second.row || first.column - second.column
    );

    crosswordBoard.replaceChildren();

    crosswordCells.forEach((cellData, index) => {
        const cell = document.createElement("span");
        const cellKey = `${cellData.row}-${cellData.column}`;
        const keyReveal = keyLetterReveal.get(cellKey);
        cell.className =
            `crossword-cell ${cellData.key ? "is-key" : "is-support"}`;
        cell.style.gridRow = String(cellData.row);
        cell.style.gridColumn = String(cellData.column);
        cell.dataset.buildStart = String(
            0.01 + (index / Math.max(1, crosswordCells.length - 1)) * 0.065
        );
        cell.dataset.revealStart = String(keyReveal ?? cellData.revealStart);
        cell.dataset.row = String(cellData.row);
        cell.dataset.column = String(cellData.column);

        if (cellData.letter) {
            const letter = document.createElement("span");

            letter.textContent = cellData.letter;
            cell.append(letter);
            cellData.letterElement = letter;
        }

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
    const glyphWidth = focusOGlyph.offsetWidth * focusScale;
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
}

function updateCrossword(heroProgress) {
    crosswordCells.forEach((cellData) => {
        const cell = cellData.element;
        const buildStart = Number(cell.dataset.buildStart);
        const settleProgress = rangeProgress(
            heroProgress,
            buildStart,
            buildStart + 0.065
        );
        const baseCellOpacity = cellData.key ? 0.92 : 0.72;

        cell.style.setProperty(
            "--cell-opacity",
            interpolate(baseCellOpacity, 1, settleProgress).toFixed(3)
        );
        cell.style.setProperty(
            "--cell-scale",
            interpolate(0.96, 1, settleProgress).toFixed(3)
        );

        if (cellData.letterElement) {
            const revealStart = Number(cell.dataset.revealStart);
            const revealProgress = rangeProgress(
                heroProgress,
                revealStart,
                revealStart + 0.035
            );
            const baseLetterOpacity = cellData.key
                ? cell === focusO
                    ? 0.56
                    : 0.42
                : 0.18;

            cell.style.setProperty(
                "--letter-opacity",
                interpolate(
                    baseLetterOpacity,
                    1,
                    revealProgress
                ).toFixed(3)
            );
            cell.style.setProperty(
                "--letter-scale",
                interpolate(0.94, 1, revealProgress).toFixed(3)
            );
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
    const supportFade = rangeProgress(heroProgress, 0.34, 0.48);
    const focusDarken = rangeProgress(heroProgress, 0.42, 0.5);
    const zoomProgress = rangeProgress(heroProgress, 0.5, 0.615);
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
        (1 - supportFade * 0.88).toFixed(3)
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
        element.style.removeProperty("--cell-opacity");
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
preparePortraitFrames();
scheduleStoryUpdate();

if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
        measureFocusO();
        scheduleStoryUpdate();
    });
}
