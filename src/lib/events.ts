import { EventEmitter } from "node:events";

export interface RealtimeEvent {
  type:
    | "ORDER_CREATED"
    | "ORDER_UPDATED"
    | "SESSION_UPDATED"
    | "WAITER_REQUEST"
    | "PAYMENT_RECORDED"
    | "RESERVATION_CREATED"
    | "DEMO_RESET";
  restaurantId: string;
  payload?: Record<string, unknown>;
  timestamp: string;
}

const globalForEvents = globalThis as unknown as {
  __royalEmitter?: EventEmitter;
};

function getEmitter(): EventEmitter {
  if (!globalForEvents.__royalEmitter) {
    const em = new EventEmitter();
    em.setMaxListeners(100);
    globalForEvents.__royalEmitter = em;
  }
  return globalForEvents.__royalEmitter;
}

export function publishEvent(
  type: RealtimeEvent["type"],
  restaurantId: string,
  payload?: Record<string, unknown>
): void {
  const evt: RealtimeEvent = {
    type,
    restaurantId,
    payload,
    timestamp: new Date().toISOString(),
  };
  getEmitter().emit("event", evt);
}

export function subscribeEvents(listener: (evt: RealtimeEvent) => void): () => void {
  const em = getEmitter();
  em.on("event", listener);
  return () => {
    em.off("event", listener);
  };
}
