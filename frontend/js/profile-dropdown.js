
"use strict";

document.addEventListener("DOMContentLoaded", async () => {

    const topbar = document.querySelector(".topbar");

    const cachedType = localStorage.getItem(
        "conchordiaAccountType"
    );

    const isSettingsPage = location.pathname.endsWith(
        "/settings.html"
    );

    /* Update sidebar profile labels */
    function updateSidebar(accountType) {
        document.querySelectorAll(
            '.sidebar a[href="artist-profile.html"]'
        ).forEach(link => {
            link.textContent = accountType === "manager"
                ? "Manager Profile"
                : "Artist Profile";
        });
    }

    updateSidebar(cachedType);

    if (!topbar) return;

    /* Create shared header controls */
    const controls = document.createElement("div");

    controls.className = "shared-header-controls";

    controls.innerHTML = `
        <div class="shared-notifications">

            <button class="notification-button"
                    type="button"
                    aria-label="Notifications"
                    aria-expanded="false">

                <svg width="22" height="22"
                     viewBox="0 0 24 24"
                     fill="none"
                     stroke="currentColor"
                     stroke-width="1.8"
                     stroke-linecap="round"
                     stroke-linejoin="round"
                     aria-hidden="true">

                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
                    <path d="M10 21h4"/>

                </svg>

                <span class="notification-count" hidden>0</span>

            </button>

            <div class="notification-menu" hidden>

                <div class="notification-menu-header">
                    <h3>Notifications</h3>

                    <button type="button"
                            class="notification-refresh">
                        Refresh
                    </button>
                </div>

                <div class="notification-list"
                     aria-live="polite">

                    <p class="notification-empty">
                        Loading notifications...
                    </p>

                </div>

                <div class="notification-menu-footer">
                    <a href="settings.html#notificationSettings">
                        Notification Settings
                    </a>
                </div>

            </div>

        </div>

        <div class="shared-profile">

            <button class="shared-profile-button"
                    type="button"
                    aria-label="User menu"
                    aria-expanded="false">

                <span class="shared-profile-avatar">U</span>
                <span class="shared-profile-name">User</span>
                <span class="shared-profile-arrow">▼</span>

            </button>

            <div class="shared-profile-menu" hidden>

                <a href="artist-profile.html">
                    My Profile
                </a>

                <a href="settings.html">
                    Settings
                </a>

                <button type="button"
                        class="shared-profile-logout">
                    Log Out
                </button>

            </div>

        </div>
    `;

    topbar.appendChild(controls);

    const profile = controls.querySelector(
        ".shared-profile"
    );

    const profileButton = controls.querySelector(
        ".shared-profile-button"
    );

    const profileMenu = controls.querySelector(
        ".shared-profile-menu"
    );

    const notificationContainer = controls.querySelector(
        ".shared-notifications"
    );

    const notificationButton = controls.querySelector(
        ".notification-button"
    );

    const notificationMenu = controls.querySelector(
        ".notification-menu"
    );

    const notificationCount = controls.querySelector(
        ".notification-count"
    );

    const notificationList = controls.querySelector(
        ".notification-list"
    );

    const refreshButton = controls.querySelector(
        ".notification-refresh"
    );

    /* Keep the profile dropdown hidden on Settings */
    if (isSettingsPage) {
        profile.hidden = true;
    }

    /* Close the profile menu */
    function closeProfileMenu() {
        profileMenu.hidden = true;

        profileButton.setAttribute(
            "aria-expanded",
            "false"
        );
    }

    /* Close the notification menu */
    function closeNotificationMenu() {
        notificationMenu.hidden = true;

        notificationButton.setAttribute(
            "aria-expanded",
            "false"
        );
    }

    /* Toggle the profile menu */
    profileButton.addEventListener("click", () => {
        closeNotificationMenu();

        profileMenu.hidden = !profileMenu.hidden;

        profileButton.setAttribute(
            "aria-expanded",
            String(!profileMenu.hidden)
        );
    });

    /* Toggle the notification menu */
    notificationButton.addEventListener("click", () => {
        closeProfileMenu();

        notificationMenu.hidden = !notificationMenu.hidden;

        notificationButton.setAttribute(
            "aria-expanded",
            String(!notificationMenu.hidden)
        );

        if (!notificationMenu.hidden) {
            refreshNotifications();
        }
    });

    /* Close menus when clicking outside */
    document.addEventListener("click", event => {
        if (!profile.contains(event.target)) {
            closeProfileMenu();
        }

        if (!notificationContainer.contains(event.target)) {
            closeNotificationMenu();
        }
    });

    /* Close menus using Escape */
    document.addEventListener("keydown", event => {
        if (event.key !== "Escape") return;

        if (!notificationMenu.hidden) {
            closeNotificationMenu();
            notificationButton.focus();

        } else if (!profileMenu.hidden) {
            closeProfileMenu();
            profileButton.focus();
        }
    });

    /* Clear the authenticated session */
    profile.querySelector(".shared-profile-logout")
        .addEventListener("click", () => {
            api.logout();
        });

    /* Notification category colors */
    const notificationColors = {
        "Booking": "#176c8d",
        "Personal Event": "#416a38",
        "Follow-Up": "#8536b6",
        "Project Deadline": "#9b315f",
        "Opportunity": "#b45309",
        "Payment": "#b91c1c"
    };

    /* Display notification messages */
    function showNotificationMessage(message) {
        notificationList.replaceChildren();

        const paragraph = document.createElement("p");

        paragraph.className = "notification-empty";

        paragraph.textContent = message;

        notificationList.appendChild(paragraph);
    }

    /* Update the notification count */
    function updateNotificationCount(count) {
        notificationCount.hidden = count === 0;

        notificationCount.textContent =
            count > 99 ? "99+" : String(count);

        notificationButton.setAttribute(
            "aria-label",
            count === 0
                ? "Notifications"
                : `Notifications, ${count} active reminders`
        );
    }

    /* Format notification dates */
    function displayNotificationDate(value) {
        if (!value) return "";

        const parts = value.split("-");

        if (parts.length !== 3) return value;

        return `${parts[1]}/${parts[2]}/${parts[0]}`;
    }

    /* Render notification records */
    function renderNotifications(result) {
        const notifications = result.notifications || [];
        const errors = result.errors || [];

        notificationList.replaceChildren();

        updateNotificationCount(notifications.length);

        if (errors.length) {
            const warning = document.createElement("p");

            warning.className = "notification-warning";

            warning.textContent =
                "Some notifications could not be loaded.";

            notificationList.appendChild(warning);
        }

        if (!notifications.length) {
            const empty = document.createElement("p");

            empty.className = "notification-empty";

            empty.textContent = errors.length
                ? "No reminders available from loaded records."
                : "You're all caught up!";

            notificationList.appendChild(empty);

            return;
        }

        notifications.forEach(notification => {

            const item = document.createElement("a");

            item.className = "notification-item";

            item.href = notification.page;

            if (notification.overdue) {
                item.classList.add("notification-overdue");
            }

            const indicator = document.createElement("span");

            indicator.className = "notification-indicator";

            indicator.style.backgroundColor =
                notificationColors[notification.type] ||
                "#8536b6";

            const content = document.createElement("div");

            content.className = "notification-content";

            const category = document.createElement("span");

            category.className = "notification-category";

            category.textContent = notification.type;

            const title = document.createElement("strong");

            title.className = "notification-title";

            title.textContent = notification.title;

            const message = document.createElement("span");

            message.className = "notification-message";

            message.textContent = notification.message;

            const date = document.createElement("small");

            date.className = "notification-date";

            date.textContent = displayNotificationDate(
                notification.date
            );

            content.appendChild(category);

            if (result.accountType === "manager") {
                const owner = document.createElement("span");

                owner.className = "notification-owner";

                owner.textContent = notification.ownerName;

                content.appendChild(owner);
            }

            content.appendChild(title);
            content.appendChild(message);
            content.appendChild(date);

            item.appendChild(indicator);
            item.appendChild(content);

            notificationList.appendChild(item);
        });
    }

    /* Load the notification module automatically */
    let notificationModulePromise = null;

    function loadNotificationModule() {
        if (window.ConChordiaNotifications) {
            return Promise.resolve();
        }

        if (notificationModulePromise) {
            return notificationModulePromise;
        }

        notificationModulePromise = new Promise(
            (resolve, reject) => {

                const script = document.createElement("script");

                script.src = "js/notifications.js";

                script.onload = () => {
                    if (window.ConChordiaNotifications) {
                        resolve();

                    } else {
                        script.remove();

                        reject(
                            new Error(
                                "Notification module unavailable."
                            )
                        );
                    }
                };

                script.onerror = () => {
                    script.remove();

                    reject(
                        new Error(
                            "Unable to load notifications.js."
                        )
                    );
                };

                document.head.appendChild(script);
            }
        ).catch(error => {
            notificationModulePromise = null;

            throw error;
        });

        return notificationModulePromise;
    }

    /* Refresh notification records */
    let loadingNotifications = false;

    let refreshPending = false;

    async function refreshNotifications() {
        if (loadingNotifications) {
            refreshPending = true;
            return;
        }

        const token = localStorage.getItem(
            "conchordiaToken"
        );

        if (!token) {
            updateNotificationCount(0);

            showNotificationMessage(
                "Log in to view notifications."
            );

            return;
        }

        loadingNotifications = true;

        refreshButton.disabled = true;

        refreshButton.textContent = "Loading...";

        updateNotificationCount(0);

        showNotificationMessage(
            "Loading notifications..."
        );

        try {
            await loadNotificationModule();

            const result =
                await window.ConChordiaNotifications.load();

            /* Prevent displaying records from an old session */
            if (
                localStorage.getItem("conchordiaToken") !== token
            ) {
                updateNotificationCount(0);

                showNotificationMessage(
                    "Your session has changed."
                );

                return;
            }

            renderNotifications(result);

        } catch (error) {
            console.error(
                "Unable to load notifications:",
                error
            );

            updateNotificationCount(0);

            showNotificationMessage(
                "Unable to load notifications. Try refreshing."
            );

        } finally {
            loadingNotifications = false;

            refreshButton.disabled = false;

            refreshButton.textContent = "Refresh";

            if (refreshPending) {
                refreshPending = false;

                refreshNotifications();
            }
        }
    }

    /* Manual notification refresh */
    refreshButton.addEventListener(
        "click",
        refreshNotifications
    );

    /* Refresh when notification preferences change */
    window.addEventListener(
        "conchordiaNotificationsUpdated",
        refreshNotifications
    );

    /* Refresh when another browser tab changes preferences */
    window.addEventListener("storage", event => {
        if (
            event.key === "conchordiaSettings" ||
            event.key === "conchordiaToken" ||
            event.key === null
        ) {
            refreshNotifications();
        }
    });

    /* Refresh notifications when returning to the page */
    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            refreshNotifications();
        }
    });

    /* Refresh reminders every five minutes */
    window.setInterval(() => {
        if (document.visibilityState === "visible") {
            refreshNotifications();
        }
    }, 300000);

    /* Retrieve the authenticated profile */
    const token = localStorage.getItem(
        "conchordiaToken"
    );

    if (!token) return;

    refreshNotifications();

    try {
        const response = await fetch("/api/auth/me", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            api.logout();
            return;
        }

        if (!response.ok) return;

        const data = await response.json();

        const user = data.user || data;

        const accountType =
            user.accountType ||
            user.account_type ||
            localStorage.getItem(
                "conchordiaAccountType"
            ) ||
            "artist";

        const isManager = accountType === "manager";

        localStorage.setItem(
            "conchordiaAccountType",
            accountType
        );

        const profileLabel = isManager
            ? "Manager Profile"
            : "Artist Profile";

        /* Update sidebar */
        updateSidebar(accountType);

        /* Update profile dropdown */
        profile.querySelector(
            '.shared-profile-menu a[href="artist-profile.html"]'
        ).textContent = profileLabel;

        /* Update profile page */
        if (
            location.pathname.endsWith(
                "/artist-profile.html"
            )
        ) {
            document.title =
                profileLabel + " - ConChordia";

            const heading = document.querySelector(
                ".topbar h1"
            );

            if (heading) {
                heading.textContent = profileLabel;
            }

            if (isManager) {
                const description = document.querySelector(
                    ".topbar p"
                );

                if (description) {
                    description.textContent =
                        "Manage your professional information and online presence.";
                }

                const stageNameLabel = document.querySelector(
                    'label[for="stageName"]'
                );

                if (stageNameLabel) {
                    stageNameLabel.textContent =
                        "Display Name";
                }

                const stageName = document.getElementById(
                    "stageName"
                );

                if (stageName) {
                    stageName.placeholder =
                        "Enter display name";
                }

                document.querySelectorAll(
                    "#artistProfileForm h2"
                ).forEach(heading => {
                    if (
                        heading.textContent.trim() ===
                        "Artist Biography"
                    ) {
                        heading.textContent =
                            "Manager Biography";
                    }
                });

                const bio = document.getElementById("bio");

                if (bio) {
                    bio.placeholder =
                        "Tell us about yourself as a manager";
                }
            }
        }

        /* Display the authenticated user's name */
        const name =
            user.firstName ||
            user.first_name ||
            user.displayName ||
            user.display_name ||
            user.fullName ||
            user.full_name ||
            user.name ||
            user.username ||
            user.email?.split("@")[0] ||
            "User";

        profile.querySelector(
            ".shared-profile-name"
        ).textContent = name;

        profile.querySelector(
            ".shared-profile-avatar"
        ).textContent =
            name.trim().charAt(0).toUpperCase();

    } catch (error) {
        console.error(
            "Unable to load profile:",
            error
        );
    }
});
