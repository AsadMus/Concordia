
"use strict";

window.ConChordiaNotifications = (() => {

    const reminderDays = 7;

    /* Default notification preferences */
    const defaultPreferences = {
        followups: true,
        bookings: true,
        projects: true,
        opportunities: true,
        payments: true
    };

    /* Read saved notification preferences */
    function getPreferences() {
        try {
            const settings = JSON.parse(
                localStorage.getItem("conchordiaSettings") || "{}"
            );

            return {
                ...defaultPreferences,
                ...(settings.notifications || {})
            };

        } catch {
            return { ...defaultPreferences };
        }
    }

    /* Format a local calendar date */
    function dateKey(date) {
        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
    }

    /* Normalize database dates */
    function normalizeDate(value) {
        if (!value) return "";

        const text = String(value);

        if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
            return text;
        }

        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? ""
            : dateKey(date);
    }

    /* Calculate the number of calendar days remaining */
    function daysUntil(value) {
        const date = normalizeDate(value);

        if (!date) return null;

        const target = Date.parse(date + "T00:00:00Z");

        const today = Date.parse(
            dateKey(new Date()) + "T00:00:00Z"
        );

        if (!Number.isFinite(target)) return null;

        return Math.round(
            (target - today) / 86400000
        );
    }

    /* Generate reminder descriptions */
    function dueMessage(days) {
        if (days < 0) {
            const overdue = Math.abs(days);

            return overdue === 1
                ? "Overdue by 1 day"
                : `Overdue by ${overdue} days`;
        }

        if (days === 0) return "Due today";

        if (days === 1) return "Due tomorrow";

        return `Due in ${days} days`;
    }

    /* Retrieve authenticated database records */
    async function request(path) {
        const token = localStorage.getItem(
            "conchordiaToken"
        );

        if (!token) {
            throw new Error("Authentication required.");
        }

        const response = await fetch("/api" + path, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (response.status === 401) {
            api.logout();

            throw new Error("Session expired.");
        }

        if (!response.ok) {
            const error = new Error(
                `Request failed (${response.status})`
            );

            error.status = response.status;

            throw error;
        }

        return response.json();
    }

    /* Generate a notification from a database record */
    function createNotification(
        record,
        owner,
        type,
        title,
        date,
        page,
        allowOverdue = false
    ) {
        const days = daysUntil(date);

        if (days === null || days > reminderDays) {
            return null;
        }

        if (days < 0 && !allowOverdue) {
            return null;
        }

        return {
            id: [
                owner.id,
                type,
                record.id,
                normalizeDate(date)
            ].join(":"),

            ownerId: owner.id,
            ownerName: owner.name,
            type,
            title,
            date: normalizeDate(date),
            days,
            message: dueMessage(days),
            overdue: days < 0,
            page: owner.id === "personal"
                ? page
                : "network.html"
        };
    }

    /* Convert booking and follow-up records */
    function bookingNotifications(records, owner, preferences) {
        return records.map(record => {
            const category = record.category || "Booking";

            const status = String(
                record.status || ""
            ).toLowerCase();

            if (["cancelled", "completed"].includes(status)) {
                return null;
            }

            const date =
                record.startsAt ||
                record.starts_at;

            const title =
                record.title ||
                "Untitled Event";

            if (category === "Follow-Up") {
                if (!preferences.followups) return null;

                return createNotification(
                    record,
                    owner,
                    "Follow-Up",
                    title,
                    date,
                    "dashboard.html"
                );
            }

            if (!preferences.bookings) return null;

            if (!["Booking", "Personal"].includes(category)) {
                return null;
            }

            return createNotification(
                record,
                owner,
                category === "Personal"
                    ? "Personal Event"
                    : "Booking",
                title,
                date,
                "calendar.html"
            );

        }).filter(Boolean);
    }

    /* Convert project deadlines */
    function projectNotifications(records, owner, preferences) {
        if (!preferences.projects) return [];

        return records.map(record => {
            const status = String(
                record.status || ""
            ).toLowerCase();

            if (["completed", "cancelled"].includes(status)) {
                return null;
            }

            return createNotification(
                record,
                owner,
                "Project Deadline",
                record.title || record.name || "Untitled Project",
                record.deadline,
                "projects.html",
                true
            );

        }).filter(Boolean);
    }

    /* Convert opportunity deadlines */
    function opportunityNotifications(records, owner, preferences) {
        if (!preferences.opportunities) return [];

        return records.map(record => {
            const stage = String(
                record.stage || ""
            ).toLowerCase();

            if (
                ["rejected", "closed", "accepted", "booked"]
                    .includes(stage)
            ) {
                return null;
            }

            return createNotification(
                record,
                owner,
                "Opportunity",
                record.title || record.name || "Untitled Opportunity",
                record.deadline,
                "opportunities.html"
            );

        }).filter(Boolean);
    }

    /* Convert outstanding payment records */
    function paymentNotifications(records, owner, preferences) {
        if (!preferences.payments) return [];

        return records.map(record => {
            const status = String(
                record.status ||
                record.payment_status ||
                "Pending"
            ).toLowerCase();

            if (record.kind !== "expense") return null;

            if (record.paid === true) return null;

            if (!["pending", "overdue"].includes(status)) {
                return null;
            }

            const date =
                record.dueDate ||
                record.due_date;

            const amount = Number(
                record.amount || 0
            ).toLocaleString("en-US", {
                style: "currency",
                currency: "USD"
            });

            return createNotification(
                record,
                owner,
                "Payment",
                (record.description || "Outstanding Payment") +
                    " (" + amount + ")",
                date,
                "revenue.html",
                true
            );

        }).filter(Boolean);
    }

    /* Combine notification categories */
    function buildNotifications(records, owner, preferences) {
        return [
            ...bookingNotifications(
                records.bookings || [],
                owner,
                preferences
            ),

            ...projectNotifications(
                records.projects || [],
                owner,
                preferences
            ),

            ...opportunityNotifications(
                records.opportunities || [],
                owner,
                preferences
            ),

            ...paymentNotifications(
                records.revenue || [],
                owner,
                preferences
            )
        ];
    }

    /* Retrieve personal CRM records */
    async function loadPersonalRecords(preferences, errors) {
        const endpoints = {
            bookings: "/bookings",
            projects: "/projects",
            opportunities: "/opportunities",
            revenue: "/transactions"
        };

        const enabled = {
            bookings: preferences.bookings || preferences.followups,
            projects: preferences.projects,
            opportunities: preferences.opportunities,
            revenue: preferences.payments
        };

        const records = {};

        await Promise.all(
            Object.entries(endpoints).map(
                async ([category, endpoint]) => {

                    records[category] = [];

                    if (!enabled[category]) return;

                    try {
                        const result = await request(endpoint);

                        records[category] = Array.isArray(result)
                            ? result
                            : [];

                    } catch (error) {
                        errors.push(
                            "Unable to load personal " + category
                        );

                        console.error(error);
                    }
                }
            )
        );

        return records;
    }

    /* Retrieve accessible artists from organizations */
    async function loadArtists() {
        const organizations = await request(
            "/organizations"
        );

        const artists = new Map();

        if (!Array.isArray(organizations)) {
            return [];
        }

        organizations.forEach(organization => {
            const members = Array.isArray(organization.members)
                ? organization.members
                : [];

            members.forEach(member => {
                if (typeof member !== "string") return;

                const email = member.trim().toLowerCase();

                if (!email) return;

                if (!artists.has(email)) {
                    artists.set(email, {
                        id: email,
                        email,
                        name:
                            organization.memberNames?.[member] ||
                            organization.memberNames?.[email] ||
                            email,

                        organizationIds: []
                    });
                }

                const artist = artists.get(email);

                if (
                    !artist.organizationIds.includes(
                        organization.id
                    )
                ) {
                    artist.organizationIds.push(
                        organization.id
                    );
                }
            });
        });

        return [...artists.values()];
    }

    /* Retrieve artist records through permission-protected routes */
    async function loadArtistCategory(
        artist,
        category,
        errors
    ) {
        const records = new Map();

        for (const organizationId of artist.organizationIds) {
            try {
                const result = await request(
                    "/organizations/" +
                    encodeURIComponent(organizationId) +
                    "/artist/" +
                    encodeURIComponent(category) +
                    "?email=" +
                    encodeURIComponent(artist.email)
                );

                if (
                    !["view", "edit"].includes(
                        result.permission
                    )
                ) {
                    continue;
                }

                if (!Array.isArray(result.records)) {
                    continue;
                }

                result.records.forEach(record => {
                    records.set(
                        String(record.id),
                        record
                    );
                });

            } catch (error) {
                /* Access restrictions are expected */
                if (
                    error.status === 403 ||
                    error.status === 404
                ) {
                    continue;
                }

                errors.push(
                    "Unable to load some artist " + category
                );

                console.error(error);
            }
        }

        return [...records.values()];
    }

    /* Retrieve authorized artist notification records */
    async function loadArtistNotifications(preferences, errors) {
        const artists = await loadArtists();

        const enabled = {
            bookings: preferences.bookings || preferences.followups,
            projects: preferences.projects,
            opportunities: preferences.opportunities,
            revenue: preferences.payments
        };

        const notifications = [];

        for (const artist of artists) {
            const records = {};

            await Promise.all(
                Object.keys(enabled).map(async category => {
                    records[category] = enabled[category]
                        ? await loadArtistCategory(
                            artist,
                            category,
                            errors
                        )
                        : [];
                })
            );

            notifications.push(
                ...buildNotifications(
                    records,
                    artist,
                    preferences
                )
            );
        }

        return notifications;
    }

    /* Load notifications for the authenticated account */
    async function load() {
        const preferences = getPreferences();

        const errors = [];

        const profile = await request("/auth/me");

        const user = profile.user || profile;

        const accountType =
            user.accountType ||
            user.account_type ||
            "artist";

        const personalOwner = {
            id: "personal",
            name: "Personal"
        };

        const personalRecords = await loadPersonalRecords(
            preferences,
            errors
        );

        const notifications = buildNotifications(
            personalRecords,
            personalOwner,
            preferences
        );

        /* Managers receive authorized artist reminders */
        if (accountType === "manager") {
            try {
                notifications.push(
                    ...await loadArtistNotifications(
                        preferences,
                        errors
                    )
                );

            } catch (error) {
                errors.push(
                    "Unable to load artist notifications"
                );

                console.error(error);
            }
        }

        /* Remove duplicate notifications */
        const unique = new Map();

        notifications.forEach(notification => {
            unique.set(
                notification.id,
                notification
            );
        });

        /* Sort overdue and upcoming notifications */
        const sorted = [...unique.values()].sort(
            (a, b) =>
                a.days - b.days ||
                a.title.localeCompare(b.title)
        );

        return {
            notifications: sorted,
            errors: [...new Set(errors)],
            accountType
        };
    }

    /* Public notification interface */
    return {
        load,
        getPreferences
    };

})();
