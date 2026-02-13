// src/lib/auth/decodeSubNoVerify.ts
import type { NextRequest } from "next/server"

function b64urlJson(part: string) {
    const pad = "=".repeat((4 - (part.length % 4)) % 4)
    const b64 = (part + pad).replace(/-/g, "+").replace(/_/g, "/")
    return JSON.parse(Buffer.from(b64, "base64").toString("utf8"))
}

export function decodeUserIdFromRequest(req: NextRequest, cookieName = "vos_access_token") {
    const token = req.cookies.get(cookieName)?.value
    if (!token) return null

    const parts = token.split(".")
    if (parts.length < 2) return null

    try {
        const payload = b64urlJson(parts[1])
        const userId = Number(payload?.sub)
        return Number.isFinite(userId) ? userId : null
    } catch {
        return null
    }
}
