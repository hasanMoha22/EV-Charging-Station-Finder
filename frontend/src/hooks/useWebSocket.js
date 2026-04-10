import { useEffect, useRef, useCallback } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const WS_URL = process.env.REACT_APP_WS_URL || 'http://localhost:8080/api/ws';

/**
 * Custom hook for WebSocket real-time station slot updates.
 * Subscribes to /topic/station/{stationId} and calls onUpdate on each message.
 */
export const useStationWebSocket = (stationId, onUpdate) => {
  const clientRef = useRef(null);

  const connect = useCallback(() => {
    if (!stationId) return;

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe(`/topic/station/${stationId}`, (message) => {
          try {
            const data = JSON.parse(message.body);
            onUpdate(data);
          } catch (e) {
            console.error('WS parse error:', e);
          }
        });
      },
      onStompError: (frame) => {
        console.error('STOMP error:', frame.headers.message);
      },
    });

    client.activate();
    clientRef.current = client;
  }, [stationId, onUpdate]);

  useEffect(() => {
    connect();
    return () => {
      if (clientRef.current) {
        clientRef.current.deactivate();
      }
    };
  }, [connect]);
};
