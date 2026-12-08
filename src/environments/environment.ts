export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000/api/v1',
  siteUrl: 'http://localhost:4200',
  /** Endpoint de collecte d'erreurs (Sentry/GlitchTip/collecteur interne). Vide = désactivé. */
  monitoringUrl: '',
  /** Base CDN pour les médias uploadés (ex: https://cdn.mountainstech.cm). Vide = même origine. */
  mediaBaseUrl: '',
  /** URL WebSocket temps réel (ex: wss://api.mountainstech.cm/ws). Vide = désactivé. */
  wsUrl: ''
};
