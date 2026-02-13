// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const COOKIE_NAME = "vos_access_token"

function pickToken(payload: any): string | null {
    if (!payload) return null
    if (typeof payload === "string") return payload.trim() || null
    const t = payload.token ?? payload.accessToken ?? payload.access_token ?? payload.jwt
    return typeof t === "string" && t.trim() ? t.trim() : null
}

function extractUpstreamErrorMessage(data: any, status: number) {
    if (typeof data === "object" && data) {
        const m = data.message ?? data.error ?? data.msg
        if (typeof m === "string" && m.trim()) return m.trim()
    }
    if (typeof data === "string" && data.trim()) return data.trim()
    return `Login failed (HTTP ${status}).`
}

function formatFetchFailure(err: any, url: string) {
    const cause = err?.cause
    const code = cause?.code || err?.code
    const cmsg = cause?.message || err?.message
    const details = [code, cmsg].filter(Boolean).join(": ")
    return `Cannot reach Spring API (${url}). ${details || "fetch failed"}`
}

export async function POST(req: NextRequest) {
    const baseUrl = process.env.SPRING_API_BASE_URL
    if (!baseUrl) {
        return NextResponse.json(
            { ok: false, message: "Missing SPRING_API_BASE_URL in .env.local (restart next dev after setting it)." },
            { status: 500 }
        )
    }

    const body = await req.json().catch(() => null)

    const email = String(body?.email ?? "").trim()
    // ✅ required field name
    const hashPassword = String(body?.hashPassword ?? body?.password ?? "").trim()

    if (!email || !hashPassword) {
        return NextResponse.json(
            { ok: false, message: 'Both "email" and "hashPassword" are required.' },
            { status: 400 }
        )
    }

    const loginUrl = `${baseUrl.replace(/\/$/, "")}/auth/login`

    // ✅ send exactly what Spring expects
    const springPayload = { email, hashPassword }

    let springRes: Response
    try {
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 12_000)

        springRes = await fetch(loginUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
            },
            body: JSON.stringify(springPayload),
            signal: controller.signal,
            cache: "no-store",
        })

        clearTimeout(timeout)
    } catch (err: any) {
        const msg = formatFetchFailure(err, loginUrl)
        console.error("[auth/login] Upstream fetch error:", { loginUrl, err, cause: err?.cause })
        return NextResponse.json({ ok: false, message: msg }, { status: 502 })
    }

    const raw = await springRes.text()
    let data: any = null
    try {
        data = raw ? JSON.parse(raw) : null
    } catch {
        data = raw
    }

    if (!springRes.ok) {
        const msg = extractUpstreamErrorMessage(data, springRes.status)
        console.error("[auth/login] Upstream non-OK:", { loginUrl, status: springRes.status, data })
        return NextResponse.json({ ok: false, message: msg }, { status: springRes.status })
    }

    const token = pickToken(data)
    if (!token) {
        console.error("[auth/login] No token found in upstream response:", { loginUrl, data })
        return NextResponse.json(
            { ok: false, message: "Login succeeded but no JWT token was found in the response." },
            { status: 502 }
        )
    }

    const res = NextResponse.json({ ok: true })

    res.cookies.set({
        name: COOKIE_NAME,
        value: token,
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
    })

    return res
}
