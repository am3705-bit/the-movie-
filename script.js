
/* =========================================
   A NEW BEGINNING IN SEABROOK
   COMPLETE JAVASCRIPT
   ========================================= */


/* =========================================
   1. BUILD CONFIGURATION
========================================= */

"use strict";

const BUILD_VERSION =
    document.querySelector('meta[name="build"]')?.content;

const RELOAD_GUARD_KEY =
    "seabrook_update_reload";

const UPDATE_PARAMETER =
    "_build_refresh";


/* =========================================
   2. ELEMENT REFERENCES
========================================= */

const moviePlayer =
    document.getElementById("moviePlayer");

const playerMessage =
    document.getElementById("playerMessage");

const startButton =
    document.getElementById("startButton");

const restartButton =
    document.getElementById("restartButton");

const buildDisplay =
    document.getElementById("buildDisplay");


/* =========================================
   3. INITIALIZATION
========================================= */

function initializeWebsite() {

    if (!BUILD_VERSION) {
        console.error("Build version is missing.");
        return;
    }

    if (buildDisplay) {
        buildDisplay.textContent = BUILD_VERSION;
    }

    if (startButton) {
        startButton.addEventListener(
            "click",
            startMovie
        );
    }

    if (restartButton) {
        restartButton.addEventListener(
            "click",
            restartMovie
        );
    }

    if (moviePlayer) {

        moviePlayer.addEventListener(
            "ended",
            handleMovieEnded
        );

        moviePlayer.addEventListener(
            "error",
            handleMovieError
        );

        moviePlayer.addEventListener(
            "playing",
            handleMoviePlaying
        );

        moviePlayer.addEventListener(
            "waiting",
            handleMovieWaiting
        );
    }

    // Check for a newer website version on page load.
    // This check does not run periodically during playback.

    checkForNewerBuild();
}


/* =========================================
   4. MESSAGE SYSTEM
========================================= */

function showPlayerMessage(message) {

    if (!playerMessage) {
        return;
    }

    playerMessage.textContent = message;
}


/* =========================================
   5. BUILD VERSION VALIDATION
========================================= */

function isValidBuildVersion(version) {

    if (typeof version !== "string") {
        return false;
    }

    const pattern =
        /^\d{4}-\d{2}-\d{2}\.\d+$/;

    if (!pattern.test(version)) {
        return false;
    }

    const datePart = version.split(".")[0];

    const date = new Date(
        datePart + "T00:00:00Z"
    );

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === datePart
    );
}


/* =========================================
   6. COMPARE BUILD VERSIONS
========================================= */

function compareBuildVersions(
    currentVersion,
    publishedVersion
) {

    if (
        !isValidBuildVersion(currentVersion) ||
        !isValidBuildVersion(publishedVersion)
    ) {
        return 0;
    }

    const currentParts =
        currentVersion.split(".");

    const publishedParts =
        publishedVersion.split(".");

    // Compare the date first.

    if (publishedParts[0] > currentParts[0]) {
        return 1;
    }

    if (publishedParts[0] < currentParts[0]) {
        return -1;
    }

    // Compare the build number when dates match.

    const currentNumber =
        Number(currentParts[1]);

    const publishedNumber =
        Number(publishedParts[1]);

    if (publishedNumber > currentNumber) {
        return 1;
    }

    if (publishedNumber < currentNumber) {
        return -1;
    }

    return 0;
}


/* =========================================
   7. CHECK FOR A NEWER BUILD
========================================= */

async function checkForNewerBuild() {

    if (!isValidBuildVersion(BUILD_VERSION)) {

        console.error(
            "The current build version is invalid."
        );

        return false;
    }

    try {

        const pageURL =
            new URL(window.location.href);

        // Cache-busting parameters.

        pageURL.searchParams.set(
            "_build_check",
            Date.now().toString()
        );

        pageURL.searchParams.delete(
            UPDATE_PARAMETER
        );

        const response = await fetch(
            pageURL.toString(),
            {
                method: "GET",
                cache: "no-store",
                headers: {
                    "Cache-Control": "no-cache"
                }
            }
        );

        if (!response.ok) {

            console.warn(
                "Could not check the published build."
            );

            return false;
        }

        const html = await response.text();

        const publishedDocument =
            new DOMParser().parseFromString(
                html,
                "text/html"
            );

        const publishedMeta =
            publishedDocument.querySelector(
                'meta[name="build"]'
            );

        if (!publishedMeta) {
            return false;
        }

        const publishedVersion =
            publishedMeta.getAttribute("content");

        if (!isValidBuildVersion(publishedVersion)) {
            return false;
        }

        const comparison =
            compareBuildVersions(
                BUILD_VERSION,
                publishedVersion
            );

        // No newer version exists.

        if (comparison <= 0) {
            return false;
        }

        console.log(
            "A newer build was found:",
            publishedVersion
        );

        // Prevent repeated automatic reloads.

        let alreadyReloaded = false;

        try {

            alreadyReloaded =
                sessionStorage.getItem(
                    RELOAD_GUARD_KEY
                ) === publishedVersion;

        } catch (error) {

            console.warn(
                "Session storage is unavailable."
            );

        }

        if (alreadyReloaded) {

            showPlayerMessage(
                "A newer version is available. " +
                "Please reload the website."
            );

            return true;
        }

        // Record the update before reloading.

        try {

            sessionStorage.setItem(
                RELOAD_GUARD_KEY,
                publishedVersion
            );

        } catch (error) {

            console.warn(
                "Could not save the reload guard."
            );

        }

        // Reload the website with a unique URL.

        const reloadURL =
            new URL(window.location.href);

        reloadURL.searchParams.set(
            UPDATE_PARAMETER,
            publishedVersion
        );

        reloadURL.searchParams.set(
            "_cache_bust",
            Date.now().toString()
        );

        window.location.replace(
            reloadURL.toString()
        );

        return true;

    } catch (error) {

        console.warn(
            "Build update check failed:",
            error
        );

        // If the internet is unavailable,
        // continue using the currently loaded website.

        return false;
    }
}


/* =========================================
   8. CHECK MOVIE AVAILABILITY
========================================= */

function movieIsAvailable() {

    if (!moviePlayer) {
        return false;
    }

    const hasDirectSource =
        Boolean(moviePlayer.getAttribute("src"));

    const hasCurrentSource =
        Boolean(moviePlayer.currentSrc);

    const hasSourceElement =
        Boolean(
            moviePlayer.querySelector("source")
        );

    return (
        hasDirectSource ||
        hasCurrentSource ||
        hasSourceElement
    );
}


/* =========================================
   9. START MOVIE
========================================= */

async function startMovie() {

    if (!moviePlayer) {
        return;
    }

    // Always check for a newer build before starting.

    if (startButton) {
        startButton.disabled = true;
    }

    const updateFound =
        await checkForNewerBuild();

    if (updateFound) {
        return;
    }

    if (startButton) {
        startButton.disabled = false;
    }

    // The actual movie has not been added yet.

    if (!movieIsAvailable()) {

        showPlayerMessage(
            "The movie is currently in production. " +
            "Please check back when it is ready!"
        );

        return;
    }

    try {

        await moviePlayer.play();

        showPlayerMessage(
            "Now playing: A New Beginning in Seabrook"
        );

    } catch (error) {

        console.error(
            "Movie playback error:",
            error
        );

        showPlayerMessage(
            "The movie could not be started. " +
            "Please try again."
        );

    }
}


/* =========================================
   10. RESTART MOVIE
========================================= */

async function restartMovie() {

    if (!moviePlayer) {
        return;
    }

    if (restartButton) {
        restartButton.disabled = true;
    }

    // Check for updates before restarting.

    const updateFound =
        await checkForNewerBuild();

    if (updateFound) {
        return;
    }

    if (restartButton) {
        restartButton.disabled = false;
    }

    if (!movieIsAvailable()) {

        showPlayerMessage(
            "The movie is not available yet."
        );

        return;
    }

    try {

        moviePlayer.currentTime = 0;

        await moviePlayer.play();

        showPlayerMessage(
            "Restarting A New Beginning in Seabrook..."
        );

    } catch (error) {

        console.error(
            "Movie restart error:",
            error
        );

        showPlayerMessage(
            "The movie could not be restarted."
        );

    }
}


/* =========================================
   11. MOVIE PLAYBACK EVENTS
========================================= */

function handleMoviePlaying() {

    showPlayerMessage(
        "Now playing: A New Beginning in Seabrook"
    );

}

function handleMovieWaiting() {

    showPlayerMessage(
        "Loading movie..."
    );

}

function handleMovieEnded() {

    showPlayerMessage(
        "Thank you for watching " +
        "A New Beginning in Seabrook!"
    );

}

function handleMovieError() {

    showPlayerMessage(
        "There was a problem loading the movie."
    );

}


/* =========================================
   12. START WEBSITE
========================================= */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeWebsite
    );

} else {

    initializeWebsite();

}
