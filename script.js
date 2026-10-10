"use strict";

const cards = [...document.querySelectorAll(".work-card")];
const filters = document.querySelector(".filters");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const filterStatus = document.querySelector("#filter-status");
const viewer = document.querySelector("#media-viewer");
const viewerMedia = document.querySelector("#viewer-media");
const viewerTitle = document.querySelector("#viewer-title");
const viewerCategory = document.querySelector("#viewer-category");
const viewerPosition = document.querySelector("#viewer-position");
const previousButton = document.querySelector("#viewer-prev");
const nextButton = document.querySelector("#viewer-next");
const categoryLabels = { all: "All", artworks: "Artworks", photography: "Photography", film: "Film" };
const collections = {
    artworks: [["ink-october-2026", "Ink October 2026"], ["posters", "Posters"], ["merch", "Merch"]],
    photography: [["live-gigs", "Live gigs"], ["stills", "Stills"]],
    film: []
};
const refinements = document.querySelector("#filter-refinements");
const collectionFilters = document.querySelector("#collection-filters");
const detailFilter = document.querySelector("#detail-filter");
const detailLabel = document.querySelector("#detail-label");
const detailSelect = document.querySelector("#detail-select");
const gallerySummary = document.querySelector("#gallery-summary");
let activeCategory = "all";
let activeCollection = "all";
let activeDetail = "all";
let visibleLinks = cards.map(card => card.querySelector(".work-link"));
let currentIndex = 0;
let openingLink = null;

document.querySelector("#year").textContent = new Date().getFullYear();

// Filters enhance the static gallery; all work remains available without JavaScript.
filters.hidden = false;

function categoryCards() {
    return cards.filter(card => activeCategory === "all" || card.dataset.category === activeCategory);
}

function collectionCards() {
    return categoryCards().filter(card => activeCollection === "all" || card.dataset.collection === activeCollection);
}

function updateGallery() {
    const detailKey = activeCollection === "merch" ? "format" : "tool";
    const matches = new Set(collectionCards().filter(card => activeDetail === "all" || card.dataset[detailKey] === activeDetail));
    for (const card of cards) card.hidden = !matches.has(card);
    visibleLinks = cards.filter(card => !card.hidden).map(card => card.querySelector(".work-link"));
    for (const button of filterButtons) button.setAttribute("aria-pressed", String(button.dataset.filter === activeCategory));
    for (const button of collectionFilters.querySelectorAll("button")) {
        button.setAttribute("aria-pressed", String(button.dataset.collection === activeCollection));
    }
    const collectionName = collections[activeCategory]?.find(([id]) => id === activeCollection)?.[1];
    const detailName = activeDetail === "all" ? "" : detailSelect.selectedOptions[0].textContent.replace(/ \(\d+\)$/, "");
    const scope = [activeCategory === "all" ? "All work" : categoryLabels[activeCategory], collectionName, detailName].filter(Boolean).join(" / ");
    gallerySummary.textContent = `${visibleLinks.length} ${visibleLinks.length === 1 ? "work" : "works"} · ${scope}`;
    filterStatus.textContent = `Showing ${visibleLinks.length} works. ${scope}.`;
}

function updateDetailFilter() {
    activeDetail = "all";
    const isMerch = activeCollection === "merch";
    const options = isMerch ? [["stickers", "Stickers"], ["cd", "CD"]] : [["procreate-pocket", "Procreate Pocket"], ["affinity-by-canva", "Affinity by Canva"]];
    const candidates = collectionCards();
    const key = isMerch ? "format" : "tool";
    detailFilter.hidden = activeCategory !== "artworks";
    detailLabel.textContent = isMerch ? "Merch type" : "Made with";
    detailSelect.replaceChildren(new Option(isMerch ? `All merch (${candidates.length})` : `All tools (${candidates.length})`, "all"));
    for (const [id, name] of options) {
        const count = candidates.filter(card => card.dataset[key] === id).length;
        if (count) detailSelect.add(new Option(`${name} (${count})`, id));
    }
    detailSelect.value = "all";
}

function updateCollectionFilters() {
    collectionFilters.replaceChildren();
    const options = collections[activeCategory] || [];
    refinements.hidden = !options.length;
    for (const [id, name] of [["all", `All ${categoryLabels[activeCategory]?.toLowerCase()}`], ...options]) {
        if (!options.length) break;
        const count = categoryCards().filter(card => id === "all" || card.dataset.collection === id).length;
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.collection = id;
        button.append(`${name} `);
        const tally = document.createElement("span");
        tally.setAttribute("aria-hidden", "true");
        tally.textContent = String(count).padStart(2, "0");
        button.append(tally);
        button.addEventListener("click", () => {
            activeCollection = id;
            updateDetailFilter();
            updateGallery();
        });
        collectionFilters.append(button);
    }
    updateDetailFilter();
}

for (const button of filterButtons) {
    const category = button.dataset.filter;
    const count = category === "all" ? cards.length : cards.filter(card => card.dataset.category === category).length;
    button.querySelector("[data-count]").textContent = String(count).padStart(2, "0");
    button.addEventListener("click", () => {
        activeCategory = category;
        activeCollection = "all";
        updateCollectionFilters();
        updateGallery();
    });
}
detailSelect.addEventListener("change", () => {
    activeDetail = detailSelect.value;
    updateGallery();
});
updateGallery();

function clearMedia() {
    const video = viewerMedia.querySelector("video");
    if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
    }
    viewerMedia.replaceChildren();
}

function showMediaError(link) {
    const message = document.createElement("p");
    message.className = "viewer-error";
    message.append("This work couldn't load. ", document.createElement("br"));
    const fallback = document.createElement("a");
    fallback.href = link.href;
    fallback.textContent = "Open the media directly ↗";
    message.append(fallback);
    viewerMedia.replaceChildren(message);
}

function displayWork(index) {
    clearMedia();
    currentIndex = index;
    const link = visibleLinks[index];
    const card = link.closest(".work-card");
    const thumbnail = link.querySelector("img");
    const isVideo = link.dataset.type === "video";
    viewerTitle.textContent = link.querySelector("h3").textContent;
    viewerCategory.textContent = card.dataset.label || categoryLabels[card.dataset.category];
    viewerPosition.textContent = `${String(index + 1).padStart(2, "0")} / ${String(visibleLinks.length).padStart(2, "0")}`;
    previousButton.disabled = index === 0;
    nextButton.disabled = index === visibleLinks.length - 1;

    const media = document.createElement(isVideo ? "video" : "img");
    if (isVideo) {
        media.controls = true;
        media.preload = "none";
        media.playsInline = true;
        media.poster = link.dataset.poster;
        media.setAttribute("aria-label", viewerTitle.textContent);
        const fallback = document.createElement("a");
        fallback.href = link.href;
        fallback.textContent = "Open the film directly";
        media.append(fallback);
    } else {
        media.alt = thumbnail.alt;
        media.decoding = "async";
    }
    media.addEventListener("error", () => {
        // A stopped video or image from the previous work must not replace the current one.
        if (viewerMedia.contains(media)) showMediaError(link);
    }, { once: true });
    media.src = link.href;
    viewerMedia.append(media);
}

// Keep direct media links as the fallback on browsers without native dialogs.
if (typeof viewer.showModal === "function") {
    for (const link of visibleLinks) {
        link.setAttribute("aria-haspopup", "dialog");
        link.addEventListener("click", event => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            openingLink = link;
            displayWork(visibleLinks.indexOf(link));
            viewer.showModal();
            document.body.classList.add("viewer-open");
        });
    }
}

viewer.querySelector(".viewer-close").addEventListener("click", () => viewer.close());
viewer.addEventListener("close", () => {
    clearMedia();
    document.body.classList.remove("viewer-open");
    openingLink?.focus({ preventScroll: true });
});

// Only a pointer press and release outside the dialog closes its backdrop.
let pressedBackdrop = false;
function outsideDialog(event) {
    const bounds = viewer.getBoundingClientRect();
    return event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
}
viewer.addEventListener("pointerdown", event => { pressedBackdrop = event.target === viewer && outsideDialog(event); });
viewer.addEventListener("click", event => {
    if (pressedBackdrop && event.target === viewer && outsideDialog(event)) viewer.close();
    pressedBackdrop = false;
});

function moveWork(step) {
    const index = currentIndex + step;
    if (index < 0 || index >= visibleLinks.length) return;
    displayWork(index);
    // Disabled navigation buttons cannot retain keyboard focus at the ends.
    if (document.activeElement === previousButton && previousButton.disabled) nextButton.focus();
    if (document.activeElement === nextButton && nextButton.disabled) previousButton.focus();
}
previousButton.addEventListener("click", () => moveWork(-1));
nextButton.addEventListener("click", () => moveWork(1));
viewer.addEventListener("keydown", event => {
    if (event.key === "Tab") {
        const controls = [...viewer.querySelectorAll('button:not(:disabled), a[href], video[controls]')];
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
        return;
    }
    // Preserve arrow keys for native video seeking and volume controls.
    if (viewerMedia.querySelector("video") || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        moveWork(event.key === "ArrowLeft" ? -1 : 1);
    }
});
