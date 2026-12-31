export type PaddleEvent = { name?: string };

declare global {
  interface Window {
    Paddle?: {
      Initialize: (opts: { token: string; eventCallback?: (event: PaddleEvent) => void }) => void;
      Environment: { set: (env: string) => void };
      Checkout: { open: (opts: Record<string, unknown>) => void };
    };
  }
}

export const CHECKOUT_FAILED =
  "Checkout couldn't open, and you weren't charged. Turn off any ad blocker for this page, reload and try again.";

// Loads Paddle.js. onFail runs when it is blocked or can't start.
export function loadPaddle(onEvent: (event: PaddleEvent) => void, onReady: () => void, onFail: () => void): () => void {
  let active = true;
  const script = document.createElement("script");
  script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
  script.onerror = () => { if (active) onFail(); };
  script.onload = () => {
    if (!active) return;
    try {
      const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
      if (!window.Paddle || !token) throw new Error("Paddle is not available");
      if (process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "sandbox") window.Paddle.Environment.set("sandbox");
      window.Paddle.Initialize({ token, eventCallback: (event) => { if (active) onEvent(event); } });
      onReady();
    } catch (e) {
      console.error("Paddle failed to start:", e);
      onFail();
    }
  };
  document.head.appendChild(script);
  return () => {
    active = false;
    script.remove();
  };
}
