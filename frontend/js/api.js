
/* Global theme */
function applyGlobalTheme() {
    let theme = "light";

    try {
        const settings = JSON.parse(
            localStorage.getItem("conchordiaSettings") || "{}"
        );

        theme = settings.appearance?.theme || "light";
    } catch {
        theme = "light";
    }

    const isLight = theme === "auto"
        ? !window.matchMedia("(prefers-color-scheme: dark)").matches
        : theme !== "dark";

    document.documentElement.classList.toggle("settings-light", isLight);
}

applyGlobalTheme();

window.matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", applyGlobalTheme);


/* API helper */
const api = (() => {
    const BASE = "/api";
    const TOKEN_KEY = "conchordiaToken";

    const getToken = () => localStorage.getItem(TOKEN_KEY);


    /* Checks if the login token has expired */
    function tokenIsValid(token = getToken()) {
        if (!token) return false;

        try {
            const payload = JSON.parse(
                atob(token.split(".")[1]
                    .replace(/-/g, "+")
                    .replace(/_/g, "/"))
            );

            return !payload.exp || payload.exp * 1000 > Date.now();
        } catch {
            return false;
        }
    }


    /* Sends requests to the backend */
    async function request(method, path, body) {
        const token = getToken();

        const res = await fetch(BASE + path, {
            method,
            headers: {
                "Content-Type": "application/json",
                ...(token && { Authorization: "Bearer " + token })
            },
            body: body ? JSON.stringify(body) : undefined
        });

        if (
            res.status === 401 &&
            path !== "/auth/login" &&
            path !== "/auth/signup"
        ) {
            logout();
            return new Promise(() => {});
        }

        const data = res.status === 204
            ? null
            : await res.json().catch(() => null);

        if (!res.ok) {
            throw new Error(data?.error || "Request failed");
        }

        return data;
    }


    /* Saves account information in the browser */
    function rememberAccount(user) {
        if (!user) return user;

        localStorage.setItem(
            "conchordiaAccount",
            JSON.stringify({
                ...user,
                role: user.accountType,
                systemRole: user.role
            })
        );

        localStorage.setItem(
            "conchordiaAccountType",
            user.accountType || "artist"
        );

        return user;
    }


    /* Login and registration */
    async function login(loginValue, password) {
        const data = await request("POST", "/auth/login", {
            login: loginValue,
            password
        });

        localStorage.setItem(TOKEN_KEY, data.token);

        return rememberAccount(data.user);
    }

    async function signup(fields) {
        const data = await request("POST", "/auth/signup", fields);

        localStorage.setItem(TOKEN_KEY, data.token);

        return rememberAccount(data.user);
    }


    /* Clears account information when logging out */
    function clearSession() {
        [
            "conchordiaAccount",
            "conchordiaAccountType",
            TOKEN_KEY
        ].forEach(key => localStorage.removeItem(key));
    }

    function logout() {
        clearSession();
        window.location.replace("login.html");
    }


    /* Prevents access to pages without a valid login */
    function requireLogin() {
        document.documentElement.dataset.protected = "true";

        if (!tokenIsValid()) {
            clearSession();
            window.location.replace("login.html");
        }
    }

    function redirectIfLoggedIn() {
        if (tokenIsValid()) {
            window.location.replace("dashboard.html");
        }
    }


    /* Checks login when returning to a cached page */
    window.addEventListener("pageshow", event => {
        if (
            event.persisted &&
            document.documentElement.dataset.protected === "true"
        ) {
            requireLogin();
        }
    });


    /* Handles logout buttons */
    document.addEventListener("click", event => {
        if (event.target.closest("[data-logout]")) {
            event.preventDefault();
            logout();
        }
    });


    /* Functions available to other pages */
    return {
        get: path => request("GET", path),
        post: (path, body) => request("POST", path, body),
        put: (path, body) => request("PUT", path, body),
        patch: (path, body) => request("PATCH", path, body),
        del: path => request("DELETE", path),
        login,
        signup,
        logout,
        rememberAccount,
        requireLogin,
        redirectIfLoggedIn
    };
})();
