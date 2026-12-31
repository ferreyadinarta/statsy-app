import { createClient } from "@/lib/supabase/server";
import { createClient as createServiceClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { getUserFromRequest } from "@/lib/auth";

function getServiceClient() {
    return createServiceClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );
}

export async function POST(req: NextRequest) {
    const user = getUserFromRequest(req);
    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = await createClient();

    const { data: sub } = await supabase
        .from("subscriptions")
        .select("paddle_subscription_id, status, current_period_end")
        .eq("user_id", user.id)
        .single();

    if (!sub?.paddle_subscription_id) {
        return NextResponse.json(
            { error: "No subscription found" },
            { status: 400 },
        );
    }

    if (sub.status !== "cancelled") {
        return NextResponse.json(
            { error: "Subscription is not cancelled" },
            { status: 400 },
        );
    }

    if (
        sub.current_period_end &&
        new Date() >= new Date(sub.current_period_end)
    ) {
        return NextResponse.json(
            { error: "Subscription period has already ended" },
            { status: 400 },
        );
    }

    const paddleEnv =
        process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production"
            ? "api.paddle.com"
            : "sandbox-api.paddle.com";

    let res: Response;
    try {
        res = await fetch(
            `https://${paddleEnv}/subscriptions/${sub.paddle_subscription_id}`,
            {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${process.env.PADDLE_API_KEY}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ scheduled_change: null }),
            },
        );
    } catch {
        return NextResponse.json({ error: "Failed to reach Paddle." }, { status: 500 });
    }

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        console.error("Paddle reactivate error:", err);
        return NextResponse.json(
            { error: "Failed to reactivate with Paddle" },
            { status: 500 },
        );
    }

    await getServiceClient()
        .from("subscriptions")
        .update({ status: "active" })
        .eq("user_id", user.id);
    revalidateTag(`user-plan-${user.id}`, "seconds");

    return NextResponse.json({ success: true });
}
