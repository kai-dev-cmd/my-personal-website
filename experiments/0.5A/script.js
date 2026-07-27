const body = document.body;
const sceneShell = document.querySelector(".site-shell");
const desk = document.querySelector("#desk");
const archive = document.querySelector("#project-archive");
const openArchiveButton = document.querySelector("#open-archive");
const closeArchiveButtons = [
    document.querySelector("#close-archive"),
    document.querySelector("#close-archive-footer")
];

const profile = document.querySelector("#about-profile");
const openProfileButton = document.querySelector("#open-profile");
const closeProfileButtons = [
    document.querySelector("#close-profile"),
    document.querySelector("#close-profile-footer")
];

const contactView = document.querySelector("#contact-view");
const openContactButton = document.querySelector("#open-contact");
const closeContactButtons = [
    document.querySelector("#close-contact"),
    document.querySelector("#close-contact-footer")
];
const expandedEnvelope = document.querySelector("#expanded-envelope");
const copyEmailButton = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
const contactEmail = "kzrsmn@proton.me";

let contactPhase = "closed";
let contactTimers = [];
let copyResetTimer = null;

const creatorCard = document.querySelector(".creator-card");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
let tiltFrame = null;
let sceneMotionFrame = null;

const projectDialog = document.querySelector("#project-dialog");
const closeDialogButton = document.querySelector("#close-dialog");
const projectButtons = document.querySelectorAll("[data-project]");

const dialogIndex = document.querySelector("#dialog-index");
const dialogCategory = document.querySelector("#dialog-category");
const dialogTitle = document.querySelector("#dialog-title");
const dialogSummary = document.querySelector("#dialog-summary");
const dialogTools = document.querySelector("#dialog-tools");
const dialogStatus = document.querySelector("#dialog-status");
const dialogLink = document.querySelector("#dialog-link");

const projects = {
    blueprint: {
        index: "Project file 01 / 05",
        category: "Interactive education",
        title: "Code Blueprint Lab",
        summary:
            "An educational platform that teaches software architecture through AI-assisted, specification-driven development. It turns the planning behind software into something learners can inspect, question, and practice.",
        tools: "Node.js, React, FastAPI, AI, Vercel",
        status: "Active",
        url: "https://github.com/kai-dev-cmd/code-blueprint-lab"
    },
    database: {
        index: "Project file 02 / 05",
        category: "Database design",
        title: "Hotel Reservation Database",
        summary:
            "A relational hotel reservation database designed around normalization, constraints, practical business queries, views, procedures, triggers, and indexing.",
        tools: "PostgreSQL, SQL, Git",
        status: "Complete",
        url: "https://github.com/kai-dev-cmd/hotel-reservation-db"
    },
    "hotel-cli": {
        index: "Project file 03 / 05",
        category: "Operational system",
        title: "Hotel Management CLI",
        summary:
            "A command-line hotel management application for working with reservations, rooms, guests, and reports through a PostgreSQL-backed workflow.",
        tools: "Python, PostgreSQL",
        status: "In progress",
        url: ""
    },
    cafe: {
        index: "Project file 04 / 05",
        category: "Interactive simulation",
        title: "Cafe Simulation System",
        summary:
            "An interactive cafe management simulation featuring inventory, production, customer service, and resource-based gameplay mechanics.",
        tools: "JavaScript, HTML, CSS",
        status: "Complete",
        url: "https://github.com/kai-dev-cmd/cafe-simulation-system"
    },
    "vm-hunter": {
        index: "Project file 05 / 05",
        category: "Cloud automation",
        title: "Oracle VM Hunter",
        summary:
            "A focused automation utility that retries Oracle Cloud Always Free ARM instance creation until capacity becomes available.",
        tools: "Python, Oracle Cloud",
        status: "Complete",
        url: "https://github.com/kai-dev-cmd/oracle-vm-hunter"
    }
};

function clearContactTimers() {
    contactTimers.forEach((timer) => {
        window.clearTimeout(timer);
    });
    contactTimers = [];
}

function scheduleContactStep(callback, delay) {
    const timer = window.setTimeout(callback, delay);
    contactTimers.push(timer);
}

function resetCopyFeedback() {
    if (copyResetTimer) {
        window.clearTimeout(copyResetTimer);
        copyResetTimer = null;
    }

    copyEmailButton.textContent = "Copy email";
    copyStatus.textContent = "";
}

function resetContactSequence() {
    clearContactTimers();
    resetCopyFeedback();
    expandedEnvelope.classList.remove(
        "step-1",
        "step-2",
        "step-3",
        "step-4",
        "letter-visible"
    );
    contactPhase = "closed";
}

function disableContactView() {
    body.classList.remove("contact-open");
    contactView.setAttribute("aria-hidden", "true");
    contactView.inert = true;
    resetContactSequence();
}

function openArchive() {
    disableContactView();
    body.classList.remove("profile-open");
    profile.setAttribute("aria-hidden", "true");
    profile.inert = true;

    resetSceneMotion();
    body.classList.add("archive-open");
    desk.setAttribute("aria-hidden", "true");
    desk.inert = true;
    archive.setAttribute("aria-hidden", "false");
    archive.inert = false;
    archive.scrollTop = 0;

    window.setTimeout(() => {
        document.querySelector("#close-archive").focus();
    }, 350);
}

function closeArchive() {
    if (projectDialog.open) {
        projectDialog.close();
    }

    body.classList.remove("archive-open");
    archive.setAttribute("aria-hidden", "true");
    archive.inert = true;
    desk.setAttribute("aria-hidden", "false");
    desk.inert = false;
    openArchiveButton.focus();
}

function openProfile() {
    disableContactView();
    body.classList.remove("archive-open");
    archive.setAttribute("aria-hidden", "true");
    archive.inert = true;

    resetCreatorTilt();
    resetSceneMotion();
    body.classList.add("profile-open");
    desk.setAttribute("aria-hidden", "true");
    desk.inert = true;
    profile.setAttribute("aria-hidden", "false");
    profile.inert = false;
    profile.scrollTop = 0;

    window.setTimeout(() => {
        document.querySelector("#close-profile").focus();
    }, 350);
}

function closeProfile() {
    body.classList.remove("profile-open");
    profile.setAttribute("aria-hidden", "true");
    profile.inert = true;
    desk.setAttribute("aria-hidden", "false");
    desk.inert = false;
    openProfileButton.focus();
}

function openContact() {
    if (contactPhase !== "closed") {
        return;
    }

    if (projectDialog.open) {
        projectDialog.close();
    }

    body.classList.remove("archive-open", "profile-open");
    archive.setAttribute("aria-hidden", "true");
    archive.inert = true;
    profile.setAttribute("aria-hidden", "true");
    profile.inert = true;

    resetCreatorTilt();
    resetSceneMotion();
    resetContactSequence();
    contactPhase = "opening";
    body.classList.add("contact-open");
    desk.setAttribute("aria-hidden", "true");
    desk.inert = true;
    contactView.setAttribute("aria-hidden", "false");
    contactView.inert = false;

    if (reducedMotion.matches) {
        expandedEnvelope.classList.add(
            "step-1",
            "step-2",
            "step-3",
            "step-4",
            "letter-visible"
        );
        contactPhase = "open";
        document.querySelector("#close-contact").focus();
        return;
    }

    scheduleContactStep(() => {
        document.querySelector("#close-contact").focus();
    }, 300);
    scheduleContactStep(() => expandedEnvelope.classList.add("step-1"), 360);
    scheduleContactStep(() => expandedEnvelope.classList.add("step-2"), 620);
    scheduleContactStep(() => expandedEnvelope.classList.add("step-3"), 850);
    scheduleContactStep(() => expandedEnvelope.classList.add("step-4"), 1080);
    scheduleContactStep(() => expandedEnvelope.classList.add("letter-visible"), 1350);
    scheduleContactStep(() => {
        contactPhase = "open";
        clearContactTimers();
    }, 1650);
}

function finishContactClose() {
    body.classList.remove("contact-open");
    contactView.setAttribute("aria-hidden", "true");
    contactView.inert = true;
    desk.setAttribute("aria-hidden", "false");
    desk.inert = false;
    resetContactSequence();
    openContactButton.focus();
}

function closeContact() {
    if (contactPhase === "closed" || contactPhase === "closing") {
        return;
    }

    clearContactTimers();
    contactPhase = "closing";

    if (reducedMotion.matches) {
        finishContactClose();
        return;
    }

    expandedEnvelope.classList.remove("letter-visible");
    scheduleContactStep(() => expandedEnvelope.classList.remove("step-4"), 80);
    scheduleContactStep(() => expandedEnvelope.classList.remove("step-3"), 170);
    scheduleContactStep(() => expandedEnvelope.classList.remove("step-2"), 260);
    scheduleContactStep(() => expandedEnvelope.classList.remove("step-1"), 350);
    scheduleContactStep(finishContactClose, 600);
}

async function copyEmailAddress() {
    resetCopyFeedback();

    try {
        if (!navigator.clipboard?.writeText) {
            throw new Error("Clipboard API unavailable");
        }

        await navigator.clipboard.writeText(contactEmail);
        copyEmailButton.textContent = "Copied";
        copyStatus.textContent = "Email address copied to clipboard.";
    } catch {
        copyEmailButton.textContent = "Select email";
        copyStatus.textContent = "Copy is unavailable. Select the email address above.";
    }

    copyResetTimer = window.setTimeout(resetCopyFeedback, 2400);
}

function resetCreatorTilt() {
    if (tiltFrame) {
        window.cancelAnimationFrame(tiltFrame);
        tiltFrame = null;
    }

    openProfileButton.classList.remove("is-tracking");
    creatorCard.style.removeProperty("--tilt-x");
    creatorCard.style.removeProperty("--tilt-y");
    creatorCard.style.removeProperty("--gloss-x");
    creatorCard.style.removeProperty("--gloss-y");
}

function updateCreatorTilt(event) {
    if (reducedMotion.matches || !finePointer.matches) {
        return;
    }

    const bounds = openProfileButton.getBoundingClientRect();
    const horizontal = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    const vertical = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;

    if (tiltFrame) {
        window.cancelAnimationFrame(tiltFrame);
    }

    tiltFrame = window.requestAnimationFrame(() => {
        creatorCard.style.setProperty("--tilt-x", `${vertical * -2}deg`);
        creatorCard.style.setProperty("--tilt-y", `${horizontal * 2.5}deg`);
        creatorCard.style.setProperty("--gloss-x", `${horizontal * 18 - 25}%`);
        creatorCard.style.setProperty("--gloss-y", `${vertical * 18 - 25}%`);
        tiltFrame = null;
    });
}

function resetSceneMotion() {
    if (sceneMotionFrame) {
        window.cancelAnimationFrame(sceneMotionFrame);
        sceneMotionFrame = null;
    }

    sceneShell.style.removeProperty("--mat-shift-x");
    sceneShell.style.removeProperty("--mat-shift-y");
    sceneShell.style.removeProperty("--object-shift-x");
    sceneShell.style.removeProperty("--object-shift-y");
}

function updateSceneMotion(event) {
    if (
        reducedMotion.matches
        || !finePointer.matches
        || document.hidden
        || body.classList.contains("archive-open")
        || body.classList.contains("profile-open")
        || body.classList.contains("contact-open")
    ) {
        return;
    }

    const bounds = sceneShell.getBoundingClientRect();
    const horizontal = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
    const vertical = ((event.clientY - bounds.top) / bounds.height) * 2 - 1;

    if (sceneMotionFrame) {
        window.cancelAnimationFrame(sceneMotionFrame);
    }

    sceneMotionFrame = window.requestAnimationFrame(() => {
        sceneShell.style.setProperty("--mat-shift-x", `${horizontal * -8}px`);
        sceneShell.style.setProperty("--mat-shift-y", `${vertical * -5}px`);
        sceneShell.style.setProperty("--object-shift-x", `${horizontal * 3}px`);
        sceneShell.style.setProperty("--object-shift-y", `${vertical * 2}px`);
        sceneMotionFrame = null;
    });
}

function openProject(projectId) {
    const project = projects[projectId];

    if (!project) {
        return;
    }

    dialogIndex.textContent = project.index;
    dialogCategory.textContent = project.category;
    dialogTitle.textContent = project.title;
    dialogSummary.textContent = project.summary;
    dialogTools.textContent = project.tools;
    dialogStatus.textContent = project.status;

    if (project.url) {
        dialogLink.href = project.url;
        dialogLink.hidden = false;
    } else {
        dialogLink.removeAttribute("href");
        dialogLink.hidden = true;
    }

    projectDialog.showModal();
}

openArchiveButton.addEventListener("click", openArchive);

closeArchiveButtons.forEach((button) => {
    button.addEventListener("click", closeArchive);
});

openProfileButton.addEventListener("click", openProfile);
openProfileButton.addEventListener("pointerenter", () => {
    if (!reducedMotion.matches && finePointer.matches) {
        openProfileButton.classList.add("is-tracking");
    }
});
openProfileButton.addEventListener("pointermove", updateCreatorTilt);
openProfileButton.addEventListener("pointerleave", resetCreatorTilt);
openProfileButton.addEventListener("blur", resetCreatorTilt);

sceneShell.addEventListener("pointermove", updateSceneMotion);
sceneShell.addEventListener("pointerleave", resetSceneMotion);

closeProfileButtons.forEach((button) => {
    button.addEventListener("click", closeProfile);
});

openContactButton.addEventListener("click", openContact);

closeContactButtons.forEach((button) => {
    button.addEventListener("click", closeContact);
});

copyEmailButton.addEventListener("click", copyEmailAddress);

projectButtons.forEach((button) => {
    button.addEventListener("click", () => {
        openProject(button.dataset.project);
    });
});

closeDialogButton.addEventListener("click", () => {
    projectDialog.close();
});

projectDialog.addEventListener("click", (event) => {
    if (event.target === projectDialog) {
        projectDialog.close();
    }
});

document.addEventListener("visibilitychange", () => {
    body.classList.toggle("page-hidden", document.hidden);

    if (document.hidden) {
        resetCreatorTilt();
        resetSceneMotion();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || projectDialog.open) {
        return;
    }

    if (body.classList.contains("archive-open")) {
        closeArchive();
    } else if (body.classList.contains("profile-open")) {
        closeProfile();
    } else if (body.classList.contains("contact-open")) {
        closeContact();
    }
});

archive.inert = true;
profile.inert = true;
contactView.inert = true;
