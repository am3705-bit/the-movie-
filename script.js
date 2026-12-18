
"use strict";

/* =====================================
   A NEW BEGINNING IN SEABROOK
   BUILD 2026-12-18.4
===================================== */

const BUILD_VERSION =
    document.querySelector('meta[name="build"]')?.content;

const RELOAD_GUARD_KEY = "seabrook_update_reload";
const UPDATE_PARAMETER = "_build_refresh";

const moviePlayer = document.getElementById("moviePlayer");
const playerMessage = document.getElementById("playerMessage");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const buildDisplay = document.getElementById("buildDisplay");

/* =====================================
   BUILD VERSION SYSTEM
===================================== */

function isValidBuildVersion(version) {
    if (typeof version !== "string") return false;

    const match = version.match(/^(\d{4}-\d{2}-\d{2})\.(\d+)$/);
    if (!match) return false;

    const date = new Date(match[1] + "T00:00:00Z");

    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === match[1];
}

function compareBuildVersions(a, b) {
    if (!isValidBuildVersion(a) || !isValidBuildVersion(b)) {
        return 0;
    }

    const [dateA, numberA] = a.split(".");
    const [dateB, numberB] = b.split(".");

    if (dateA !== dateB) return dateA > dateB ? 1 : -1;

    return Number(numberA) === Number(numberB)
        ? 0
        : Number(numberA) > Number(numberB) ? 1 : -1;
}

function showPlayerMessage(message) {
    if (playerMessage) playerMessage.textContent = message;
}

/* =====================================
   CHECK FOR WEBSITE UPDATES
===================================== */

async function checkForNewerBuild() {
    if (!isValidBuildVersion(BUILD_VERSION)) return false;

    try {
        const pageURL = new URL(window.location.href);

        pageURL.searchParams.set("_build_check", Date.now());
        pageURL.searchParams.delete(UPDATE_PARAMETER);

        const response = await fetch(pageURL.toString(), {
            cache: "no-store",
            headers: { "Cache-Control": "no-cache" }
        });

        if (!response.ok) return false;

        const html = await response.text();
        const page = new DOMParser().parseFromString(html, "text/html");
        const remoteVersion =
            page.querySelector('meta[name="build"]')?.content;

        if (compareBuildVersions(BUILD_VERSION, remoteVersion) <= 0) {
            return false;
        }

        const currentURL = new URL(window.location.href);

        // URL guard prevents reload loops even if storage is blocked.
        if (currentURL.searchParams.get(UPDATE_PARAMETER) === remoteVersion) {
            showPlayerMessage("A newer version is available. Please reload.");
            return true;
        }

        let alreadyReloaded = false;

        try {
            alreadyReloaded =
                sessionStorage.getItem(RELOAD_GUARD_KEY) === remoteVersion;
        } catch (error) {
            console.warn("Session storage unavailable.");
        }

        if (alreadyReloaded) {
            showPlayerMessage("A newer version is available. Please reload.");
            return true;
        }

        try {
            sessionStorage.setItem(RELOAD_GUARD_KEY, remoteVersion);
        } catch (error) {
            console.warn("Could not save update guard.");
        }

        currentURL.searchParams.set(UPDATE_PARAMETER, remoteVersion);
        currentURL.searchParams.set("_cache_bust", Date.now());

        window.location.replace(currentURL.toString());
        return true;

    } catch (error) {
        console.warn("Update check failed:", error);
        return false;
    }
}

/* =====================================
   MOVIE AVAILABILITY
===================================== */

function movieIsAvailable() {
    if (!moviePlayer) return false;

    return Boolean(
        moviePlayer.getAttribute("src") ||
        moviePlayer.querySelector("source") ||
        moviePlayer.currentSrc
    );
}

/* =====================================
   START MOVIE
===================================== */

async function startMovie() {
    if (!moviePlayer) return;

    startButton.disabled = true;

    const updateFound = await checkForNewerBuild();

    if (updateFound) return;

    startButton.disabled = false;

    if (!movieIsAvailable()) {
        showPlayerMessage(
            "The movie is not ready yet. The video file has not been added."
        );
        return;
    }

    try {
        await moviePlayer.play();
        showPlayerMessage("Now playing: A New Beginning in Seabrook");
    } catch (error) {
        console.error(error);
        showPlayerMessage("The movie could not start. Please try again.");
    }
}

/* =====================================
   RESTART MOVIE
===================================== */

async function restartMovie() {
    if (!moviePlayer) return;

    restartButton.disabled = true;

    const updateFound = await checkForNewerBuild();

    if (updateFound) return;

    restartButton.disabled = false;

    if (!movieIsAvailable()) {
        showPlayerMessage("The movie video file has not been added yet.");
        return;
    }

    try {
        moviePlayer.currentTime = 0;
        await moviePlayer.play();
        showPlayerMessage("Restarting the movie...");
    } catch (error) {
        console.error(error);
        showPlayerMessage("The movie could not be restarted.");
    }
}

/* =====================================
   PLAYER EVENTS
===================================== */

function initializeWebsite() {
    if (buildDisplay) {
        buildDisplay.textContent = BUILD_VERSION || "Unknown";
    }

    if (startButton) {
        startButton.addEventListener("click", startMovie);
    }

    if (restartButton) {
        restartButton.addEventListener("click", restartMovie);
    }

    if (moviePlayer) {
        moviePlayer.addEventListener("playing", () => {
            showPlayerMessage("Now playing: A New Beginning in Seabrook");
        });

        moviePlayer.addEventListener("waiting", () => {
            showPlayerMessage("Loading movie...");
        });

        moviePlayer.addEventListener("ended", () => {
            showPlayerMessage("THE END... PART 2 IS COMING!");
        });

        moviePlayer.addEventListener("error", () => {
            showPlayerMessage("There was a problem loading the movie.");
        });
    }

    checkForNewerBuild();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeWebsite);
} else {
    initializeWebsite();
}
