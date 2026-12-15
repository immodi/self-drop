(() => {
    "use strict";

    const body = document.body;
    const timeline = document.getElementById("timeline");
    const textForm = document.getElementById("text-form");
    const textarea = document.getElementById("text");
    const fileForm = document.getElementById("file-form");
    const fileInput = document.getElementById("file-input");
    const folderInput = document.getElementById("folder-input");
    const folderLabel = document.querySelector('label[for="folder-input"]');
    const uploadMeter = document.getElementById("upload-meter");
    const uploadLabel = document.getElementById("upload-label");
    const uploadPercent = document.getElementById("upload-percent");
    const uploadTrack = document.getElementById("upload-track");
    const uploadBar = document.getElementById("upload-bar");
    const dropOverlay = document.getElementById("drop-overlay");
    const itemCount = document.getElementById("item-count");
    const connection = document.getElementById("connection");
    const connectionDot = document.getElementById("connection-dot");
    const connectionLabel = document.getElementById("connection-label");
    const sidebar = document.getElementById("sidebar");
    const sidebarBackdrop = document.getElementById("sidebar-backdrop");
    const sidebarOpen = document.getElementById("sidebar-open");
    const sidebarClose = document.getElementById("sidebar-close");
    const chatList = document.getElementById("chat-list");
    const lightbox = document.getElementById("lightbox");
    const lightboxImage = document.getElementById("lightbox-image");
    const lightboxClose = document.getElementById("lightbox-close");
    const toast = document.getElementById("toast");
    const toastDot = document.getElementById("toast-dot");
    const toastMessage = document.getElementById("toast-message");
    const settingsForm = document.getElementById("settings-form");
    const settingsUrl = document.getElementById("settings-url");
    const settingsError = document.getElementById("settings-error");
    const settingsSave = document.getElementById("settings-save");
    const settingsCurrent = document.getElementById("settings-current");
    const settingsCopy = document.getElementById("settings-copy");
    const searchForm = document.getElementById("search-form");
    const searchInput = document.getElementById("search-input");
    const searchResults = document.getElementById("search-results");
    const mainContent = document.getElementById("main-content");

    let refreshTimer = null;
    let searchTimer = null;
    let searchAbort = null;
    let toastTimer = null;
    let uploadHideTimer = null;
    let uploadProgress = 0;
    let dragDepth = 0;

    // ---------------------------------------------------------------- timeline

    const updateCount = () => {
        if (!timeline || !itemCount) return;
        const count = timeline.querySelectorAll("article").length;
        itemCount.textContent = count === 1 ? "1 item" : count + " items";
    };

    const scheduleRefresh = () => {
        window.clearTimeout(refreshTimer);
        refreshTimer = window.setTimeout(() => {
            if (window.htmx) window.htmx.trigger(body, "item-changed");
            if (searchActive()) scheduleSearch();
        }, 50);
    };

    // ------------------------------------------------------------------ search

    const searchActive = () => Boolean(searchInput && searchInput.value.trim().length > 0);

    const clearSearchResults = () => {
        window.clearTimeout(searchTimer);
        searchAbort?.abort();
        searchAbort = null;
        if (searchResults) {
            searchResults.innerHTML = "";
            searchResults.classList.add("hidden");
        }
        mainContent?.classList.remove("hidden");
    };

    const runSearch = async () => {
        if (!searchInput || !searchResults || !mainContent) return;
        const query = searchInput.value.trim();
        if (!query) {
            clearSearchResults();
            return;
        }

        const params = new URLSearchParams({ q: query });

        searchAbort?.abort();
        const controller = new AbortController();
        searchAbort = controller;

        try {
            const response = await fetch("/ui/search?" + params.toString(), {
                signal: controller.signal,
                headers: { "Accept": "text/html" }
            });
            if (!response.ok) throw new Error("search failed");
            const html = await response.text();
            if (controller.signal.aborted) return;
            searchResults.innerHTML = html;
            searchResults.classList.remove("hidden");
            mainContent.classList.add("hidden");
            restoreLoadedPreviews();
        } catch (error) {
            if (error?.name !== "AbortError") showToast("Search failed", true);
        }
    };

    const scheduleSearch = () => {
        if (!searchActive()) {
            searchAbort?.abort();
            searchAbort = null;
            window.clearTimeout(searchTimer);
            searchTimer = window.setTimeout(() => {
                if (!searchActive()) clearSearchResults();
            }, 120);
            return;
        }
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(runSearch, 220);
    };

    searchInput?.addEventListener("input", scheduleSearch);
    searchInput?.addEventListener("search", scheduleSearch);
    searchInput?.addEventListener("keydown", (event) => {
        if (event.key === "Enter") event.preventDefault();
    });
    searchForm?.addEventListener("submit", (event) => event.preventDefault());

    // ------------------------------------------------------------------- toast

    const showToast = (message, isError = false) => {
        if (!toast || !toastMessage || !toastDot) return;
        toastMessage.textContent = message;
        toastDot.className = "size-2 rounded-full " + (isError ? "bg-rose-400" : "bg-emerald-400");
        toast.classList.remove("hidden");
        toast.classList.add("flex");
        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            toast.classList.add("hidden");
            toast.classList.remove("flex");
        }, 2600);
    };

    // ---------------------------------------------------------------- sidebar

    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const SIDEBAR_KEY = "selfdrop:sidebar";

    const storedSidebarOpen = () => {
        try {
            return window.localStorage.getItem(SIDEBAR_KEY) !== "closed";
        } catch {
            return true;
        }
    };

    const setSidebar = (open, persist = true) => {
        if (!sidebar) return;
        const desktop = desktopQuery.matches;
        sidebar.dataset.open = open ? "true" : "false";

        sidebar.classList.toggle("-translate-x-full", !open);
        sidebar.classList.toggle("translate-x-0", open);
        if (desktop) {
            sidebar.classList.toggle("md:hidden", !open);
        } else {
            sidebar.classList.remove("md:hidden");
        }

        if (sidebarBackdrop) {
            sidebarBackdrop.classList.toggle("hidden", desktop || !open);
        }
        if (sidebarOpen) {
            sidebarOpen.classList.toggle("md:hidden", desktop && open);
            sidebarOpen.setAttribute("aria-expanded", String(open));
        }
        body.classList.toggle("overflow-hidden", !desktop && open);

        if (persist) {
            try {
                window.localStorage.setItem(SIDEBAR_KEY, open ? "open" : "closed");
            } catch {
                // Private mode can reject writes; the toggle still works per page.
            }
        }
    };

    setSidebar(desktopQuery.matches ? storedSidebarOpen() : false, false);

    sidebarOpen?.addEventListener("click", () => setSidebar(true));
    sidebarClose?.addEventListener("click", () => setSidebar(false));
    sidebarBackdrop?.addEventListener("click", () => setSidebar(false));

    desktopQuery.addEventListener("change", (event) => {
        setSidebar(event.matches ? storedSidebarOpen() : false, false);
    });

    // ----------------------------------------------------------- chat renaming

    const closeChatRename = (item) => {
        if (!item) return;
        const row = item.querySelector("[data-chat-row]");
        const form = item.querySelector("[data-rename-form]");
        row?.classList.remove("hidden");
        row?.classList.add("flex");
        form?.classList.add("hidden");
        form?.classList.remove("flex");
    };

    const closeAllChatRenames = () => {
        chatList?.querySelectorAll("li").forEach(closeChatRename);
    };

    chatList?.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;

        const cancel = event.target.closest("[data-chat-rename-cancel]");
        if (cancel) {
            closeChatRename(cancel.closest("li"));
            return;
        }

        const rename = event.target.closest("[data-chat-rename]");
        if (!rename) return;

        const item = rename.closest("li");
        const form = item?.querySelector("[data-rename-form]");
        const row = item?.querySelector("[data-chat-row]");
        const input = form?.querySelector("input[name='name']");
        if (!item || !form || !row) return;

        closeAllChatRenames();
        row.classList.add("hidden");
        row.classList.remove("flex");
        form.classList.remove("hidden");
        form.classList.add("flex");
        input?.focus();
        input?.select();
    });

    chatList?.addEventListener("keydown", (event) => {
        if (event.key !== "Escape" || !(event.target instanceof Element)) return;
        const form = event.target.closest("[data-rename-form]");
        if (!form) return;
        event.preventDefault();
        event.stopPropagation();
        closeChatRename(form.closest("li"));
    });

    // ----------------------------------------------------------- media previews

    const loadedPreviews = new Set();

    const loadPreview = (button, remember = true) => {
        if (!(button instanceof Element) || button.dataset.previewLoaded === "true") return;

        const container = button.closest("[data-preview-container]");
        const media = container?.querySelector("[data-preview-src]");
        const target = container?.querySelector("[data-preview-target]");
        if (!container || !target
                || (!(media instanceof HTMLImageElement) && !(media instanceof HTMLVideoElement))) {
            return;
        }

        const src = media.getAttribute("data-preview-src");
        if (!src) return;

        if (remember && button.dataset.previewId) {
            loadedPreviews.add(button.dataset.previewId);
        }

        const article = button.closest("article");
        const isVideo = media instanceof HTMLVideoElement;
        const reveal = () => {
            container.classList.remove("min-h-40");
            target.classList.remove("hidden");
            target.classList.add("block");
            button.remove();

            if (isVideo) {
                const fullscreen = article?.querySelector("[data-video-fullscreen]");
                fullscreen?.classList.remove("hidden");
                fullscreen?.classList.add("inline-flex");
            }
        };

        media.addEventListener("error", () => {
            media.removeAttribute("src");
            if (isVideo) media.load();
            button.disabled = false;
            button.dataset.previewLoaded = "false";
            if (button.dataset.previewId) loadedPreviews.delete(button.dataset.previewId);
            showToast(isVideo ? "Could not load video preview" : "Could not load image preview", true);
        }, { once: true });
        media.addEventListener(isVideo ? "loadedmetadata" : "load", reveal, { once: true });

        button.disabled = true;
        button.dataset.previewLoaded = "true";
        media.setAttribute("src", src);

        if (isVideo && remember) {
            media.play().catch(() => {});
        }
    };

    const restoreLoadedPreviews = () => {
        if (loadedPreviews.size === 0) return;
        timeline?.querySelectorAll("[data-preview-load]").forEach((button) => {
            if (loadedPreviews.has(button.dataset.previewId)) loadPreview(button, false);
        });
    };

    // ------------------------------------------------------------- media viewer

    let lightboxLockedScroll = false;

    const openLightbox = (src, alt) => {
        if (!lightbox || !lightboxImage || !src) return;
        lightboxImage.src = src;
        lightboxImage.alt = alt || "";
        lightbox.classList.remove("hidden");
        lightbox.classList.add("flex");
        if (!body.classList.contains("overflow-hidden")) {
            body.classList.add("overflow-hidden");
            lightboxLockedScroll = true;
        }
        lightboxClose?.focus();
    };

    const closeLightbox = () => {
        if (!lightbox) return;
        lightbox.classList.add("hidden");
        lightbox.classList.remove("flex");
        if (lightboxImage) {
            lightboxImage.removeAttribute("src");
            lightboxImage.alt = "";
        }
        if (lightboxLockedScroll) {
            body.classList.remove("overflow-hidden");
            lightboxLockedScroll = false;
        }
    };

    const videoFullscreen = (video) => {
        try {
            if (typeof video.requestFullscreen === "function") {
                video.requestFullscreen().catch(() => {
                    if (typeof video.webkitEnterFullscreen === "function") {
                        video.webkitEnterFullscreen();
                    } else {
                        showToast("Fullscreen is not available", true);
                    }
                });
            } else if (typeof video.webkitEnterFullscreen === "function") {
                video.webkitEnterFullscreen();
            } else {
                showToast("Fullscreen is not available", true);
            }
        } catch {
            showToast("Fullscreen is not available", true);
        }
    };

    document.addEventListener("click", (event) => {
        if (!(event.target instanceof Element)) return;

        const preview = event.target.closest("[data-preview-load]");
        if (preview) {
            event.preventDefault();
            loadPreview(preview);
            return;
        }

        const fullscreen = event.target.closest("[data-video-fullscreen]");
        if (fullscreen) {
            const video = fullscreen.closest("article")?.querySelector("video");
            if (video) videoFullscreen(video);
            return;
        }

        if (event.target.closest("#lightbox-close") || event.target === lightbox) {
            closeLightbox();
            return;
        }

        const lightboxTrigger = event.target.closest("[data-lightbox-src]");
        if (!lightboxTrigger) return;
        event.preventDefault();
        openLightbox(lightboxTrigger.dataset.lightboxSrc, lightboxTrigger.dataset.lightboxAlt);
    });

    document.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return;
        if (lightbox && !lightbox.classList.contains("hidden")) {
            closeLightbox();
            return;
        }
        if (sidebar?.dataset.open !== "true") return;
        setSidebar(false);
        sidebarOpen?.focus();
    });

    // -------------------------------------------------------------- connection

    const setConnection = (state, label) => {
        if (!connection || !connectionDot || !connectionLabel) return;
        connection.dataset.state = state;
        connectionLabel.textContent = label;
        const color = state === "live"
            ? "bg-emerald-500"
            : state === "offline"
                ? "bg-rose-500"
                : "bg-amber-400";
        connectionDot.className = "size-2 rounded-full " + color;
    };

    if ("EventSource" in window && connection) {
        const since = Number(body.dataset.since || "0") || 0;
        const source = new EventSource("/messages?since=" + encodeURIComponent(since));

        source.addEventListener("open", () => setConnection("live", "Live"));
        source.addEventListener("heartbeat", () => setConnection("live", "Live"));
        ["item-added", "item-updated", "item-deleted"].forEach((name) => {
            source.addEventListener(name, scheduleRefresh);
        });
        source.addEventListener("error", () => {
            const closed = source.readyState === EventSource.CLOSED;
            setConnection(closed ? "offline" : "connecting", closed ? "Offline" : "Reconnecting…");
        });
    } else {
        setConnection("offline", "Live updates unavailable");
    }

    // ------------------------------------------------------------------ upload

    const uploadFiles = (files) => {
        if (!fileForm || !fileInput || !files || files.length === 0) return;
        if (typeof DataTransfer === "undefined") {
            showToast("This browser cannot drop files here", true);
            return;
        }

        const transfer = new DataTransfer();
        Array.from(files).forEach((file) => transfer.items.add(file));
        fileInput.files = transfer.files;
        fileForm.requestSubmit();
    };

    const formatBytes = (bytes) => {
        if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
        const units = ["B", "KB", "MB", "GB", "TB"];
        const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
        const value = bytes / Math.pow(1024, exponent);
        const decimals = value >= 10 || exponent === 0 ? 0 : 1;
        return value.toFixed(decimals) + " " + units[exponent];
    };

    const uploadSummary = () => {
        const files = fileInput?.files;
        if (!files || files.length === 0) return "Uploading…";
        const totalBytes = Array.from(files).reduce((sum, file) => sum + file.size, 0);
        const size = formatBytes(totalBytes);
        return files.length === 1
            ? files[0].name + " · " + size
            : files.length + " files · " + size;
    };

    const setUploadProgress = (percent) => {
        if (!uploadBar || !uploadPercent || !uploadTrack) return;
        uploadProgress = Math.max(uploadProgress, Math.min(100, percent));
        const rounded = Math.round(uploadProgress);
        uploadBar.style.width = uploadProgress + "%";
        uploadPercent.textContent = rounded + "%";
        uploadTrack.setAttribute("aria-valuenow", String(rounded));
    };

    const showUploadMeter = () => {
        if (!uploadMeter) return;
        window.clearTimeout(uploadHideTimer);
        uploadProgress = 0;
        if (uploadLabel) uploadLabel.textContent = uploadSummary();
        if (uploadBar) {
            uploadBar.className = "h-full w-0 rounded-full bg-indigo-600 transition-[width] duration-150 ease-out dark:bg-indigo-500";
        }
        uploadMeter.classList.remove("hidden");
        setUploadProgress(0);
    };

    const finishUploadMeter = (successful) => {
        if (!uploadMeter) return;
        if (successful) {
            setUploadProgress(100);
            if (uploadBar) {
                uploadBar.className = "h-full rounded-full bg-emerald-500 transition-[width] duration-150 ease-out";
            }
            if (uploadLabel) uploadLabel.textContent = "Upload complete";
        } else if (uploadBar) {
            uploadBar.className = "h-full rounded-full bg-rose-500 transition-[width] duration-150 ease-out";
            if (uploadLabel) uploadLabel.textContent = "Upload failed";
        }

        window.clearTimeout(uploadHideTimer);
        uploadHideTimer = window.setTimeout(() => {
            uploadMeter.classList.add("hidden");
        }, successful ? 900 : 1600);
    };

    const UPLOAD_BATCH_BYTES = 1024 * 1024 * 1024;

    const batchUploadEntries = (entries) => {
        const batches = [];
        let current = [];
        let currentBytes = 0;
        entries.forEach((entry) => {
            const size = entry.file.size;
            if (current.length > 0 && currentBytes + size > UPLOAD_BATCH_BYTES) {
                batches.push(current);
                current = [];
                currentBytes = 0;
            }
            current.push(entry);
            currentBytes += size;
        });
        if (current.length > 0) batches.push(current);
        return batches;
    };

    const sendUploadBatch = (chatId, batch, onProgress) => new Promise((resolve, reject) => {
        const data = new FormData();
        batch.forEach((entry) => data.append("files", entry.file, entry.name || entry.file.name));

        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/upload/file?chatId=" + encodeURIComponent(chatId));
        xhr.upload.addEventListener("progress", (event) => {
            if (!event.lengthComputable || event.total <= 0) return;
            onProgress(event.loaded / event.total);
        });
        xhr.addEventListener("load", () => {
            if (xhr.status >= 200 && xhr.status < 300) {
                resolve();
                return;
            }
            let message = "Request failed";
            try {
                const problem = JSON.parse(xhr.responseText);
                if (problem.detail) message = problem.detail;
            } catch {
                // Not a ProblemDetail response; keep the generic message.
            }
            reject(new Error(message));
        });
        xhr.addEventListener("error", () => reject(new Error("Network error")));
        xhr.send(data);
    });

    const uploadEntries = async (entries) => {
        if (!fileForm || !uploadMeter || !entries || entries.length === 0) return;
        const chatId = fileForm.querySelector("input[name='chatId']")?.value;
        if (!chatId) return;

        const totalBytes = entries.reduce((sum, entry) => sum + entry.file.size, 0);
        const batches = batchUploadEntries(entries);
        const label = entries.length === 1
            ? entries[0].name + " · " + formatBytes(totalBytes)
            : entries.length + " files · " + formatBytes(totalBytes);

        window.clearTimeout(uploadHideTimer);
        uploadProgress = 0;
        if (uploadLabel) uploadLabel.textContent = label;
        if (uploadBar) {
            uploadBar.className = "h-full w-0 rounded-full bg-indigo-600 transition-[width] duration-150 ease-out dark:bg-indigo-500";
        }
        uploadMeter.classList.remove("hidden");
        setUploadProgress(0);

        let completedBytes = 0;
        for (let index = 0; index < batches.length; index++) {
            const batch = batches[index];
            const batchBytes = batch.reduce((sum, entry) => sum + entry.file.size, 0);
            if (batches.length > 1 && uploadLabel) {
                uploadLabel.textContent = entries.length === 1
                    ? `${label} (batch ${index + 1}/${batches.length})`
                    : `Uploading ${entries.length} files (batch ${index + 1}/${batches.length})…`;
            }
            try {
                await sendUploadBatch(chatId, batch, (fraction) => {
                    const loaded = completedBytes + batchBytes * Math.max(0, Math.min(1, fraction));
                    setUploadProgress((loaded / Math.max(1, totalBytes)) * 100);
                });
            } catch (error) {
                finishUploadMeter(false);
                showToast(error?.message || "Network error", true);
                return;
            }
            completedBytes += batchBytes;
            setUploadProgress((completedBytes / Math.max(1, totalBytes)) * 100);
        }
        finishUploadMeter(true);
        scheduleRefresh();
        showToast(entries.length === 1 ? "File added" : entries.length + " files added");
    };

    const readDirectoryEntries = (reader) => new Promise((resolve, reject) => {
        const collected = [];
        const readBatch = () => {
            reader.readEntries((batch) => {
                if (batch.length === 0) {
                    resolve(collected);
                    return;
                }
                collected.push(...batch);
                readBatch();
            }, reject);
        };
        readBatch();
    });

    const readEntryTree = (entry, parent) => new Promise((resolve) => {
        if (entry.isFile) {
            entry.file((file) => {
                const name = parent ? parent + "/" + entry.name : entry.name;
                resolve([{ file, name }]);
            }, () => resolve([]));
            return;
        }
        if (entry.isDirectory) {
            const dirPath = parent ? parent + "/" + entry.name : entry.name;
            readDirectoryEntries(entry.createReader())
                .then(async (children) => {
                    const result = [];
                    for (const child of children) {
                        result.push(...await readEntryTree(child, dirPath));
                    }
                    resolve(result);
                })
                .catch(() => resolve([]));
            return;
        }
        resolve([]);
    });

    const readDroppedEntries = async (dataTransfer) => {
        // webkitGetAsEntry() must be called while the drop event is still active.
        const roots = Array.from(dataTransfer?.items || [])
            .map((item) => (typeof item.webkitGetAsEntry === "function" ? item.webkitGetAsEntry() : null))
            .filter(Boolean);
        if (roots.length === 0) {
            return Array.from(dataTransfer?.files || []).map((file) => ({ file, name: file.name }));
        }
        const entries = [];
        for (const root of roots) {
            entries.push(...await readEntryTree(root, ""));
        }
        return entries;
    };

    fileInput?.addEventListener("change", () => {
        if (fileInput.files && fileInput.files.length > 0) fileForm.requestSubmit();
    });

    folderInput?.addEventListener("change", () => {
        const entries = Array.from(folderInput.files || []).map((file) => ({
            file,
            name: file.webkitRelativePath || file.name,
        }));
        folderInput.value = "";
        if (entries.length > 0) uploadEntries(entries);
    });

    // WebKitGTK has no directory option in its file chooser, so the desktop
    // shell provides a native multi-folder picker and streams the files itself.
    const desktopFolderBridge = () => {
        const handler = window.webkit?.messageHandlers?.selfdrop;
        return handler && typeof handler.postMessage === "function" ? handler : null;
    };

    const beginExternalUploadMeter = (label) => {
        if (!uploadMeter) return;
        window.clearTimeout(uploadHideTimer);
        uploadProgress = 0;
        if (uploadLabel) uploadLabel.textContent = label || "Uploading…";
        if (uploadBar) {
            uploadBar.className = "h-full w-0 rounded-full bg-indigo-600 transition-[width] duration-150 ease-out dark:bg-indigo-500";
        }
        uploadMeter.classList.remove("hidden");
        setUploadProgress(0);
    };

    const requestDesktopFolderUpload = () => {
        const bridge = desktopFolderBridge();
        if (!bridge) return false;
        const chatId = fileForm?.querySelector("input[name='chatId']")?.value;
        if (!chatId) return false;
        beginExternalUploadMeter("Choose folders to upload…");
        try {
            bridge.postMessage(JSON.stringify({ action: "upload-folder", chatId }));
        } catch {
            finishUploadMeter(false);
            showToast("Could not open the folder picker", true);
            return false;
        }
        return true;
    };

    folderLabel?.addEventListener("click", (event) => {
        if (!desktopFolderBridge()) return;
        event.preventDefault();
        requestDesktopFolderUpload();
    });

    folderInput?.addEventListener("click", (event) => {
        if (!desktopFolderBridge()) return;
        event.preventDefault();
        requestDesktopFolderUpload();
    });

    window.addEventListener("selfdrop-folder-upload", (event) => {
        const detail = event.detail || {};
        if (detail.status === "start") {
            beginExternalUploadMeter(detail.label);
            return;
        }
        if (detail.status === "progress") {
            if (detail.label && uploadLabel) uploadLabel.textContent = detail.label;
            if (Number.isFinite(detail.total) && detail.total > 0) {
                setUploadProgress((detail.loaded / detail.total) * 100);
            }
            return;
        }
        if (detail.status === "finished") {
            finishUploadMeter(true);
            scheduleRefresh();
            showToast(detail.message || "Folder uploaded");
            return;
        }
        if (detail.status === "error") {
            finishUploadMeter(false);
            showToast(detail.message || "Folder upload failed", true);
            return;
        }
        if (detail.status === "cancelled") {
            uploadMeter?.classList.add("hidden");
        }
    });

    // ------------------------------------------------------------- drag & drop

    const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes("Files");

    const showDrop = () => {
        if (!dropOverlay) return;
        dropOverlay.classList.remove("hidden");
        dropOverlay.classList.add("flex");
    };

    const hideDrop = () => {
        dragDepth = 0;
        if (!dropOverlay) return;
        dropOverlay.classList.add("hidden");
        dropOverlay.classList.remove("flex");
    };

    window.addEventListener("dragenter", (event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        dragDepth += 1;
        showDrop();
    });

    window.addEventListener("dragover", (event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    });

    window.addEventListener("dragleave", (event) => {
        if (!hasFiles(event)) return;
        dragDepth -= 1;
        if (dragDepth <= 0) hideDrop();
    });

    window.addEventListener("drop", (event) => {
        if (!hasFiles(event)) return;
        event.preventDefault();
        hideDrop();
        const dataTransfer = event.dataTransfer;
        if (!dataTransfer) return;
        readDroppedEntries(dataTransfer)
            .then((entries) => {
                if (entries.length > 0) uploadEntries(entries);
            })
            .catch(() => showToast("Could not read the dropped folder", true));
    });

    window.addEventListener("blur", hideDrop);

    // ------------------------------------------------------------------- paste

    document.addEventListener("paste", (event) => {
        const files = Array.from(event.clipboardData?.items || [])
            .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
            .map((item) => item.getAsFile())
            .filter(Boolean);

        if (files.length === 0) return;
        event.preventDefault();
        uploadFiles(files);
    });

    // -------------------------------------------------------------------- copy

    const copyText = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        const copied = document.execCommand("copy");
        helper.remove();
        if (!copied) throw new Error("copy failed");
    };

    document.addEventListener("click", async (event) => {
        const target = event.target instanceof Element
            ? event.target.closest("[data-copy], [data-copy-url]")
            : null;
        if (!target) return;

        let text = target.dataset.copy;
        if (!text && target.dataset.copyUrl) {
            text = new URL(target.dataset.copyUrl, window.location.href).href;
        }
        if (!text) return;

        try {
            await copyText(text);
            showToast("Copied to clipboard");
        } catch {
            showToast("Could not copy", true);
        }
    });

    // --------------------------------------------------------------- composer

    textarea?.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            if (textarea.value.trim().length > 0) textForm.requestSubmit();
        }
    });

    // ---------------------------------------------------------------- settings

    if (settingsForm && settingsUrl) {
        const endpoint = settingsForm.getAttribute("action") || "/settings/address";
        const saveLabel = settingsSave?.querySelector("span");

        const clearSettingsError = () => {
            if (!settingsError) return;
            settingsError.textContent = "";
            settingsError.classList.add("hidden");
        };

        const showSettingsError = (message) => {
            if (!settingsError) return;
            settingsError.textContent = message;
            settingsError.classList.remove("hidden");
        };

        settingsForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            clearSettingsError();

            if (!settingsForm.checkValidity()) {
                settingsForm.reportValidity();
                return;
            }

            if (settingsSave) settingsSave.disabled = true;
            if (saveLabel) saveLabel.textContent = "Saving…";

            try {
                const response = await fetch(endpoint, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify({ url: settingsUrl.value.trim() })
                });

                const data = await response.json().catch(() => null);
                if (!response.ok) {
                    showSettingsError(
                        data?.errors?.url || data?.detail || "Could not save the address.");
                    return;
                }

                if (data?.url) {
                    settingsUrl.value = data.url;
                    if (settingsCurrent) settingsCurrent.textContent = data.url;
                    if (settingsCopy) settingsCopy.dataset.copy = data.url;
                }
                showToast("Address updated");
            } catch {
                showSettingsError("Network error. Is the server still running?");
            } finally {
                if (settingsSave) settingsSave.disabled = false;
                if (saveLabel) saveLabel.textContent = "Save address";
            }
        });
    }

    // ------------------------------------------------------------ htmx events

    body.addEventListener("htmx:beforeRequest", (event) => {
        if (event.detail.elt === fileForm) showUploadMeter();
    });

    body.addEventListener("htmx:xhr:progress", (event) => {
        if (event.detail.elt !== fileForm) return;
        const { loaded, total } = event.detail;
        if (!Number.isFinite(total) || total <= 0) return;
        setUploadProgress((loaded / total) * 100);
    });

    body.addEventListener("htmx:afterRequest", (event) => {
        const elt = event.detail.elt;

        if (elt === textForm) {
            if (event.detail.successful) {
                textForm.reset();
                textarea?.focus();
            }
            return;
        }

        if (elt === fileForm) {
            if (event.detail.successful) {
                fileForm.reset();
                scheduleRefresh();
                showToast("Files added");
            }
            finishUploadMeter(event.detail.successful);
            return;
        }

        if (event.detail.successful && elt?.hasAttribute("data-remove-on-success")) {
            const article = elt.closest("article");
            const wrapper = article?.parentElement?.hasAttribute("data-search-result") ? article.parentElement : null;
            (wrapper || article)?.remove();
            updateCount();
            showToast("Deleted");
            if (searchActive()) scheduleSearch();
        }
    });

    const afterTimelineUpdate = () => {
        updateCount();
        restoreLoadedPreviews();
    };

    body.addEventListener("htmx:afterSwap", afterTimelineUpdate);
    body.addEventListener("htmx:afterSettle", afterTimelineUpdate);

    body.addEventListener("htmx:responseError", (event) => {
        let message = "Request failed";
        try {
            const problem = JSON.parse(event.detail.xhr.responseText);
            if (problem.detail) message = problem.detail;
        } catch {
            // Not a ProblemDetail response; keep the generic message.
        }
        showToast(message, true);
    });

    body.addEventListener("htmx:sendError", () => showToast("Network error", true));

    // ------------------------------------------------------------------- init

    updateCount();
    if (textarea && window.matchMedia("(min-width: 640px)").matches) {
        textarea.focus();
    }
})();
