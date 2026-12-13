/* =====================================================
   FORMORA — API COMMUNICATION MODULE
   JSON + FormData Support
===================================================== */

const FormoraAPI = {

    baseURL: window.APP_CONFIG.API_BASE_URL,


    async request(endpoint, options = {}) {

        const token = localStorage.getItem(
            window.APP_CONFIG.TOKEN_KEY
        );

        const isFormData = options.body instanceof FormData;

        const headers = {
            ...options.headers
        };

        // Set JSON Content-Type only for normal requests
        // Browser automatically sets Content-Type for FormData
        if (!isFormData) {
            headers["Content-Type"] = "application/json";
        }

        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        try {

            const response = await fetch(
                `${this.baseURL}${endpoint}`,
                {
                    ...options,
                    headers
                }
            );

            const data = await response.json();

            if (!response.ok) {

                throw new Error(
                    data.message || "Something went wrong."
                );

            }

            return data;

        } catch (error) {

            console.error("API Error:", error.message);

            throw error;

        }

    },


    get(endpoint) {

        return this.request(endpoint, {
            method: "GET"
        });

    },


    post(endpoint, body) {

        return this.request(endpoint, {
            method: "POST",
            body: body instanceof FormData
                ? body
                : JSON.stringify(body)
        });

    },


    put(endpoint, body) {

        return this.request(endpoint, {
            method: "PUT",
            body: body instanceof FormData
                ? body
                : JSON.stringify(body)
        });

    },


    delete(endpoint) {

        return this.request(endpoint, {
            method: "DELETE"
        });

    }

};


window.FormoraAPI = FormoraAPI;