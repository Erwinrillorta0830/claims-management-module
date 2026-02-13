import "server-only";

export const DIRECTUS_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export function directusHeaders() {
    const token = process.env.DIRECTUS_STATIC_TOKEN;
    if (!DIRECTUS_URL) throw new Error("Missing DIRECTUS_URL");
    if (!token) throw new Error("Missing DIRECTUS_SERVICE_TOKEN");

    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
    };
}

export async function directusFetch(path: string, init?: RequestInit) {
    if (!DIRECTUS_URL) throw new Error("Missing DIRECTUS_URL");

    const res = await fetch(`${DIRECTUS_URL}${path}`, {
        ...init,
        headers: {
            ...directusHeaders(),
            ...(init?.headers || {}),
        },
        cache: "no-store",
    });

    const json = await res.json().catch(() => ({}));
    return { res, json };
}
