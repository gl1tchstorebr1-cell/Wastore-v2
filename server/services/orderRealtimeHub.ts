import { EventEmitter } from 'node:events';
import type { Order } from '../../packages/shared-types/domain.ts';

export type CommerceRealtimeEvent =
  | {
      type: 'order:created';
      storeId: string;
      order: Order;
      timestamp: string;
    }
  | {
      type: 'order:updated';
      storeId: string;
      order: Order;
      timestamp: string;
    }
  | {
      type: 'orders:cleared';
      storeId: string;
      timestamp: string;
    }
  | {
      type: 'catalog:updated';
      storeId: string;
      timestamp: string;
    };

/**
 * Hub in-process para streaming SSE em tempo real de pedidos e catálogo por store_id.
 * Complementa o Supabase Realtime (postgres_changes) garantindo entrega instantânea
 * em qualquer ambiente Node/Express.
 */
export function createOrderRealtimeHub() {
  const emitter = new EventEmitter();
  emitter.setMaxListeners(200);

  const channelKey = (storeId: string) => `store:${storeId}`;

  const publish = (event: CommerceRealtimeEvent): void => {
    emitter.emit(channelKey(event.storeId), event);
  };

  const subscribe = (
    storeId: string,
    listener: (event: CommerceRealtimeEvent) => void
  ): (() => void) => {
    const key = channelKey(storeId);
    emitter.on(key, listener);
    return () => {
      emitter.off(key, listener);
    };
  };

  return {
    publish,
    subscribe,
  };
}

export type OrderRealtimeHub = ReturnType<typeof createOrderRealtimeHub>;
